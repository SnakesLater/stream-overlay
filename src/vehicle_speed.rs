use crate::AppState;
use axum::{extract::State, http::header, Json};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{
    collections::VecDeque,
    io,
    net::SocketAddr,
    sync::{Arc, Mutex},
    time::Duration,
};
use tokio::{
    io::{AsyncBufReadExt, AsyncWriteExt, BufReader},
    net::TcpStream,
    sync::Notify,
    time::{sleep, timeout, Instant},
};

mod phone;

const GPS_ADDR: &str = "127.0.0.1:2947";
const MATCH_URL: &str = "http://127.0.0.1:8002/trace_attributes";
const FIX_LIFETIME: Duration = Duration::from_secs(3);
const TRACE_LIFETIME: Duration = Duration::from_secs(12);
const TRACE_SPACING: Duration = Duration::from_secs(1);
const LIMIT_LIFETIME: Duration = Duration::from_secs(30);
const MATCH_INTERVAL: Duration = Duration::from_secs(8);
const MATCH_RETRY: Duration = Duration::from_secs(20);
const MAX_LIMIT_DISTANCE_M: f64 = 200.0;
const START_MPS: f64 = 1.34;
const STOP_MPS: f64 = 0.75;

#[derive(Clone, Copy)]
struct Point {
    at: Instant,
    lat: f64,
    lon: f64,
    course: Option<f64>,
}

impl Point {
    fn distance_to(self, other: Self) -> f64 {
        let lat = (other.lat - self.lat).to_radians() / 2.0;
        let lon = (other.lon - self.lon).to_radians() / 2.0;
        let haversine = lat.sin().powi(2)
            + self.lat.to_radians().cos() * other.lat.to_radians().cos() * lon.sin().powi(2);
        12_742_000.0 * haversine.clamp(0.0, 1.0).sqrt().asin()
    }

    fn still_applies(self, current: Self, now: Instant) -> bool {
        let turned = self.course.zip(current.course).is_some_and(|(old, new)| {
            ((new - old + 180.0).rem_euclid(360.0) - 180.0).abs() >= 45.0
        });
        !turned
            && now - self.at < LIMIT_LIFETIME
            && self.distance_to(current) < MAX_LIMIT_DISTANCE_M
    }
}

#[derive(Deserialize)]
struct GpsReport {
    class: String,
    mode: Option<u8>,
    time: Option<String>,
    speed: Option<f64>,
    lat: Option<f64>,
    lon: Option<f64>,
    eph: Option<f64>,
    track: Option<f64>,
}

impl GpsReport {
    fn point(&self, at: Instant, speed: f64) -> Option<Point> {
        let (lat, lon) = self.lat.zip(self.lon)?;
        if !(-90.0..=90.0).contains(&lat)
            || !(-180.0..=180.0).contains(&lon)
            || self.eph.is_some_and(|error| !(0.0..=25.0).contains(&error))
        {
            return None;
        }
        Some(Point {
            at,
            lat,
            lon,
            course: self
                .track
                .filter(|course| speed >= 3.0 && (0.0..=360.0).contains(course)),
        })
    }
}

#[derive(Default)]
struct Motion {
    speed: Option<(Instant, f64)>,
    moving: bool,
    run: u64,
    trace: VecDeque<Point>,
    limit: Option<(Point, u16)>,
    // A visible overlay renews this while polling.
    viewed: Option<Instant>,
}

impl Motion {
    fn reset(&mut self) {
        self.speed = None;
        self.moving = false;
        self.run += 1;
        self.trace.clear();
        self.limit = None;
    }

    fn observe(&mut self, now: Instant, speed: f64, point: Option<Point>) {
        let previous = self.fresh_speed(now);
        if previous.is_none() || speed <= STOP_MPS {
            self.reset();
        }
        if speed >= START_MPS && previous.is_some_and(|value| value >= START_MPS) {
            self.moving = true;
        }
        self.speed = Some((now, speed));

        if let Some(point) = point.filter(|_| self.moving) {
            self.trace.retain(|old| now - old.at < TRACE_LIFETIME);
            // Keep the newest point while spreading the trace across time,
            // even when the receiver delivers several fixes per second.
            let len = self.trace.len();
            if len >= 2 && point.at - self.trace[len - 2].at < TRACE_SPACING {
                self.trace.pop_back();
            } else if len == 8 {
                self.trace.pop_front();
            }
            self.trace.push_back(point);
            if self
                .limit
                .is_some_and(|(anchor, _)| !anchor.still_applies(point, now))
            {
                self.limit = None;
            }
        } else {
            self.trace.clear();
            self.limit = None;
        }
    }

