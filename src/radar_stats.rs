//! Aggregate support signals kept separately from the current session's goals.
use crate::delivery::EventHub;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{
    collections::BTreeMap,
    fs, io,
    path::{Path, PathBuf},
    sync::Mutex,
    time::{Duration, SystemTime, UNIX_EPOCH},
};
use tokio::sync::Notify;

const DAY: i64 = 86_400;
const RETENTION: i64 = 35;
pub const FILE: &str = ".radar-stats.local.json";

pub fn now() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64
}

// Twitch timestamps are UTC RFC3339. Ignore subsecond precision so an EventSub
// follow and the corresponding Helix record have the same reconciliation key.
pub fn twitch_time(value: &Value) -> Option<i64> {
    let input = value.as_str()?.strip_suffix('Z')?;
    let (date, fraction) = input.split_once('.').unwrap_or((input, ""));
    if !fraction.bytes().all(|b| b.is_ascii_digit())
        || date.len() != 19
        || !date.is_ascii()
        || &date[4..5] != "-"
        || &date[7..8] != "-"
        || &date[10..11] != "T"
        || &date[13..14] != ":"
        || &date[16..17] != ":"
    {
        return None;
    }
    let mut tm: libc::tm = unsafe { std::mem::zeroed() };
    tm.tm_year = date[0..4].parse::<i32>().ok()? - 1900;
    tm.tm_mon = date[5..7].parse::<i32>().ok()? - 1;
    tm.tm_mday = date[8..10].parse().ok()?;
    tm.tm_hour = date[11..13].parse().ok()?;
    tm.tm_min = date[14..16].parse().ok()?;
    tm.tm_sec = date[17..19].parse().ok()?;
    let expected = [
        tm.tm_year, tm.tm_mon, tm.tm_mday, tm.tm_hour, tm.tm_min, tm.tm_sec,
    ];
    // timegm normalizes invalid dates, which are rejected below.
    let seconds = unsafe { libc::timegm(&mut tm) };
    (expected
        == [
            tm.tm_year, tm.tm_mon, tm.tm_mday, tm.tm_hour, tm.tm_min, tm.tm_sec,
        ])
    .then_some(seconds)
}

fn calendar(seconds: i64) -> (i64, i64) {
    let mut tm: libc::tm = unsafe { std::mem::zeroed() };
    // Use the overlay host's configured time zone, including DST.
    let day = seconds.div_euclid(DAY);
    if unsafe { libc::localtime_r(&seconds, &mut tm) }.is_null() {
        return (day, day);
    }
    let day = (seconds + tm.tm_gmtoff).div_euclid(DAY);
    (day, day - i64::from(tm.tm_mday - 1))
}

#[derive(Default, Serialize, Deserialize)]
struct Daily {
    subs: u64,
    bits: u64,
    peak: u64,
}

#[derive(Default, Serialize, Deserialize)]
struct Ledger {
    days: BTreeMap<i64, Daily>,
    // IDs stay in the private ledger. Only the resulting totals reach the browser.
    follow_events: BTreeMap<String, i64>,
    support_events: BTreeMap<String, i64>,
}

impl Ledger {
    fn retain(&mut self, day: i64) {
        self.days.retain(|date, _| *date >= day - RETENTION);
        self.follow_events.retain(|_, date| *date >= day - 7);
        self.support_events
            .retain(|_, date| *date >= day - RETENTION);
    }

    fn follow(&mut self, id: &str, at: i64, day: i64) -> bool {
        let (date, _) = calendar(at);
        if id.is_empty() || id.len() > 128 || !(day - 6..=day).contains(&date) {
            return false;
        }
        self.follow_events
            .insert(format!("{id}:{at}"), date)
            .is_none()
    }

    fn support(&mut self, id: &str, at: i64, day: i64, kind: &str, amount: u64) -> bool {
        let (date, _) = calendar(at);
        if amount == 0
            || id.is_empty()
            || id.len() > 256
            || !(day - RETENTION..=day).contains(&date)
            || self.support_events.contains_key(id)
        {
            return false;
        }
        let row = self.days.entry(date).or_default();
        let value = if kind == "bits" {
            &mut row.bits
        } else {
            &mut row.subs
        };
        *value = value.saturating_add(amount);
        self.support_events.insert(id.to_string(), date);
        true
    }
}

