use crate::{delivery::EventHub, emotes::Catalog};
use serde_json::{json, Value};
use std::{
    collections::{HashSet, VecDeque},
    net::{Shutdown, TcpStream},
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc, Mutex,
    },
};

#[derive(Default)]
struct Recent {
    order: VecDeque<String>,
    set: HashSet<String>,
}
impl Recent {
    fn insert(&mut self, id: &str) -> bool {
        if id.is_empty() {
            return true;
        }
        if !self.set.insert(id.into()) {
            return false;
        }
        self.order.push_back(id.into());
        if self.order.len() > 2048 {
            if let Some(id) = self.order.pop_front() {
                self.set.remove(&id);
            }
        }
        true
    }
}
#[derive(Default)]
pub struct Chat {
    pub emotes: Arc<Catalog>,
    seen: Mutex<Recent>,
    deleted: Mutex<Recent>,
    irc_started: AtomicBool,
    irc_stopped: AtomicBool,
    irc_socket: Mutex<Option<TcpStream>>,
    channel_started: AtomicBool,
}
impl Chat {
    pub fn transport(&self) -> &'static str {
        if !self.irc_enabled() {
            "eventsub"
        } else if self.irc_started.load(Ordering::Acquire) {
            "irc-fallback"
        } else {
            "connecting"
        }
    }
    pub fn ensure_irc(self: &Arc<Self>, tx: EventHub, channel: &str) {
        if self.irc_stopped.load(Ordering::Acquire) || self.irc_started.swap(true, Ordering::AcqRel)
        {
            return;
        }
        let chat = self.clone();
        let channel = channel.to_owned();
        std::thread::spawn(move || crate::twitch_irc_loop(tx, chat, channel));
    }
    pub fn irc_enabled(&self) -> bool {
        !self.irc_stopped.load(Ordering::Acquire)
    }
    pub fn register_irc(&self, stream: &TcpStream) -> bool {
        let mut socket = self.irc_socket.lock().unwrap();
        if !self.irc_enabled() {
            return false;
        }
        *socket = stream.try_clone().ok();
        socket.is_some()
    }
    pub fn forget_irc(&self) {
        self.irc_socket.lock().unwrap().take();
    }
    pub fn eventsub_ready(&self) {
        self.irc_stopped.store(true, Ordering::Release);
        if let Some(socket) = self.irc_socket.lock().unwrap().take() {
            let _ = socket.shutdown(Shutdown::Both);
        }
    }
    pub fn ensure_channel_emotes(self: &Arc<Self>, id: &str) {
        if self.channel_started.swap(true, Ordering::AcqRel) {
            return;
        }
        let catalog = self.emotes.clone();
        let id = id.to_owned();
        tokio::spawn(async move {
            loop {
                crate::emotes::load(&catalog, Some(&id)).await;
                tokio::time::sleep(std::time::Duration::from_secs(15 * 60)).await;
            }
        });
    }
    pub fn publish(&self, tx: &EventHub, message: Value) {
        let id = message["id"].as_str().unwrap_or("");
        if self.deleted.lock().unwrap().set.contains(id) || !self.seen.lock().unwrap().insert(id) {
            return;
        }
        tx.send(message.to_string());
    }
    pub fn event(&self, tx: &EventHub, kind: &str, event: &Value) -> bool {
        match kind {
            "channel.chat.message" => {
                if let Some(message) = self.message(event) {
                    self.publish(tx, message);
                }
            }
            "channel.chat.message_delete" => {
                if let Some(id) = event["message_id"].as_str().filter(|id| !id.is_empty()) {
                    self.deleted.lock().unwrap().insert(id);
                    tx.send(json!({"type":"chat-delete","id":id}).to_string());
                }
            }
            "channel.chat.clear_user_messages" => {
                if let Some(id) = event["target_user_id"].as_str().filter(|id| !id.is_empty()) {
                    tx.send(json!({"type":"chat-clear-user","user_id":id}).to_string());
                }
            }
            "channel.chat.clear" => tx.send(json!({"type":"chat-clear"}).to_string()),
            _ => return false,
        }
        true
    }
    fn message(&self, event: &Value) -> Option<Value> {
        let id = event["message_id"].as_str().filter(|id| !id.is_empty())?;
        let index = self.emotes.snapshot();
        let mut segments = Vec::new();
        if let Some(fragments) = event["message"]["fragments"]
            .as_array()
            .filter(|parts| !parts.is_empty())
        {
            for fragment in fragments {
                let text = fragment["text"].as_str().unwrap_or("");
                match fragment["type"].as_str() {
                    Some("emote") => {
                        if let Some(id) =
                            fragment["emote"]["id"].as_str().filter(|id| !id.is_empty())
                        {
                            segments.push(native(id, text));
                        } else {
                            segments.extend(index.text(text));
                        }
                    }
                    Some("text") => segments.extend(index.text(text)),
                    _ if !text.is_empty() => segments.push(json!({"type":"text","value":text})),
                    _ => (),
                }
            }
        } else {
            segments.extend(index.text(event["message"]["text"].as_str().unwrap_or("")));
        }
        let user = event["chatter_user_name"]
            .as_str()
            .or_else(|| event["chatter_user_login"].as_str())
            .unwrap_or("anon");
        Some(
            json!({"type":"chat","id":id,"user_id":event["chatter_user_id"],"user":user,"login":event["chatter_user_login"],
            "color":event["color"],"segments":segments,"badges":event["badges"],"reply":event["reply"]}),
        )
    }
    pub fn irc_segments(&self, text: &str, tag: &str) -> Vec<Value> {
        let index = self.emotes.snapshot();
        let mut offsets: Vec<_> = text.char_indices().map(|(at, _)| at).collect();
        offsets.push(text.len());
        let mut native_parts = Vec::new();
        for group in tag.split('/') {
            let Some((id, ranges)) = group.split_once(':') else {
                continue;
            };
            for range in ranges.split(',') {
                let Some((a, b)) = range.split_once('-') else {
                    continue;
                };
                let (Ok(a), Ok(b)) = (a.parse::<usize>(), b.parse::<usize>()) else {
                    continue;
                };
                if a <= b && b < offsets.len() - 1 {
                    native_parts.push((offsets[a], offsets[b + 1], id));
                }
            }
        }
        native_parts.sort_by_key(|part| part.0);
        let mut out = Vec::new();
        let mut at = 0;
        for (start, end, id) in native_parts {
            if start < at {
                continue;
            }
            out.extend(index.text(&text[at..start]));
            out.push(native(id, &text[start..end]));
            at = end;
        }
        out.extend(index.text(&text[at..]));
        out
    }
}
fn native(id: &str, code: &str) -> Value {
    let mut url = reqwest::Url::parse("https://static-cdn.jtvnw.net/emoticons/v2/").unwrap();
    url.path_segments_mut()
        .unwrap()
        .pop_if_empty()
        .push(id)
        .extend(["default", "dark", "2.0"]);
    json!({"type":"emote","code":code,"url":url.as_str()})
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn native_fragments_and_third_party_text_preserve_names_unicode_and_ids() {
        let chat = Chat::default();
        chat.emotes.replace(
            0,
            [("Wave".into(), "https://example.com/wave".into())].into(),
        );
        let event = json!({"message_id":"m","chatter_user_id":"u","chatter_user_name":"Vïewer","color":"#abcdef","message":{"fragments":[
            {"type":"text","text":"🌵 Wave "},{"type":"emote","text":"Kappa","emote":{"id":"25"}},
            {"type":"mention","text":"@Wave"},{"type":"cheermote","text":"Cheer100"}]}});
        let msg = chat.message(&event).unwrap();
        assert_eq!(msg["id"], "m");
        assert_eq!(msg["user_id"], "u");
        assert_eq!(msg["segments"][0]["value"], "🌵 ");
        assert_eq!(msg["segments"][1]["code"], "Wave");
        assert_eq!(msg["segments"][3]["code"], "Kappa");
        assert!(msg["segments"][3]["url"]
            .as_str()
            .unwrap()
            .ends_with("/25/default/dark/2.0"));
        assert_eq!(msg["segments"][4]["value"], "@Wave");
        assert_eq!(msg["segments"][5]["value"], "Cheer100");
    }
    #[test]
    fn duplicates_and_deleted_message_ids_never_reappear() {
        let chat = Chat::default();
        let tx = EventHub::new();
        let (mut events, _) = tx.subscribe(None);
        let message = json!({"type":"chat","id":"m"});
        chat.publish(&tx, message.clone());
        chat.publish(&tx, message.clone());
        assert!(events.try_recv().is_ok());
        assert!(events.try_recv().is_err());
        chat.event(
            &tx,
            "channel.chat.message_delete",
            &json!({"message_id":"next"}),
        );
        assert!(events.try_recv().unwrap().data.contains("chat-delete"));
        chat.publish(&tx, json!({"type":"chat","id":"next"}));
        assert!(events.try_recv().is_err());
        chat.event(
            &tx,
            "channel.chat.clear_user_messages",
            &json!({"target_user_id":"u"}),
        );
        assert!(events.try_recv().unwrap().data.contains("chat-clear-user"));
        chat.event(&tx, "channel.chat.clear", &json!({}));
        assert!(events.try_recv().unwrap().data.contains("chat-clear"));
    }
    #[test]
    fn legacy_native_ranges_are_bounded_and_keep_real_alt_text() {
        let chat = Chat::default();
        let parts = chat.irc_segments("🌵 Kappa!", "25:2-6/invalid:999-1000");
        assert_eq!(parts[0]["value"], "🌵 ");
        assert_eq!(parts[1]["code"], "Kappa");
        assert_eq!(parts[2]["value"], "!");
        chat.eventsub_ready();
        assert!(!chat.irc_enabled());
    }
}
