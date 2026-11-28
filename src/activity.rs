//! Bounded session activity; no credentials, raw payloads or disk persistence.
use serde::Serialize;
use serde_json::{json, Value};
use std::{collections::VecDeque,time::{SystemTime,UNIX_EPOCH}};

const LIMIT:usize=20;
#[derive(Clone,Serialize)]
pub struct Entry {
    id:String,
    sequence:u64,
    received_at:u64,
    kind:&'static str,
    actor:String,
    amount:Option<u64>,
    detail:Option<String>,
}
#[derive(Default)]
pub struct Feed { sequence:u64, entries:VecDeque<Entry> }
fn clean(value:&str,limit:usize)->String {
    value.chars().filter(|c|!c.is_control()).take(limit).collect()
}
impl Feed {
    pub fn record(&mut self,id:&str,alert:&Value)->Option<Entry> {
        if id.is_empty()||id.len()>256||self.entries.iter().any(|e|e.id==id){return None;}
        let kind=match alert["kind"].as_str().or_else(||(alert["type"]=="raid").then_some("raid"))? {
            "follow"=>"follow","sub"=>"sub","resub"=>"resub","gift"=>"gift",
            "bits"=>"bits","redemption"=>"redemption","raid"=>"raid",_=>return None,
        };
        self.sequence=self.sequence.saturating_add(1);
        let entry=Entry {
            id:id.into(),sequence:self.sequence,
            received_at:SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_millis() as u64,
            kind,actor:if alert["is_anonymous"]==true {"Anonymous".into()}else{clean(alert["channel"].as_str().unwrap_or("Anonymous"),80)},
            amount:if kind=="raid" {alert["viewers"].as_u64()}else{alert["amount"].as_u64()},
            detail:if kind=="redemption" {alert["reward"].as_str().map(|s|clean(s,120))}else{None},
        };
        if self.entries.len()==LIMIT {self.entries.pop_front();}
        self.entries.push_back(entry.clone());Some(entry)
    }
    pub fn snapshot(&self)->Value {json!({"type":"activity","entries":self.entries})}
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn session_feed_is_bounded_ordered_and_deduplicated_without_raw_payloads() {
        let mut feed=Feed::default();
        let alert=json!({"kind":"gift","channel":"Viewer","amount":5,"contact":{"id":"private-user-id"},"access_token":"private-token"});
        assert!(feed.record("one",&alert).is_some());assert!(feed.record("one",&alert).is_none());
        for i in 0..30 {feed.record(&format!("event-{i}"),&alert);}
        let snapshot=feed.snapshot();assert_eq!(snapshot["entries"].as_array().unwrap().len(),20);
        assert_eq!(snapshot["entries"][0]["id"],"event-10");assert_eq!(snapshot["entries"][19]["sequence"],31);
        let encoded=snapshot.to_string();assert!(!encoded.contains("private-user-id")&&!encoded.contains("private-token"));
        assert!(feed.record("bad",&json!({"kind":"chat","channel":"Not activity"})).is_none());
    }
    #[test]
    fn activity_preserves_anonymity_raid_amounts_and_bounded_unicode_reward_text() {
        let mut feed=Feed::default();
        let anonymous=feed.record("gift",&json!({"kind":"gift","channel":"Hidden name","is_anonymous":true,"amount":5})).unwrap();
        assert_eq!(anonymous.actor,"Anonymous");
        let raid=feed.record("raid",&json!({"type":"raid","channel":"Crew","viewers":42})).unwrap();assert_eq!(raid.amount,Some(42));
        let reward=feed.record("reward",&json!({"kind":"redemption","channel":"Viewer","reward":"🌵".repeat(150)+"\u{001b}"})).unwrap();
        assert_eq!(reward.detail.unwrap().chars().count(),120);
    }
}