#[derive(Default)]
struct State {
    ledger: Ledger,
    active_subs: Option<u64>,
    followers: Option<u64>,
    last_sent: Value,
}

#[derive(Default)]
pub struct Stats {
    state: Mutex<State>,
    path: Option<PathBuf>,
    refresh: Notify,
}

impl Stats {
    pub fn load(path: &Path) -> Self {
        let ledger = match fs::read(path) {
            Ok(bytes) => serde_json::from_slice(&bytes).unwrap_or_else(|_| {
                eprintln!("Radar history could not be read");
                Ledger::default()
            }),
            Err(error) => {
                if error.kind() != io::ErrorKind::NotFound {
                    eprintln!("Radar history could not be opened");
                }
                Ledger::default()
            }
        };
        Self {
            state: Mutex::new(State {
                ledger,
                ..State::default()
            }),
            path: Some(path.into()),
            refresh: Notify::new(),
        }
    }

    fn save(&self, ledger: &Ledger) -> io::Result<()> {
        let Some(path) = &self.path else {
            return Ok(());
        };
        let mut file = tempfile::NamedTempFile::new_in(
            path.parent()
                .filter(|dir| !dir.as_os_str().is_empty())
                .unwrap_or(Path::new(".")),
        )?;
        serde_json::to_writer(&mut file, ledger)?;
        file.as_file().sync_all()?;
        file.persist(path)?;
        Ok(())
    }

    pub fn snapshot(&self, at: i64) -> Value {
        self.state.lock().unwrap().snapshot(at)
    }

    fn update(
        &self,
        tx: &EventHub,
        corner: Option<&str>,
        edit: impl FnOnce(&mut State, i64) -> bool,
    ) -> Option<Value> {
        let at = now();
        let mut state = self.state.lock().unwrap();
        let (day, _) = calendar(at);
        let before = corner.map(|key| state.snapshot(at)[key].clone());
        let changed = edit(&mut state, day);
        if changed {
            state.ledger.retain(day);
            if self.save(&state.ledger).is_err() {
                eprintln!("Radar history could not be saved");
            }
        }
        let next = state.snapshot(at);
        let delta = corner.zip(before).and_then(|(key, before)| {
            (before != next[key])
                .then(|| json!({"corner": key, "before": before, "after": next[key]}))
        });
        if next != state.last_sent {
            state.last_sent = next;
            tx.send(state.last_sent.to_string());
        }
        delta
    }

    pub fn viewers(&self, tx: &EventHub, count: Option<u64>) {
        self.update(tx, None, |state, day| {
            let Some(count) = count.filter(|count| *count > 0) else {
                return false;
            };
            let peak = &mut state.ledger.days.entry(day).or_default().peak;
            if count <= *peak {
                return false;
            }
            *peak = count;
            true
        });
    }

    pub fn event(
        &self,
        tx: &EventHub,
        id: &str,
        at: i64,
        alert: &Value,
        event: &Value,
    ) -> Option<Value> {
        let kind = alert["kind"].as_str().unwrap_or("");
        let delta = match kind {
            "sub" | "gift" | "bits" => {
                let amount = if kind == "sub" {
                    1
                } else {
                    alert["amount"].as_u64().unwrap_or(0)
                };
                self.update(
                    tx,
                    Some(if kind == "bits" { "bits" } else { "subs" }),
                    |state, day| state.ledger.support(id, at, day, kind, amount),
                )
            }
            "follow" => {
                let at = twitch_time(&event["followed_at"]).unwrap_or(at);
                let id = event["user_id"].as_str().unwrap_or("");
                self.update(tx, Some("follows"), |state, day| {
                    state.ledger.follow(id, at, day)
                })
            }
            // Resub announcements can be shared well after a renewal took place.
            _ => None,
        };
        if matches!(kind, "sub" | "resub" | "gift" | "follow") {
            self.refresh.notify_one();
        }
        delta
    }