    fn fresh_speed(&self, now: Instant) -> Option<f64> {
        self.speed
            .filter(|(at, _)| now - *at < FIX_LIFETIME)
            .map(|(_, speed)| speed)
    }

    fn snapshot(&self, now: Instant) -> Sample {
        let speed_mps = self.fresh_speed(now).and_then(|speed| {
            if self.moving {
                Some(speed)
            } else {
                (speed <= STOP_MPS).then_some(0.0)
            }
        });
        let limit_kmh = self
            .limit
            .filter(|(anchor, _)| {
                speed_mps.is_some_and(|speed| speed > 0.0)
                    && self
                        .trace
                        .back()
                        .is_some_and(|p| anchor.still_applies(*p, now))
            })
            .map(|(_, limit)| limit);
        Sample {
            speed_mps,
            limit_kmh,
        }
    }

    fn match_input(&self, now: Instant) -> Option<(u64, Vec<Point>)> {
        let live = self.snapshot(now);
        if live.speed_mps? < START_MPS
            || live.limit_kmh.is_some()
            || self.viewed.is_none_or(|at| now - at >= FIX_LIFETIME)
        {
            return None;
        }
        let first = *self.trace.front()?;
        let last = *self.trace.back()?;
        (self.trace.len() >= 3 && first.distance_to(last) >= 15.0)
            .then(|| (self.run, self.trace.iter().copied().collect()))
    }
}

#[derive(Default, Serialize)]
pub struct Sample {
    speed_mps: Option<f64>,
    limit_kmh: Option<u16>,
}

#[derive(Default)]
pub struct Tracker {
    motion: Mutex<Motion>,
    gps_update: Notify,
}

impl Tracker {
    fn observe(&self, at: Instant, speed: f64, point: Option<Point>) {
        self.motion.lock().unwrap().observe(at, speed, point);
        if point.is_some() {
            self.gps_update.notify_one();
        }
    }
}

enum GpsSource {
    Phone(SocketAddr),
    Gpsd,
}

pub fn start() -> Option<Arc<Tracker>> {
    if std::env::var("OVERLAY_VEHICLE_SPEED").as_deref() != Ok("1") {
        return None;
    }
    let source = match std::env::var("OVERLAY_VEHICLE_NMEA_ADDR") {
        Ok(addr) => match addr.parse::<SocketAddr>() {
            Ok(addr) if addr.port() != 0 => GpsSource::Phone(addr),
            _ => {
                eprintln!("Vehicle speed disabled: OVERLAY_VEHICLE_NMEA_ADDR needs the phone's IP address and TCP port");
                return None;
            }
        },
        Err(std::env::VarError::NotPresent) => GpsSource::Gpsd,
        Err(std::env::VarError::NotUnicode(_)) => {
            eprintln!("Vehicle speed disabled: invalid OVERLAY_VEHICLE_NMEA_ADDR");
            return None;
        }
    };
    let tracker = Arc::new(Tracker::default());
    let use_map = std::env::var("OVERLAY_VEHICLE_MAP").as_deref() == Ok("1");
    tokio::spawn(gps_loop(tracker.clone(), source, use_map));
    if use_map {
        tokio::spawn(match_loop(tracker.clone()));
    }
    Some(tracker)
}

