use super::{Point, Tracker, FIX_LIFETIME};
use std::{
    io,
    net::SocketAddr,
    time::{Duration, SystemTime, UNIX_EPOCH},
};
use tokio::{
    io::{AsyncBufReadExt, AsyncReadExt, BufReader},
    net::TcpStream,
    time::{timeout, Instant},
};

const MAX_LINE: usize = 256;
const KNOTS_TO_MPS: f64 = 1852.0 / 3600.0;

struct Rmc {
    epoch_ms: i64,
    fix: Option<Fix>,
}

struct Fix {
    lat: f64,
    lon: f64,
    speed: f64,
    course: Option<f64>,
}

pub(super) async fn read(tracker: &Tracker, addr: SocketAddr, use_map: bool) -> io::Result<()> {
    let stream = timeout(Duration::from_secs(3), TcpStream::connect(addr)).await??;
    let mut reader = BufReader::new(stream);
    let mut line = Vec::with_capacity(MAX_LINE);
    let mut last_epoch = None;
    loop {
        line.clear();
        let size = timeout(Duration::from_secs(5), async {
            (&mut reader)
                .take(MAX_LINE as u64)
                .read_until(b'\n', &mut line)
                .await
        })
        .await??;
        if size == 0 {
            return Ok(());
        }
        if !line.ends_with(b"\n") {
            return Err(io::Error::new(
                io::ErrorKind::InvalidData,
                "Incomplete NMEA line",
            ));
        }
        let Some(report) = str::from_utf8(&line).ok().and_then(parse) else {
            continue;
        };
        let now = Instant::now();
        let wall_ms = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis() as i64;
        let Some(at) = report.observed_at(now, wall_ms, last_epoch) else {
            continue;
        };
        last_epoch = Some(report.epoch_ms);
        if let Some(fix) = report.fix {
            let point = use_map.then_some(Point {
                at,
                lat: fix.lat,
                lon: fix.lon,
                course: fix.course,
            });
            tracker.observe(at, fix.speed, point);
        } else {
            tracker.motion.lock().unwrap().reset();
        }
    }
}

impl Rmc {
    fn observed_at(&self, now: Instant, wall_ms: i64, last_epoch: Option<i64>) -> Option<Instant> {
        let age = wall_ms - self.epoch_ms;
        // Some phone apps replay buffered fixes on reconnect. Age the reading
        // from its GPS timestamp and allow a small difference between clocks.
        if !(-2000..FIX_LIFETIME.as_millis() as i64).contains(&age)
            || last_epoch.is_some_and(|previous| self.epoch_ms <= previous)
        {
            return None;
        }
        now.checked_sub(Duration::from_millis(age.max(0) as u64))
    }
}

fn parse(line: &str) -> Option<Rmc> {
    let (body, checksum) = line
        .trim_end_matches(['\r', '\n'])
        .strip_prefix('$')?
        .split_once('*')?;
    if !body.is_ascii()
        || checksum.len() != 2
        || body.bytes().fold(0, |acc, byte| acc ^ byte) != u8::from_str_radix(checksum, 16).ok()?
    {
        return None;
    }
    let mut fields = body.split(',');
    let kind = fields.next()?;
    if kind.len() != 5 || !kind.ends_with("RMC") {
        return None;
    }
    let [time, status, lat, north_south, lon, east_west, speed, course, date] =
        std::array::from_fn(|_| fields.next().unwrap_or_default());
    let epoch_ms = utc_millis(date, time)?;
    let fix = match status {
        "V" => None,
        "A" => {
            let lat = coordinate(lat, north_south, 2, "N", "S", 90.0)?;
            let lon = coordinate(lon, east_west, 3, "E", "W", 180.0)?;
            let speed = speed.parse::<f64>().ok()? * KNOTS_TO_MPS;
            if !(0.0..=100.0).contains(&speed) {
                return None;
            }
            // Course over ground becomes noisy at walking speed.
            let course = course
                .parse::<f64>()
                .ok()
                .filter(|c| speed >= 3.0 && (0.0..=360.0).contains(c));
            Some(Fix {
                lat,
                lon,
                speed,
                course,
            })
        }
        _ => return None,
    };
    Some(Rmc { epoch_ms, fix })
}

