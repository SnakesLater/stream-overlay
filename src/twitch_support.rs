use serde::Serialize;
use serde_json::Value;
use std::{
    collections::{HashSet, VecDeque},
    sync::Mutex,
    time::{Duration, Instant},
};

const GIFT_WINDOW_SECONDS: u64 = 4;

#[derive(Clone)]
struct Helix {
    client: reqwest::Client,
    client_id: String,
    access: String,
}

#[derive(Clone)]
struct Gift {
    event: String,
    at: i64,
    gifter: Option<String>,
    amount: usize,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub(super) struct GiftRecipient {
    pub id: String,
    pub name: Option<String>,
    pub color: Option<String>,
}

struct GiftNotice {
    at: i64,
    gifter: Option<String>,
    community: Option<String>,
    recipient: GiftRecipient,
}

struct CommunityGift {
    id: String,
    gifter: Option<String>,
    at: i64,
    amount: usize,
}

#[derive(Default)]
struct Gifts {
    events: VecDeque<Gift>,
    notices: VecDeque<GiftNotice>,
    communities: VecDeque<CommunityGift>,
}

#[derive(Default)]
pub(super) struct Support {
    helix: Mutex<Option<Helix>>,
    colors: Mutex<VecDeque<(String, String, Instant)>>,
    gifts: Mutex<Gifts>,
}

fn user_id(value: &Value) -> Option<&str> {
    value
        .as_str()
        .filter(|id| !id.is_empty() && id.len() <= 128)
}

fn chat_color(value: &Value) -> Option<&str> {
    value.as_str().filter(|color| {
        color.len() == 7
            && color.starts_with('#')
            && color.as_bytes()[1..].iter().all(u8::is_ascii_hexdigit)
    })
}

impl Support {
    pub fn connect(&self, client: &reqwest::Client, client_id: &str, access: &str) {
        *self.helix.lock().unwrap() = Some(Helix {
            client: client.clone(),
            client_id: client_id.into(),
            access: access.into(),
        });
    }

    pub fn disconnect(&self) {
        self.helix.lock().unwrap().take();
    }

    fn remember_color(&self, id: &str, color: &str) {
        let mut colors = self.colors.lock().unwrap();
        colors.retain(|(key, _, _)| key != id);
        if colors.len() == 512 {
            colors.pop_front();
        }
        colors.push_back((id.into(), color.into(), Instant::now()));
    }

    pub fn observe_chat(&self, event: &Value) {
        if event["chatter_is_anonymous"] != true {
            if let (Some(id), Some(color)) = (
                user_id(&event["chatter_user_id"]),
                chat_color(&event["color"]),
            ) {
                self.remember_color(id, color);
            }
        }
    }

    fn cached_color(&self, id: &str) -> Option<String> {
        self.colors
            .lock()
            .unwrap()
            .iter()
            .find(|(key, _, at)| key == id && at.elapsed() < Duration::from_secs(600))
            .map(|(_, color, _)| color.clone())
    }

    pub async fn color(&self, id: &str) -> Option<String> {
        if let Some(color) = self.cached_color(id) {
            return Some(color);
        }
        let helix = self.helix.lock().unwrap().clone()?;
        let result = tokio::time::timeout(Duration::from_millis(250), async {
            let body: Value = helix
                .client
                .get("https://api.twitch.tv/helix/chat/color")
                .header("Client-Id", helix.client_id)
                .bearer_auth(helix.access)
                .query(&[("user_id", id)])
                .send()
                .await
                .ok()?
                .error_for_status()
                .ok()?
                .json()
                .await
                .ok()?;
            let user = body["data"]
                .as_array()?
                .iter()
                .find(|user| user["user_id"] == id)?;
            // An empty color is a successful answer, and can also be cached.
            Some(chat_color(&user["color"]).unwrap_or("").to_owned())
        })
        .await
        .ok()??;
        self.remember_color(id, &result);
        Some(result)
    }

