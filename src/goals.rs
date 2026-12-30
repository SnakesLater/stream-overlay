use crate::AppState;
use axum::{extract::State, http::StatusCode, Json};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{
    collections::{HashMap, VecDeque},
    fs, io,
    os::unix::fs::PermissionsExt,
    path::{Path, PathBuf},
    sync::Arc,
};

pub const FILE: &str = ".stream-goals.local.json";

#[derive(Default, Clone, Serialize, Deserialize)]
pub(super) struct SessionGoals {
    bits: Category,
    // Keep the wire key and existing panel pin for compatibility.
    gift: Category,
    targets: Targets,
    revision: u64,
    reset_revision: u64,
    recent: VecDeque<String>,
    #[serde(skip)]
    path: Option<PathBuf>,
}

#[derive(Clone, Copy, Serialize, Deserialize)]
struct Targets {
    subs: u64,
    bits: u64,
}
impl Default for Targets {
    fn default() -> Self {
        Self {
            subs: 10,
            bits: 1000,
        }
    }
}
impl Targets {
    fn valid(self) -> bool {
        (1..=50).contains(&self.subs) && (1..=25_000).contains(&self.bits)
    }
}

#[derive(Default, Clone, Serialize, Deserialize)]
struct Category {
    total: u64,
    donors: HashMap<String, u64>,
    leader: Option<(String, String, u64)>,
}

impl Category {
    fn add(&mut self, amount: u64, donor: Option<(&str, &str)>) {
        self.total += amount;
        if let Some((id, name)) = donor {
            let score = self.donors.entry(id.into()).or_default();
            *score += amount;
            if self
                .leader
                .as_ref()
                .is_none_or(|(current, _, high)| id == current || *score > *high)
            {
                self.leader = Some((id.into(), name.into(), *score));
            }
        }
    }

    fn snapshot(&self, target: u64) -> Value {
        let leader = self
            .leader
            .as_ref()
            .map(|(_, name, amount)| json!({ "name": name, "amount": amount }));
        json!({ "total": self.total, "target": target, "leader": leader })
    }
}

#[derive(Deserialize, Default)]
#[serde(deny_unknown_fields)]
pub(super) struct Change {
    subs: Option<u64>,
    bits: Option<u64>,
    #[serde(default)]
    reset: bool,
}

impl SessionGoals {
    pub fn load(path: &Path) -> io::Result<Self> {
        let mut state: Self = match fs::symlink_metadata(path) {
            Ok(info) if info.is_file() && info.permissions().mode() & 0o077 == 0 => {
                serde_json::from_slice(&fs::read(path)?)?
            }
            Ok(_) => return Err(io::ErrorKind::PermissionDenied.into()),
            Err(e) if e.kind() == io::ErrorKind::NotFound => Self::default(),
            Err(e) => return Err(e),
        };
        if !state.targets.valid() || state.reset_revision > state.revision {
            return Err(io::ErrorKind::InvalidData.into());
        }
        state.path = Some(path.into());
        Ok(state)
    }

    fn save(&self) -> io::Result<()> {
        let Some(path) = &self.path else {
            return Ok(());
        };
        let mut file = tempfile::NamedTempFile::new_in(
            path.parent()
                .filter(|p| !p.as_os_str().is_empty())
                .unwrap_or(Path::new(".")),
        )?;
        serde_json::to_writer(&mut file, self)?;
        file.as_file().sync_all()?;
        file.persist(path)?;
        Ok(())
    }

    fn change(&mut self, change: Change) -> Result<(), StatusCode> {
        let targets = Targets {
            subs: change.subs.unwrap_or(self.targets.subs),
            bits: change.bits.unwrap_or(self.targets.bits),
        };
        if !targets.valid() || (!change.reset && change.subs.is_none() && change.bits.is_none()) {
            return Err(StatusCode::BAD_REQUEST);
        }
        let mut next = self.clone();
        next.targets = targets;
        next.revision += 1;
        if change.reset {
            next.gift = Category::default();
            next.bits = Category::default();
            next.reset_revision = next.revision;
            // Retain event IDs to suppress redelivery across a stream boundary.
        }
        next.save().map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
        *self = next;
        Ok(())
    }

    pub fn record(&mut self, id: &str, alert: &mut Value, event: &Value) -> bool {
        let (key, category, target, amount) = match alert["kind"].as_str() {
            Some("sub" | "resub") if event["is_gift"] != true => {
                ("gift", &mut self.gift, self.targets.subs, Some(1))
            }
            Some("gift") => (
                "gift",
                &mut self.gift,
                self.targets.subs,
                alert["amount"].as_u64(),
            ),
            Some("bits") => (
                "bits",
                &mut self.bits,
                self.targets.bits,
                alert["amount"].as_u64(),
            ),
            _ => return false,
        };
        let Some(amount) = amount.filter(|n| *n > 0 && category.total.checked_add(*n).is_some())
        else {
            return false;
        };
        if self.recent.iter().any(|seen| seen == id) {
            return false;
        }
        self.recent.push_front(id.into());
        self.recent.truncate(1024);
        let donor = event["user_id"]
            .as_str()
            .filter(|id| !id.is_empty())
            .zip(event["user_name"].as_str())
            .filter(|_| event["is_anonymous"] != true);
        let before = category.total;
        category.add(amount, donor);
        if before < target && category.total >= target {
            alert["goalReached"] = json!(true)
        }
        self.revision += 1;
        // A delayed alert must animate its own contribution, even if more have arrived.
        alert["goal"] =
            json!({"category":key,"before":before,"total":category.total,"revision":self.revision});
        if self.save().is_err() {
            eprintln!("Stream goals updated in memory only. Check local state file permissions and free space.");
        }
        true
    }