fn coordinate(
    value: &str,
    hemisphere: &str,
    digits: usize,
    positive: &str,
    negative: &str,
    max: f64,
) -> Option<f64> {
    let (degrees, minutes) = value.split_at_checked(digits)?;
    if !degrees.bytes().all(|b| b.is_ascii_digit())
        || !minutes.bytes().all(|b| b.is_ascii_digit() || b == b'.')
    {
        return None;
    }
    let minutes = minutes.parse::<f64>().ok()?;
    let coordinate = degrees.parse::<f64>().ok()? + minutes / 60.0;
    if !(0.0..60.0).contains(&minutes) || coordinate > max {
        return None;
    }
    if hemisphere == positive {
        Some(coordinate)
    } else if hemisphere == negative {
        Some(-coordinate)
    } else {
        None
    }
}

fn utc_millis(date: &str, time: &str) -> Option<i64> {
    let (time, fraction) = time.split_once('.').unwrap_or((time, ""));
    if date.len() != 6
        || time.len() != 6
        || !date
            .bytes()
            .chain(time.bytes())
            .chain(fraction.bytes())
            .all(|b| b.is_ascii_digit())
    {
        return None;
    }
    let second = time[4..6].parse().ok()?;
    let minute = time[2..4].parse().ok()?;
    let hour = time[..2].parse().ok()?;
    let day = date[..2].parse().ok()?;
    let month = date[2..4].parse::<i32>().ok()? - 1;
    let year = date[4..6].parse::<i32>().ok()? + 100;
    let mut tm: libc::tm = unsafe { std::mem::zeroed() };
    (
        tm.tm_sec, tm.tm_min, tm.tm_hour, tm.tm_mday, tm.tm_mon, tm.tm_year,
    ) = (second, minute, hour, day, month, year);
    // RMC dates are UTC. timegm normalizes invalid fields, so verify the round trip.
    let epoch = unsafe { libc::timegm(&mut tm) };
    if (
        tm.tm_sec, tm.tm_min, tm.tm_hour, tm.tm_mday, tm.tm_mon, tm.tm_year,
    ) != (second, minute, hour, day, month, year)
    {
        return None;
    }
    let millis: i64 = fraction
        .bytes()
        .zip([100, 10, 1])
        .map(|(b, scale)| i64::from(b - b'0') * scale)
        .sum();
    Some(epoch * 1000 + millis)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sentence(body: &str) -> String {
        let checksum = body.bytes().fold(0, |acc, byte| acc ^ byte);
        format!("${body}*{checksum:02X}\r\n")
    }

    #[test]
    fn rmc_converts_speed_position_and_utc_and_checks_data_integrity() {
        let body = "GNRMC,011203.45,A,4006.000,S,10530.000,W,20.0,275.5,270126,,,A";
        let report = parse(&sentence(body)).unwrap();
        assert_eq!(report.epoch_ms, 1_769_476_323_450);
        let fix = report.fix.unwrap();
        assert_eq!((fix.lat, fix.lon, fix.course), (-40.1, -105.5, Some(275.5)));
        assert!((fix.speed - 10.288_888_89).abs() < 1e-8);
        assert!(parse(&sentence(body).replacen("20.0", "99.9", 1)).is_none());
        assert!(parse(&sentence(&body.replace("4006.000", "4060.000"))).is_none());
        assert!(parse(&sentence(&body.replace("270126", "310226"))).is_none());
    }

    #[test]
    fn rmc_timestamps_reject_stale_and_repeated_fixes() {
        let now = Instant::now();
        let report = parse(&sentence("GPRMC,011203,A,4006.000,N,10530.000,W,0,,270126")).unwrap();
        let epoch = report.epoch_ms;
        assert_eq!(
            report.observed_at(now, epoch + 1900, None),
            now.checked_sub(Duration::from_millis(1900))
        );
        assert!(report.observed_at(now, epoch + 3000, None).is_none());
        assert!(report.observed_at(now, epoch, Some(epoch)).is_none());
        assert!(report.observed_at(now, epoch, Some(epoch + 1000)).is_none());
        let no_fix = parse(&sentence("GPRMC,011204,V,,,,,,,270126")).unwrap();
        assert!(no_fix.fix.is_none());
    }
}