    pub fn gift(&self, event: &str, at: i64, gifter: Option<&str>, amount: usize) {
        let mut gifts = self.gifts.lock().unwrap();
        if gifts.events.len() == 128 {
            gifts.events.pop_front();
        }
        gifts.events.push_back(Gift {
            event: event.into(),
            at,
            gifter: gifter.map(str::to_owned),
            amount,
        });
    }

    pub fn observe_notice(&self, event: &Value, at: i64) {
        if !event["source_broadcaster_user_id"].is_null()
            && event["source_broadcaster_user_id"] != event["broadcaster_user_id"]
        {
            return;
        }
        let kind = event["notice_type"].as_str().unwrap_or("");
        if !matches!(kind, "sub_gift" | "community_sub_gift") {
            return;
        }
        let gifter = if event["chatter_is_anonymous"] == true {
            None
        } else {
            let Some(id) = user_id(&event["chatter_user_id"]) else {
                return;
            };
            Some(id.to_owned())
        };
        let mut gifts = self.gifts.lock().unwrap();
        if kind == "community_sub_gift" {
            let data = &event[kind];
            let (Some(id), Some(amount)) = (
                user_id(&data["id"]),
                data["total"].as_u64().and_then(|n| usize::try_from(n).ok()),
            ) else {
                return;
            };
            if gifts.communities.iter().any(|group| group.id == id) {
                return;
            }
            if gifts.communities.len() == 128 {
                gifts.communities.pop_front();
            }
            gifts.communities.push_back(CommunityGift {
                id: id.into(),
                gifter,
                at,
                amount,
            });
            return;
        }
        let data = &event["sub_gift"];
        let Some(id) = user_id(&data["recipient_user_id"]) else {
            return;
        };
        if gifts.notices.len() == 256 {
            gifts.notices.pop_front();
        }
        gifts.notices.push_back(GiftNotice {
            at,
            gifter,
            community: user_id(&data["community_gift_id"]).map(str::to_owned),
            recipient: GiftRecipient {
                id: id.into(),
                name: user_id(&data["recipient_user_name"])
                    .or_else(|| user_id(&data["recipient_user_login"]))
                    .map(str::to_owned),
                color: None,
            },
        });
    }

    pub fn gift_recipients(&self, event: &str) -> Option<Vec<GiftRecipient>> {
        let gifts = self.gifts.lock().unwrap();
        let gift = gifts.events.iter().find(|gift| gift.event == event)?;
        let matches = |group: &CommunityGift, event: &Gift| {
            group.gifter == event.gifter
                && group.amount == event.amount
                && group.at.abs_diff(event.at) <= GIFT_WINDOW_SECONDS
        };
        let mut groups = gifts
            .communities
            .iter()
            .filter(|group| matches(group, gift));
        let group = groups.next();
        if let Some(group) = group {
            if groups.next().is_some()
                || gifts
                    .events
                    .iter()
                    .any(|other| other.event != event && matches(group, other))
            {
                return None;
            }
        } else if gift.amount != 1 {
            return None;
        }
        let mut candidates = gifts.notices.iter().filter(|notice| {
            notice.gifter == gift.gifter
                && match group {
                    Some(group) => notice.community.as_deref() == Some(group.id.as_str()),
                    None => {
                        notice.community.is_none()
                            && notice.at.abs_diff(gift.at) <= GIFT_WINDOW_SECONDS
                    }
                }
        });
        if group.is_none() {
            let notice = candidates.next()?;
            if candidates.any(|other| other.recipient.id != notice.recipient.id)
                || gifts.events.iter().any(|other| {
                    other.event != event
                        && other.amount == 1
                        && other.gifter == gift.gifter
                        && other.at.abs_diff(notice.at) <= GIFT_WINDOW_SECONDS
                })
            {
                return None;
            }
            return Some(vec![notice.recipient.clone()]);
        }
        let mut seen = HashSet::new();
        let roster: Vec<_> = candidates
            .filter(|notice| seen.insert(notice.recipient.id.as_str()))
            .map(|notice| notice.recipient.clone())
            .collect();
        (roster.len() <= gift.amount).then_some(roster)
    }