    pub async fn sync(
        &self,
        tx: &EventHub,
        client: &reqwest::Client,
        client_id: &str,
        access: &str,
        broadcaster: &str,
    ) {
        let mut backfill = true;
        loop {
            let subs = helix(
                client,
                client_id,
                access,
                broadcaster,
                "subscriptions",
                1,
                None,
            );
            let follows = helix(
                client,
                client_id,
                access,
                broadcaster,
                "channels/followers",
                if backfill { 100 } else { 1 },
                None,
            );
            let (subs, follows) = tokio::join!(subs, follows);
            let sub_total = subs.as_ref().and_then(|data| data["total"].as_u64());
            let follow_total = follows.as_ref().and_then(|data| data["total"].as_u64());
            self.update(tx, None, |state, _| {
                if sub_total.is_some() {
                    state.active_subs = sub_total;
                }
                if follow_total.is_some() {
                    state.followers = follow_total;
                }
                false
            });
            if backfill {
                let (day, _) = calendar(now());
                let mut next = follows;
                // Stop once the API crosses the seven-day cutoff. The cap also
                // bounds the work done during an unusually large influx.
                let mut recent = Vec::new();
                for page_number in 0..20 {
                    let Some(page) = next else { break };
                    let Some(rows) = page["data"].as_array() else {
                        break;
                    };
                    let mut cutoff = false;
                    for row in rows {
                        let (Some(id), Some(at)) =
                            (row["user_id"].as_str(), twitch_time(&row["followed_at"]))
                        else {
                            continue;
                        };
                        if calendar(at).0 < day - 6 {
                            cutoff = true;
                            break;
                        }
                        recent.push((id.to_string(), at));
                    }
                    let cursor = page["pagination"]["cursor"].as_str();
                    if cutoff || cursor.is_none() || page_number == 19 {
                        backfill = false;
                        break;
                    }
                    next = helix(
                        client,
                        client_id,
                        access,
                        broadcaster,
                        "channels/followers",
                        100,
                        cursor,
                    )
                    .await;
                }
                if !recent.is_empty() {
                    self.update(tx, None, |state, day| {
                        let mut changed = false;
                        for (id, at) in recent {
                            changed |= state.ledger.follow(&id, at, day);
                        }
                        changed
                    });
                }
            }
            // Coalesce burst alerts. Periodically reconcile expirations and unfollows.
            tokio::select! {
                _ = self.refresh.notified() => tokio::time::sleep(Duration::from_secs(6)).await,
                _ = tokio::time::sleep(Duration::from_secs(1800)) => {},
            }
        }
    }
}

async fn helix(
    client: &reqwest::Client,
    client_id: &str,
    access: &str,
    broadcaster: &str,
    endpoint: &str,
    first: u8,
    after: Option<&str>,
) -> Option<Value> {
    let mut request = client
        .get(format!("https://api.twitch.tv/helix/{endpoint}"))
        .header("Client-Id", client_id)
        .bearer_auth(access)
        .query(&[
            ("broadcaster_id", broadcaster),
            ("first", &first.to_string()),
        ]);
    if let Some(cursor) = after {
        request = request.query(&[("after", cursor)]);
    }
    request
        .send()
        .await
        .ok()?
        .error_for_status()
        .ok()?
        .json()
        .await
        .ok()
}

