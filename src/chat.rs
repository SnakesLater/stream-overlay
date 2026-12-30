use crate::{delivery::EventHub, emotes::Catalog};
use serde_json::{json, Value};
use std::{
    collections::{HashSet, VecDeque},
    net::{Shutdown, TcpStream},
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc, Condvar, Mutex, OnceLock,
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
enum Transport {
    #[default]
    Connecting,
    EventSub,
    Irc {
        channel: String,
        socket: Option<TcpStream>,
    },
}

#[derive(Default)]
pub struct Chat {
    pub faceoff: crate::faceoff::League,
    pub emotes: Arc<Catalog>,
    seen: Mutex<Recent>,
    deleted: Mutex<Recent>,
    transport: Mutex<Transport>,
    irc_worker: OnceLock<()>,
    irc_requested: Condvar,
    channel_started: AtomicBool,
}
impl Chat {
    pub fn transport(&self) -> &'static str {
        match &*self.transport.lock().unwrap() {
            Transport::Connecting => "connecting",
            Transport::EventSub => "eventsub",
            Transport::Irc { .. } => "irc-fallback",
        }
    }

    fn select(&self, next: Transport) {
        let mut current = self.transport.lock().unwrap();
        if let Transport::Irc { channel, socket } = &mut *current {
            // A partial welcome can request the same fallback as a disconnect.
            if matches!(&next, Transport::Irc { channel: new, .. } if new == channel) {
                return;
            }
            if let Some(stream) = socket.take() {
                let _ = stream.shutdown(Shutdown::Both);
            }
        }
        *current = next;
        self.irc_requested.notify_one();
    }

    pub fn ensure_irc(self: &Arc<Self>, tx: EventHub, channel: &str) {
        self.select(Transport::Irc {
            channel: channel.into(),
            socket: None,
        });
        // One reader for the lifetime of this server. Park it between outages
        // so a rapid disconnect/recovery cannot leave two readers racing.
        self.irc_worker.get_or_init(|| {
            let chat = self.clone();
            std::thread::spawn(move || crate::twitch_irc_loop(tx, chat));
        });
    }

    pub fn wait_for_irc(&self) -> String {
        let mut transport = self.transport.lock().unwrap();
        loop {
            if let Transport::Irc { channel, .. } = &*transport {
                return channel.clone();
            }
            transport = self.irc_requested.wait(transport).unwrap();
        }
    }

    pub fn register_irc(&self, requested: &str, stream: &TcpStream) -> bool {
        let mut transport = self.transport.lock().unwrap();
        if let Transport::Irc { channel, socket } = &mut *transport {
            if channel == requested {
                *socket = stream.try_clone().ok();
                return socket.is_some();
            }
        }
        false
    }

    pub fn irc_connected(&self) -> bool {
        matches!(
            *self.transport.lock().unwrap(),
            Transport::Irc {
                socket: Some(_),
                ..
            }
        )
    }

    pub fn forget_irc(&self) {
        if let Transport::Irc { socket, .. } = &mut *self.transport.lock().unwrap() {
            *socket = None;
        }
    }

    pub fn eventsub_ready(&self) {
        self.select(Transport::EventSub);
    }

    pub fn unconfigured(&self) {
        self.select(Transport::Connecting);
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
    pub fn publish(&self, tx: &EventHub, mut message: Value) {
        let id = message["id"].as_str().unwrap_or("");
        if self.deleted.lock().unwrap().set.contains(id) || !self.seen.lock().unwrap().insert(id) {
            return;
        }
        self.faceoff.observe(&mut message);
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
    }

    #[test]
    fn fallback_can_resume_after_eventsub_and_ignores_duplicate_requests() {
        use std::io::Read;
        use std::net::TcpListener;
        use std::time::Duration;

        let chat = Arc::new(Chat::default());
        // Drive the reader manually using a loopback socket instead of Twitch.
        chat.irc_worker.set(()).unwrap();
        let tx = EventHub::new();
        let fallback = || chat.ensure_irc(tx.clone(), "test");
        assert_eq!(chat.transport(), "connecting");
        chat.eventsub_ready();
        assert_eq!(chat.transport(), "eventsub");
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        for _ in 0..2 {
            fallback();
            assert_eq!(chat.transport(), "irc-fallback");
            let client = TcpStream::connect(listener.local_addr().unwrap()).unwrap();
            let (mut peer, _) = listener.accept().unwrap();
            peer.set_read_timeout(Some(Duration::from_secs(2))).unwrap();
            assert!(!chat.register_irc("stale", &client));
            assert!(chat.register_irc(&chat.wait_for_irc(), &client));
            fallback();
            assert!(chat.irc_connected());
            chat.eventsub_ready();
            assert_eq!(peer.read(&mut [0]).unwrap(), 0);
            assert!(!chat.irc_connected());
            assert!(!chat.register_irc("test", &client));
            assert_eq!(chat.transport(), "eventsub");
        }
        chat.unconfigured();
        assert_eq!(chat.transport(), "connecting");
    }
}