    pub async fn gift_roster(&self, event: &str) -> Option<Vec<GiftRecipient>> {
        let mut roster = self.gift_recipients(event)?;
        if let [recipient] = roster.as_mut_slice() {
            recipient.color = self
                .color(&recipient.id)
                .await
                .filter(|color| !color.is_empty());
        } else {
            for recipient in &mut roster {
                recipient.color = self
                    .cached_color(&recipient.id)
                    .filter(|color| !color.is_empty());
            }
        }
        Some(roster)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn notice(gifter: &str, recipient: &str) -> Value {
        json!({"notice_type":"sub_gift", "chatter_user_id":gifter, "sub_gift":{"recipient_user_id":recipient}})
    }

    #[test]
    fn gift_pairs_join_in_either_order_and_reject_ambiguous_matches() {
        let support = Support::default();
        support.observe_notice(&notice("g", "r"), 10);
        support.gift("single-a", 11, Some("g"), 1);
        assert_eq!(support.gift_recipients("single-a").unwrap()[0].id, "r");
        support.gift("single-b", 20, Some("g"), 1);
        support.observe_notice(&notice("g", "second"), 21);
        assert_eq!(support.gift_recipients("single-b").unwrap()[0].id, "second");
        support.gift("same-time", 22, Some("g"), 1);
        assert!(support.gift_recipients("single-b").is_none());
        support.gift("burst", 30, Some("g"), 1);
        support.observe_notice(&notice("g", "one"), 30);
        support.observe_notice(&notice("g", "two"), 30);
        assert!(support.gift_recipients("burst").is_none());
    }

    #[test]
    fn community_rosters_use_the_batch_id_and_keep_partial_confirmations() {
        let support = Support::default();
        let group = |id, total| {
            json!({"notice_type":"community_sub_gift", "chatter_user_id":"g",
            "community_sub_gift":{"id":id,"total":total}})
        };
        let recipient = |id, name, group| {
            json!({"notice_type":"sub_gift", "chatter_user_id":"g",
            "sub_gift":{"recipient_user_id":id,"recipient_user_name":name,"community_gift_id":group}})
        };
        support.observe_notice(&recipient("one", "Recipient One", "alpha"), 40);
        support.observe_notice(&recipient("two", "Recipient Two", "beta"), 41);
        support.observe_notice(&group("alpha", 3), 42);
        support.gift("three", 41, Some("g"), 3);
        support.gift("two", 42, Some("g"), 2);
        support.observe_notice(&group("beta", 2), 43);
        support.observe_notice(&recipient("one", "Recipient One", "alpha"), 43);
        support.observe_notice(&recipient("three", "Recipient Three", "alpha"), 44);
        let roster = support.gift_recipients("three").unwrap();
        let names: Vec<_> = roster.iter().map(|person| person.name.as_deref()).collect();
        assert_eq!(names, [Some("Recipient One"), Some("Recipient Three")]);
        assert_eq!(support.gift_recipients("two").unwrap()[0].id, "two");
        support.gift("overlap", 43, Some("g"), 3);
        assert!(support.gift_recipients("three").is_none());
        assert!(support.gift_recipients("overlap").is_none());
    }

    #[tokio::test]
    async fn observed_color_is_validated_and_does_not_need_helix() {
        let support = Support::default();
        support.observe_chat(&json!({"chatter_user_id":"u", "color":"#2244fF"}));
        support.observe_chat(&json!({"chatter_user_id":"u", "color":"invalid"}));
        assert_eq!(support.color("u").await.as_deref(), Some("#2244fF"));
        assert_eq!(support.color("unknown").await, None);
    }
}