impl State {
    fn snapshot(&self, at: i64) -> Value {
        let (day, month) = calendar(at);
        let mut subs = [0_u64; 2];
        let mut bits = [0_u64; 3];
        let mut viewers = [0_u64; 3];
        for (i, start) in [day, day - 6, month].into_iter().enumerate() {
            for (_, row) in self.ledger.days.range(start..=day) {
                if i < 2 {
                    subs[i] = subs[i].saturating_add(row.subs);
                }
                bits[i] = bits[i].saturating_add(row.bits);
                viewers[i] = viewers[i].max(row.peak);
            }
        }
        let follows = |start| {
            self.ledger
                .follow_events
                .values()
                .filter(|date| (start..=day).contains(date))
                .count()
        };
        json!({"type":"radar-stats","subs":[Some(subs[0]),Some(subs[1]),self.active_subs],
            "follows":[Some(follows(day) as u64),Some(follows(day - 6) as u64),self.followers],
            "bits":bits,"viewers":viewers})
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn date(s: &str) -> i64 {
        twitch_time(&json!(s)).unwrap()
    }

    #[test]
    fn rolling_week_includes_today_and_previous_six_days_but_month_starts_on_first() {
        // Use a fixed UTC timestamp for the calendar fixtures.
        let at = date("2026-11-03T12:00:00Z");
        let (day, _) = calendar(at);
        let mut state = State {
            active_subs: Some(9),
            ..State::default()
        };
        for (offset, subs, bits, peak) in [
            (0, 1, 500, 9),
            (2, 0, 100, 12),
            (6, 1, 300, 14),
            (7, 4, 1000, 30),
        ] {
            state
                .ledger
                .days
                .insert(day - offset, Daily { subs, bits, peak });
        }
        let data = state.snapshot(at);
        assert_eq!(data["subs"], json!([1, 2, 9]));
        assert_eq!(data["bits"], json!([500, 900, 600]));
        assert_eq!(data["viewers"], json!([9, 14, 12]));
        assert_eq!(data["follows"], json!([0, 0, null]));
    }

    #[test]
    fn event_reload_keeps_deduplication_and_only_exports_aggregate_counts() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join(FILE);
        let at = now();
        let (day, _) = calendar(at);
        let stats = Stats::load(&path);
        let hub = EventHub::new();
        let gift = stats
            .event(
                &hub,
                "gift-id",
                at,
                &json!({"kind":"gift","amount":5}),
                &Value::Null,
            )
            .unwrap();
        assert_eq!(
            gift,
            json!({"corner":"subs", "before":[0,0,null], "after":[5,5,null]})
        );
        stats.event(
            &hub,
            "cheer-id",
            at,
            &json!({"kind":"bits","amount":250}),
            &Value::Null,
        );
        let reloaded = Stats::load(&path);
        reloaded.event(
            &hub,
            "gift-id",
            at,
            &json!({"kind":"gift","amount":5}),
            &Value::Null,
        );
        reloaded.update(&hub, None, |state, _| {
            assert!(state.ledger.follow("private-account", at, day));
            assert!(!state.ledger.follow("private-account", at, day));
            true
        });
        let snapshot = reloaded.snapshot(at);
        assert_eq!(snapshot["subs"], json!([5, 5, null]));
        assert_eq!(snapshot["bits"], json!([250, 250, 250]));
        assert_eq!(snapshot["follows"], json!([1, 1, null]));
        let encoded = snapshot.to_string();
        assert!(!encoded.contains("private-account") && !encoded.contains("gift-id"));
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            assert_eq!(
                fs::metadata(path).unwrap().permissions().mode() & 0o777,
                0o600
            );
        }
    }

    #[test]
    fn each_cheer_keeps_its_own_counter_delta() {
        let stats = Stats::default();
        let hub = EventHub::new();
        let at = now();
        let cheer = |id, amount| {
            stats.event(
                &hub,
                id,
                at,
                &json!({"kind":"bits", "amount":amount}),
                &Value::Null,
            )
        };
        let first = cheer("cheer-a", 125).unwrap();
        let second = cheer("cheer-b", 250).unwrap();
        assert_eq!(first["before"], json!([0, 0, 0]));
        assert_eq!(first["after"], json!([125, 125, 125]));
        assert_eq!(second["before"], first["after"]);
        assert_eq!(second["after"], json!([375, 375, 375]));
        assert!(cheer("cheer-a", 125).is_none());
    }

    #[test]
    fn twitch_timestamps_normalize_fractional_seconds_and_reject_invalid_dates() {
        assert_eq!(
            date("2026-11-03T12:00:00.8405Z"),
            date("2026-11-03T12:00:00Z")
        );
        assert_eq!(twitch_time(&json!("2026-11-31T12:00:00Z")), None);
    }
}
