use crate::delivery::EventHub;
use serde::Serialize;
use serde_json::{json, Value};
use std::{
    collections::HashMap,
    sync::{Arc, Mutex},
    time::Duration,
};
use zbus::{Connection, Proxy};

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Playback {
    Playing,
    Paused,
    Stopped,
    #[default]
    Unavailable,
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize)]
pub struct Track {
    pub status: Playback,
    pub title: String,
    pub artist: String,
}
impl Track {
    fn fields(status: Playback, title: &str, artist: &str) -> Self {
        Self {
            status,
            title: title.trim().chars().take(512).collect(),
            artist: artist.trim().chars().take(256).collect(),
        }
    }
    pub fn message(&self) -> Value {
        json!({"type":"now-playing", "status":self.status, "title":self.title, "artist":self.artist})
    }
}

fn publish(state: &Mutex<Track>, tx: &EventHub, next: Track) {
    let mut current = state.lock().unwrap();
    if *current != next {
        *current = next;
        tx.send(current.message().to_string());
    }
}

pub async fn run(tx: EventHub, state: Arc<Mutex<Track>>) {
    let mut connection = None;
    let mut tick = tokio::time::interval(Duration::from_secs(2));
    tick.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);
    loop {
        tick.tick().await;
        if tx.viewer_count() == 0 {
            continue;
        }
        // Reuse one session connection, reconnecting only after a bus failure.
        let result = tokio::time::timeout(Duration::from_secs(3), async {
            if connection.is_none() {
                connection = Some(Connection::session().await?);
            }
            read(connection.as_ref().unwrap()).await
        })
        .await;
        let next = match result {
            Ok(Ok(track)) => track,
            _ => {
                connection = None;
                Track::default()
            }
        };
        publish(&state, &tx, next);
    }
}

async fn read(conn: &Connection) -> Result<Track, zbus::Error> {
    let dbus = Proxy::new(conn, "org.freedesktop.DBus", "/", "org.freedesktop.DBus").await?;
    let names: Vec<String> = dbus.call("ListNames", &()).await?;
    let mut players: Vec<_> = names
        .into_iter()
        .filter(|name| name.starts_with("org.mpris.MediaPlayer2.") && !name.contains("playerctld"))
        .collect();
    players.sort();
    if let Ok(preference) = std::env::var("TTFX_MPRIS_PLAYER") {
        if let Some(name) = players.iter().find(|name| name.ends_with(&preference)) {
            return Ok(from_player(conn, name).await.unwrap_or_default());
        }
    }
    let mut fallback = None;
    for name in players {
        if let Some(track) = from_player(conn, &name).await {
            if track.status == Playback::Playing {
                return Ok(track);
            }
            if fallback.is_none() {
                fallback = Some(track);
            }
        }
    }
    Ok(fallback.unwrap_or_default())
}

async fn from_player(conn: &Connection, name: &str) -> Option<Track> {
    let player = Proxy::new(
        conn,
        name,
        "/org/mpris/MediaPlayer2",
        "org.mpris.MediaPlayer2.Player",
    )
    .await
    .ok()?;
    let status: String = player.get_property("PlaybackStatus").await.ok()?;
    let status = match status.as_str() {
        "Playing" => Playback::Playing,
        "Paused" => Playback::Paused,
        _ => Playback::Stopped,
    };
    let metadata: HashMap<String, zbus::zvariant::OwnedValue> =
        player.get_property("Metadata").await.ok()?;
    let title = metadata
        .get("xesam:title")
        .and_then(|value| match &**value {
            zbus::zvariant::Value::Str(text) => Some(text.as_str()),
            _ => None,
        })
        .unwrap_or_default();
    let artist = metadata
        .get("xesam:artist")
        .map(|value| match &**value {
            zbus::zvariant::Value::Str(text) => text.to_string(),
            zbus::zvariant::Value::Array(items) => items
                .iter()
                .filter_map(|item| match item {
                    zbus::zvariant::Value::Str(text) => Some(text.as_str()),
                    _ => None,
                })
                .collect::<Vec<_>>()
                .join(", "),
            _ => String::new(),
        })
        .unwrap_or_default();
    if title.is_empty() && artist.is_empty() {
        None
    } else {
        Some(Track::fields(status, title, &artist))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn public_metadata_is_bounded_without_splitting_unicode() {
        let track = Track::fields(
            Playback::Playing,
            &format!("  {}  ", "é".repeat(600)),
            " Artist ",
        );
        assert_eq!(track.title.chars().count(), 512);
        assert_eq!(track.artist, "Artist");
        assert_eq!(track.message()["status"], "playing");
    }
    #[test]
    fn only_changes_publish_and_a_lost_player_clears_the_track() {
        let hub = EventHub::new();
        let (mut receiver, _) = hub.subscribe(None);
        let state = Mutex::new(Track::default());
        let track = Track::fields(Playback::Playing, "Song", "Artist");
        publish(&state, &hub, track.clone());
        assert_eq!(
            serde_json::from_str::<Value>(&receiver.try_recv().unwrap().data).unwrap()["title"],
            "Song"
        );
        publish(&state, &hub, track);
        assert!(receiver.try_recv().is_err());
        publish(&state, &hub, Track::default());
        let event: Value = serde_json::from_str(&receiver.try_recv().unwrap().data).unwrap();
        assert_eq!(event["status"], "unavailable");
        assert_eq!(event["title"], "");
    }
}