    fn value(&self) -> Value {
        json!({"type":"goals","revision":self.revision,"resetRevision":self.reset_revision,
            "bits":self.bits.snapshot(self.targets.bits),"gift":self.gift.snapshot(self.targets.subs)})
    }
    pub fn snapshot(&self) -> String {
        self.value().to_string()
    }
}

pub(super) async fn configure(
    State(app): State<Arc<AppState>>,
    Json(change): Json<Change>,
) -> Result<Json<Value>, StatusCode> {
    let mut goals = app.goals.lock().unwrap();
    goals.change(change)?;
    let snapshot = goals.value();
    app.tx.send(snapshot.to_string());
    Ok(Json(snapshot))
}

#[cfg(test)]
mod tests {
    use super::*;
    fn add(state: &mut SessionGoals, id: &str, kind: &str, n: u64) -> Value {
        let mut alert = json!({"kind":kind,"amount":n});
        state.record(id, &mut alert, &json!({"user_id":"a","user_name":"A"}));
        alert
    }
    #[test]
    fn batches_and_months_count_once() {
        let mut s = SessionGoals::default();
        assert_eq!(add(&mut s, "1", "gift", 8)["goal"]["total"], 8);
        assert!(!s.record("2", &mut json!({"kind":"sub"}), &json!({"is_gift":true})));
        assert_eq!(add(&mut s, "3", "sub", 0)["goal"]["total"], 9);
        let crossing = add(&mut s, "4", "resub", 36);
        assert_eq!(crossing["goalReached"], true);
        assert_eq!(
            crossing["goal"],
            json!({"category":"gift","before":9,"total":10,"revision":3})
        );
        assert!(add(&mut s, "5", "gift", 4)["goalReached"].is_null());
        assert!(s.record(
            "6",
            &mut json!({"kind":"gift","amount":9}),
            &json!({"user_id":"b","user_name":"Secret","is_anonymous":true})
        ));
        assert_eq!(s.value()["gift"]["leader"], json!({"name":"A","amount":14}));
        assert_eq!(s.gift.total, 23);
        assert!(!s.snapshot().contains("Secret"));
        assert_eq!(add(&mut s, "7", "bits", 1200)["goalReached"], true);
        assert_eq!(s.value()["bits"]["leader"]["amount"], 1200);
    }

    #[test]
    fn restore_retarget_and_explicit_reset_preserve_deduplication() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join(FILE);
        let mut s = SessionGoals::load(&path).unwrap();
        add(&mut s, "1", "gift", 8);
        add(&mut s, "2", "bits", 100);
        assert_eq!(
            fs::metadata(&path).unwrap().permissions().mode() & 0o777,
            0o600
        );
        let mut restored = SessionGoals::load(&path).unwrap();
        assert_eq!(s.snapshot(), restored.snapshot());
        assert!(add(&mut restored, "1", "gift", 8)["goal"].is_null());
        restored
            .change(Change {
                subs: Some(9),
                bits: Some(25000),
                reset: false,
            })
            .unwrap();
        assert_eq!(add(&mut restored, "3", "sub", 1)["goalReached"], true);
        assert_eq!(restored.bits.total, 100);
        restored
            .change(Change {
                reset: true,
                ..Default::default()
            })
            .unwrap();
        let mut fresh = SessionGoals::load(&path).unwrap();
        assert!(add(&mut fresh, "3", "sub", 1)["goal"].is_null());
        assert_eq!(fresh.reset_revision, 5);
        assert_eq!(
            fresh.value()["gift"],
            json!({"total":0,"target":9,"leader":null})
        );
        assert_eq!(fresh.bits.total, 0);
        assert_eq!(fresh.targets.bits, 25000);
    }

    #[test]
    fn bad_controls_and_failed_saves_leave_progress_intact() {
        let mut s = SessionGoals::default();
        add(&mut s, "1", "sub", 1);
        for (subs, bits) in [(0, 1), (51, 100), (50, 0), (10, 25001)] {
            assert_eq!(
                s.change(Change {
                    subs: Some(subs),
                    bits: Some(bits),
                    reset: true
                }),
                Err(StatusCode::BAD_REQUEST)
            );
        }
        let dir = tempfile::tempdir().unwrap();
        s.path = Some(dir.path().join("missing/state"));
        assert_eq!(
            s.change(Change {
                reset: true,
                ..Default::default()
            }),
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        );
        assert_eq!(s.gift.total, 1);
    }
}
