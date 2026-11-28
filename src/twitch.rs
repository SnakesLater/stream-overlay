use serde::Deserialize;
use serde_json::{json, Value};
use std::{
    sync::{Arc, Mutex},
    time::{Duration, Instant, SystemTime, UNIX_EPOCH},
};
use crate::delivery::EventHub;

#[derive(Deserialize)]
pub(super) struct Config {
    pub(super) client_id: String,
    pub(super) client_secret: String,
    pub(super) channel: String,
}
struct Token {
    value: String,
    expires: Instant,
    validated: Instant,
}

// Only the explicitly selected public fields below leave this module.
pub fn initial() -> Value {
    json!({"type":"stream-info", "status":"loading"})
}

async fn response_json(response: reqwest::Response) -> Result<Value, &'static str> {
    match response.status().as_u16() {
        200..=299 => response.json().await.map_err(|_| "invalid-response"),
        401 => Err("unauthorized"),
        429 => Err("rate-limited"),
        _ => Err("unavailable"),
    }
}
async fn get(
    client: &reqwest::Client,
    config: &Config,
    token: &Token,
    endpoint: &str,
    key: &str,
    value: &str,
) -> Result<Value, &'static str> {
    let response = client
        .get(format!("https://api.twitch.tv/helix/{endpoint}"))
        .header("Client-Id", &config.client_id)
        .bearer_auth(&token.value)
        .query(&[(key, value)])
        .send()
        .await
        .map_err(|_| "network")?;
    response_json(response).await
}
async fn authorize(client: &reqwest::Client, config: &Config) -> Result<Token, &'static str> {
    let response = client
        .post("https://id.twitch.tv/oauth2/token")
        .form(&[
            ("client_id", config.client_id.as_str()),
            ("client_secret", config.client_secret.as_str()),
            ("grant_type", "client_credentials"),
        ])
        .send()
        .await
        .map_err(|_| "network")?;
    let data = response_json(response).await?;
    let value = data["access_token"]
        .as_str()
        .filter(|s| !s.is_empty())
        .ok_or("invalid-token")?
        .to_string();
    let lifetime = data["expires_in"].as_u64().ok_or("invalid-token")?;
    Ok(Token {
        value,
        expires: Instant::now() + Duration::from_secs(lifetime.saturating_sub(60)),
        validated: Instant::now() - Duration::from_secs(3601),
    })
}
fn public_info(channel: &Value, stream: Option<&Value>) -> Value {
    json!({
        "type": "stream-info", "status": "ok",
        "channel": channel["broadcaster_name"].as_str().unwrap_or(""),
        "title": channel["title"].as_str().unwrap_or(""),
        "category": channel["game_name"].as_str().unwrap_or(""),
        "tags": channel["tags"].as_array().cloned().unwrap_or_default(),
        "live": stream.is_some(),
        "started_at": stream.and_then(|s| s["started_at"].as_str()),
        "viewer_count": stream.and_then(|s| s["viewer_count"].as_u64()),
        "updated_at": SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_secs(),
    })
}
async fn poll(
    client: &reqwest::Client,
    config: &Config,
    token: &mut Option<Token>,
    broadcaster: &mut Option<String>,
) -> Result<Value, &'static str> {
    if token.as_ref().is_none_or(|t| Instant::now() >= t.expires) {
        *token = Some(authorize(client, config).await?);
    }
    let auth = token.as_mut().ok_or("invalid-token")?;
    if auth.validated.elapsed() >= Duration::from_secs(3600) {
        let response = client
            .get("https://id.twitch.tv/oauth2/validate")
            .header("Authorization", format!("OAuth {}", auth.value))
            .send()
            .await
            .map_err(|_| "network")?;
        response_json(response).await?;
        auth.validated = Instant::now();
    }
    if broadcaster.is_none() {
        let users = get(client, config, auth, "users", "login", &config.channel).await?;
        *broadcaster = Some(
            users["data"][0]["id"]
                .as_str()
                .ok_or("channel-not-found")?
                .to_string(),
        );
    }
    let id = broadcaster.as_deref().ok_or("channel-not-found")?;
    let channel = get(client, config, auth, "channels", "broadcaster_id", id).await?;
    let stream = get(client, config, auth, "streams", "user_id", id).await?;
    let channel = channel["data"]
        .as_array()
        .and_then(|d| d.first())
        .ok_or("channel-not-found")?;
    let streams = stream["data"].as_array().ok_or("invalid-response")?;
    Ok(public_info(channel, streams.first()))
}

pub async fn run(tx: EventHub, snapshot: Arc<Mutex<Value>>, radar: Arc<crate::radar_stats::Stats>) {
    let config = std::fs::read_to_string(".twitch.local.json")
        .ok()
        .and_then(|raw| serde_json::from_str::<Config>(&raw).ok());
    let Some(config) = config else {
        let data = json!({"type":"stream-info", "status":"unconfigured"});
        *snapshot.lock().unwrap() = data.clone();
        tx.send(data.to_string());
        eprintln!("Twitch stream info: local configuration missing or invalid");
        return;
    };
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(10))
        .build()
        .unwrap();
    let mut token = None;
    let mut broadcaster = None;
    loop {
        let data = match poll(&client, &config, &mut token, &mut broadcaster).await {
            Ok(data) => data,
            Err(error) => {
                if error == "unauthorized" {
                    token = None;
                }
                // Deliberately never log request bodies, tokens, or credentials.
                eprintln!("Twitch stream info: {error}; retrying in 30 seconds");
                let mut old = snapshot.lock().unwrap().clone();
                old["status"] = json!("unavailable");
                old
            }
        };
        *snapshot.lock().unwrap() = data.clone();
        radar.viewers(&tx, (data["status"] == "ok" && data["live"] == true).then(|| data["viewer_count"].as_u64()).flatten());
        tx.send(data.to_string());
        tokio::time::sleep(Duration::from_secs(30)).await;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn metadata_is_allowlisted_and_offline_is_not_live() {
        let channel = json!({"broadcaster_name":"Name", "title":"Title", "game_name":"Game", "tags":["English"], "secret":"must not escape"});
        let data = public_info(&channel, None);
        assert_eq!(data["live"], false);
        assert_eq!(data["title"], "Title");
        assert!(data["started_at"].is_null());
        assert!(data["viewer_count"].is_null());
        assert!(!data.to_string().contains("must not escape"));
        let live = public_info(
            &channel,
            Some(&json!({"started_at":"2026-11-08T12:00:00Z","viewer_count":3,"user_id":"private-stream-id"})),
        );
        assert_eq!(live["live"], true);
        assert_eq!(live["started_at"], "2026-11-08T12:00:00Z");
        assert_eq!(live["viewer_count"], 3); assert!(!live.to_string().contains("private-stream-id"));
    }
}