pub async fn endpoint(
    State(state): State<Arc<AppState>>,
) -> ([(header::HeaderName, &'static str); 1], Json<Sample>) {
    let sample = state
        .vehicle_speed
        .as_ref()
        .map(|tracker| {
            let mut motion = tracker.motion.lock().unwrap();
            let now = Instant::now();
            motion.viewed = Some(now);
            motion.snapshot(now)
        })
        .unwrap_or_default();
    ([(header::CACHE_CONTROL, "no-store")], Json(sample))
}

async fn gps_loop(tracker: Arc<Tracker>, source: GpsSource, use_map: bool) {
    loop {
        let _ = match source {
            GpsSource::Phone(addr) => phone::read(&tracker, addr, use_map).await,
            GpsSource::Gpsd => read_gpsd(&tracker, use_map).await,
        };
        tracker.motion.lock().unwrap().reset();
        sleep(Duration::from_secs(3)).await;
    }
}

async fn read_gpsd(tracker: &Tracker, use_map: bool) -> io::Result<()> {
    let mut stream = TcpStream::connect(GPS_ADDR).await?;
    stream
        .write_all(b"?WATCH={\"enable\":true,\"json\":true};\n")
        .await?;
    let mut lines = BufReader::new(stream).lines();
    let mut last_epoch = None;
    while let Some(line) = timeout(Duration::from_secs(5), lines.next_line()).await?? {
        let Ok(report) = serde_json::from_str::<GpsReport>(&line) else {
            continue;
        };
        if report.class != "TPV" {
            continue;
        }
        if report.mode.is_none_or(|mode| mode < 2) {
            tracker.motion.lock().unwrap().reset();
            continue;
        }
        let Some(speed) = report.speed.filter(|s| (0.0..=100.0).contains(s)) else {
            continue;
        };
        // gpsd can derive eps from successive positions even when speed
        // comes directly from the receiver, so it cannot gate this value.
        if report.time.is_some() && report.time == last_epoch {
            continue;
        }
        let now = Instant::now();
        let point = use_map.then(|| report.point(now, speed)).flatten();
        tracker.observe(now, speed, point);
        last_epoch = report.time;
    }
    Ok(())
}

async fn match_loop(tracker: Arc<Tracker>) {
    let Ok(client) = reqwest::Client::builder()
        .no_proxy()
        .redirect(reqwest::redirect::Policy::none())
        .timeout(Duration::from_secs(2))
        .build()
    else {
        return;
    };
    let mut next_attempt = Instant::now();
    loop {
        tracker.gps_update.notified().await;
        let now = Instant::now();
        if now < next_attempt {
            continue;
        }
        let input = tracker.motion.lock().unwrap().match_input(now);
        let Some((run, points)) = input else { continue };
        let limit = match_limit(&client, &points).await;
        next_attempt = now
            + if limit.is_some() {
                MATCH_INTERVAL
            } else {
                MATCH_RETRY
            };
        if let (Some(limit), Some(&anchor)) = (limit, points.last()) {
            let mut motion = tracker.motion.lock().unwrap();
            if run == motion.run
                && motion
                    .trace
                    .back()
                    .is_some_and(|p| anchor.still_applies(*p, Instant::now()))
            {
                motion.limit = Some((anchor, limit));
            }
        }
    }
}

async fn match_limit(client: &reqwest::Client, trace: &[Point]) -> Option<u16> {
    let shape: Vec<_> = trace
        .iter()
        .map(|p| json!({ "lat": p.lat, "lon": p.lon }))
        .collect();
    let response: Value = client.post(MATCH_URL).json(&json!({
        "shape": shape, "shape_match": "map_snap", "costing": "auto", "units": "kilometers",
        "filters": { "action": "include", "attributes": [
            "edge.speed_limit", "matched.type", "matched.edge_index", "matched.distance_from_trace_point",
            "matched.begin_route_discontinuity", "matched.end_route_discontinuity"
        ] }
    })).send().await.ok()?.error_for_status().ok()?.json().await.ok()?;
    limit_at_endpoint(&response, trace.len())
}

fn limit_at_endpoint(response: &Value, point_count: usize) -> Option<u16> {
    let points = response.get("matched_points")?.as_array()?;
    let last = points.last()?;
    if points.len() != point_count
        || last.get("type")?.as_str()? != "matched"
        || !(0.0..=25.0).contains(&last.get("distance_from_trace_point")?.as_f64()?)
        || points
            .iter()
            .any(|p| p["begin_route_discontinuity"] == true || p["end_route_discontinuity"] == true)
    {
        return None;
    }
    let edge = usize::try_from(last.get("edge_index")?.as_u64()?).ok()?;
    let limit = response
        .get("edges")?
        .get(edge)?
        .get("speed_limit")?
        .as_u64()?;
    (1..=180).contains(&limit).then_some(limit as u16)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn movement_requires_two_fixes_and_stops_or_expires_without_a_limit() {
        let start = Instant::now();
        let mut motion = Motion::default();
        motion.observe(start, 10.0, None);
        assert_eq!(motion.snapshot(start).speed_mps, None);

        let next = start + Duration::from_secs(1);
        motion.observe(next, 13.0, None);
        assert_eq!(motion.snapshot(next).speed_mps, Some(13.0));
        assert_eq!(motion.snapshot(next).limit_kmh, None);
        assert_eq!(motion.snapshot(next + FIX_LIFETIME).speed_mps, None);

        let stop = next + Duration::from_secs(1);
        motion.observe(stop, 0.35, None);
        assert_eq!(motion.snapshot(stop).speed_mps, Some(0.0));
        assert_eq!(motion.snapshot(stop + FIX_LIFETIME).speed_mps, None);
        motion.observe(stop + Duration::from_secs(1), 5.0, None);
        assert_eq!(
            motion.snapshot(stop + Duration::from_secs(1)).speed_mps,
            None
        );
    }

    #[test]
    fn cached_limit_only_applies_near_match_before_expiry_and_until_turn() {
        let start = Instant::now();
        let anchor = Point {
            at: start,
            lat: 40.0,
            lon: -105.0,
            course: Some(355.0),
        };
        let wrapped = Point {
            course: Some(5.0),
            ..anchor
        };
        assert!(anchor.still_applies(wrapped, start));
        assert!(!anchor.still_applies(wrapped, start + LIMIT_LIFETIME));
        assert!(!anchor.still_applies(
            Point {
                course: Some(45.0),
                ..wrapped
            },
            start
        ));
        assert!(!anchor.still_applies(
            Point {
                lat: 40.002,
                ..wrapped
            },
            start
        ));
    }

    #[test]
    fn matching_needs_a_viewer_and_prefers_latest_matched_edge() {
        let start = Instant::now();
        let mut motion = Motion::default();
        for i in 0..4 {
            let at = start + Duration::from_secs(i);
            motion.observe(
                at,
                10.0,
                Some(Point {
                    at,
                    lat: 40.0 + i as f64 * 0.0001,
                    lon: -105.0,
                    course: None,
                }),
            );
        }
        let now = start + Duration::from_secs(3);
        assert!(motion.match_input(now).is_none());
        motion.viewed = Some(now);
        assert_eq!(motion.match_input(now).unwrap().1.len(), 3);

        let mut response = json!({
            "edges": [{"speed_limit": 56}, {"speed_limit": 40}],
            "matched_points": [
                {"type": "matched", "edge_index": 0, "distance_from_trace_point": 1.5},
                {"type": "matched", "edge_index": 1, "distance_from_trace_point": 3.5}
            ]
        });
        assert_eq!(limit_at_endpoint(&response, 2), Some(40));
        response["edges"][1]["speed_limit"] = json!("unlimited");
        assert_eq!(limit_at_endpoint(&response, 2), None);
        response["edges"][1]["speed_limit"] = json!(40);
        response["matched_points"][1]["type"] = json!("unmatched");
        assert_eq!(limit_at_endpoint(&response, 2), None);
    }

    #[test]
    fn a_fast_receiver_keeps_enough_trace_for_matching() {
        let start = Instant::now();
        let mut motion = Motion::default();
        for i in 0..40 {
            let at = start + Duration::from_millis(i * 100);
            motion.observe(
                at,
                10.0,
                Some(Point {
                    at,
                    lat: 40.0 + i as f64 * 0.00001,
                    lon: -105.0,
                    course: None,
                }),
            );
        }
        let now = start + Duration::from_millis(3900);
        motion.viewed = Some(now);
        let (_, points) = motion.match_input(now).unwrap();
        assert_eq!(points.last().unwrap().at, now);
        assert!(points.len() <= 8);
    }
}
