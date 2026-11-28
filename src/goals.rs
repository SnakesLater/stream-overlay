use serde_json::{json, Value};
use std::collections::HashMap;

#[derive(Default)]
pub(super) struct SessionGoals {
    bits: Category,
    gift: Category,
    revision: u64,
}

#[derive(Default)]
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

const BITS: u64 = 1000;
const GIFTS: u64 = 10;

impl SessionGoals {
    // Called once per deduplicated EventSub notification. Attach the unlock to
    // the triggering alert so a backed-up alert queue still celebrates in order.
    pub fn record(&mut self, alert: &mut Value, event: &Value) -> bool {
        let (category, target) = match alert["kind"].as_str() {
            Some("gift") => (&mut self.gift, GIFTS),
            Some("bits") => (&mut self.bits, BITS),
            _ => return false,
        };
        let Some(amount) = alert["amount"].as_u64().filter(|&n| n > 0) else {
            return false;
        };
        let donor = event["user_id"]
            .as_str()
            .filter(|id| !id.is_empty())
            .zip(event["user_name"].as_str())
            .filter(|_| event["is_anonymous"] != true);
        let was_open = category.total < target;
        category.add(amount, donor);
        if was_open && category.total >= target {
            alert["goalReached"] = json!(true);
        }
        self.revision += 1;
        true
    }

    pub fn snapshot(&self) -> String {
        json!({ "type": "goals", "revision": self.revision, "bits": self.bits.snapshot(BITS),
            "gift": self.gift.snapshot(GIFTS) })
        .to_string()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn totals_and_leaders_follow_live_events_for_one_launch() {
        let mut goals = SessionGoals::default();
        let mut add = |kind: &str, amount, id: &str, anonymous| {
            let mut alert = json!({"kind":kind, "amount":amount});
            goals.record(
                &mut alert,
                &json!({"user_id":id, "user_name":id, "is_anonymous":anonymous}),
            );
            alert["goalReached"] == true
        };
        assert!(!add("gift", 4, "first", false));
        assert!(!add("gift", 4, "second", false));
        assert!(add("gift", 5, "second", false));
        assert!(!add("gift", 6, "secret", true));
        assert!(!add("sub", 1, "ordinary", false));
        assert!(add("bits", 1200, "first", false));
        let snapshot: Value = serde_json::from_str(&goals.snapshot()).unwrap();
        assert_eq!(snapshot["gift"]["total"], 19);
        assert_eq!(
            snapshot["gift"]["leader"],
            json!({"name":"second","amount":9})
        );
        assert_eq!(snapshot["bits"]["leader"]["amount"], 1200);
        assert_eq!(snapshot["revision"], 5);
    }
}
