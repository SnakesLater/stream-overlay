use super::{twitch::Config, Alert, AppState};
use axum::{
    extract::{Query, State},
    http::{header, HeaderMap, StatusCode},
    response::{IntoResponse, Redirect, Response},
};
use futures::{FutureExt, StreamExt};
use rand::{distributions::Alphanumeric, Rng};
use serde::Deserialize;
use serde_json::{json, Value};
use std::{
    collections::VecDeque,
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};
use tokio::time::{sleep, timeout};
use tokio_tungstenite::{connect_async, tungstenite::Message};

const CALLBACK: &str = "http://localhost:8787/auth/twitch/callback";
const ALERT_SCOPES: &str =
    "moderator:read:followers channel:read:subscriptions bits:read channel:read:redemptions";
const SCOPES: &str = "moderator:read:followers channel:read:subscriptions bits:read channel:read:redemptions user:read:chat";
const CHAT_TYPES: [&str; 4] = [
    "channel.chat.message",
    "channel.chat.message_delete",
    "channel.chat.clear_user_messages",
    "channel.chat.clear",
];
const CHAT_NOTICE: &str = "channel.chat.notification";

const FILE: &str = ".twitch-grant.local.json";
const WS: &str = "wss://eventsub.wss.twitch.tv/ws";
type Result<T> = std::result::Result<T, &'static str>;

#[derive(Default)]
pub(super) struct OAuth {
    pending: Mutex<Option<(String, Instant)>>,
    exchange: tokio::sync::Mutex<()>,
    status: Mutex<Option<String>>,
    changed: tokio::sync::Notify,
    pub support: Arc<crate::twitch_support::Support>,
}

fn config() -> Result<Config> {
    serde_json::from_slice(
        &std::fs::read(".twitch.local.json").map_err(|_| "Missing local Twitch settings")?,
    )
    .map_err(|_| "Invalid local Twitch settings")
}

pub(super) async fn start(State(app): State<Arc<AppState>>) -> Response {
    let Ok(cfg) = config() else {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            "Check local Twitch settings",
        )
            .into_response();
    };
    let nonce: String = rand::thread_rng()
        .sample_iter(&Alphanumeric)
        .take(48)
        .map(char::from)
        .collect();
    *app.oauth.pending.lock().unwrap() = Some((nonce.clone(), Instant::now()));
    let mut url = reqwest::Url::parse("https://id.twitch.tv/oauth2/authorize").unwrap();
    url.query_pairs_mut().extend_pairs([
        ("client_id", cfg.client_id.as_str()),
        ("response_type", "code"),
        ("redirect_uri", CALLBACK),
        ("scope", SCOPES),
        ("state", &nonce),
    ]);
    ([(header::SET_COOKIE,format!("overlay_oauth={nonce}; Path=/auth/twitch/callback; HttpOnly; SameSite=Lax; Max-Age=600")), (header::CACHE_CONTROL,"no-store".into())],Redirect::temporary(url.as_str())).into_response()
}

#[derive(Deserialize)]
pub(super) struct Callback {
    state: Option<String>,
    code: Option<String>,
}

fn http() -> reqwest::Client {
    reqwest::Client::builder()
        .timeout(Duration::from_secs(10))
        .build()
        .unwrap()
}

async fn exchange(
    client: &reqwest::Client,
    cfg: &Config,
    fields: &[(&str, &str)],
) -> Result<Value> {
    let mut form = vec![
        ("client_id", cfg.client_id.as_str()),
        ("client_secret", cfg.client_secret.as_str()),
    ];
    form.extend_from_slice(fields);
    client
        .post("https://id.twitch.tv/oauth2/token")
        .form(&form)
        .send()
        .await
        .map_err(|_| "Twitch unavailable")?
        .error_for_status()
        .map_err(|_| "Token exchange failed. Reconnect Twitch.")?
        .json()
        .await
        .map_err(|_| "Invalid token response")
}

fn token(v: &Value) -> Result<&str> {
    v["access_token"].as_str().ok_or("Missing access token")
}

struct Identity {
    id: String,
    chat: bool,
}

async fn validate(client: &reqwest::Client, cfg: &Config, access: &str) -> Result<Identity> {
    let v: Value = client
        .get("https://id.twitch.tv/oauth2/validate")
        .bearer_auth(access)
        .send()
        .await
        .map_err(|_| "Twitch unavailable")?
        .error_for_status()
        .map_err(|_| "Token expired or revoked")?
        .json()
        .await
        .map_err(|_| "Invalid validation response")?;
    identity(&v, cfg)
}

fn identity(v: &Value, cfg: &Config) -> Result<Identity> {
    if v["client_id"] != cfg.client_id
        || !v["login"]
            .as_str()
            .is_some_and(|l| l.eq_ignore_ascii_case(&cfg.channel))
    {
        return Err("Authorize with the configured broadcaster account");
    }
    if !ALERT_SCOPES.split_whitespace().all(|s| {
        v["scopes"]
            .as_array()
            .is_some_and(|a| a.iter().any(|item| item == s))
    }) {
        return Err("Missing required alert permissions");
    }
    Ok(Identity {
        id: v["user_id"]
            .as_str()
            .ok_or("Missing broadcaster ID")?
            .into(),
        chat: v["scopes"]
            .as_array()
            .is_some_and(|scopes| scopes.iter().any(|scope| scope == "user:read:chat")),
    })
}

fn save(v: &Value) -> Result<()> {
    let refresh = v["refresh_token"].as_str().ok_or("Missing refresh token")?;
    let mut file =
        tempfile::NamedTempFile::new_in(".").map_err(|_| "Cannot create private token file")?;
    serde_json::to_writer(&mut file, refresh).map_err(|_| "Cannot write token file")?;
    file.persist(FILE).map_err(|_| "Cannot save token file")?;
    Ok(())
}

pub(super) async fn callback(
    State(app): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(q): Query<Callback>,
) -> Response {
    let cookie = headers
        .get(header::COOKIE)
        .and_then(|v| v.to_str().ok())
        .and_then(|v| {
            v.split(';')
                .find_map(|c| c.trim().strip_prefix("overlay_oauth="))
        });
    {
        let mut pending = app.oauth.pending.lock().unwrap();
        if !pending.as_ref().is_some_and(|(s, t)| {
            t.elapsed().as_secs() < 600
                && Some(s.as_str()) == cookie
                && cookie == q.state.as_deref()
        }) {
            return (StatusCode::BAD_REQUEST,"Authorization expired or browser mismatch. Restart at http://localhost:8787/auth/twitch").into_response();
        }
        pending.take();
    }
    let result: Result<()> = async {
        let code = q.code.as_deref().ok_or("Authorization canceled")?;
        let _guard = app.oauth.exchange.lock().await;
        let cfg = config()?;
        let client = http();
        let grant = exchange(
            &client,
            &cfg,
            &[
                ("grant_type", "authorization_code"),
                ("code", code),
                ("redirect_uri", CALLBACK),
            ],
        )
        .await?;
        if !validate(&client, &cfg, token(&grant)?).await?.chat {
            return Err("Chat permission was not granted. Restart Twitch authorization.");
        }
        save(&grant)?;
        app.oauth.changed.notify_one();
        Ok(())
    }
    .await;
    match result {
        Ok(()) => Redirect::to("/auth/twitch/status").into_response(),
        Err(e) => (StatusCode::BAD_REQUEST, e).into_response(),
    }
}

pub(super) async fn status(State(app): State<Arc<AppState>>) -> String {
    app.oauth
        .status
        .lock()
        .unwrap()
        .clone()
        .unwrap_or_else(|| "Waiting for broadcaster authorization".into())
}

fn takeover(kind: &str, e: &Value) -> Option<Value> {
    let name = if e["is_anonymous"]==true { "Anonymous" } else { e["user_name"].as_str().unwrap_or("Anonymous") };
    let (kind, amount) = match kind {
        "channel.raid" => {
            return Some(
                json!({"type":"raid","channel":e["from_broadcaster_user_name"],"viewers":e["viewers"]}),
            )
        }
        "channel.follow" => ("follow", Value::Null),
        "channel.subscribe" if e["is_gift"] != true => ("sub", Value::Null),
        "channel.subscription.message" => ("resub", e["cumulative_months"].clone()),
        "channel.subscription.gift" => ("gift", e["total"].clone()),
        "channel.cheer" => ("bits", e["bits"].clone()),
        "channel.channel_points_custom_reward_redemption.add" => ("redemption", Value::Null),
        _ => return None,
    };
    let mut alert=json!({"type":"takeover","kind":kind,"channel":name,"amount":amount,"reward":e["reward"]["title"]});
    let role=match kind {
        "follow" => Some("follower"), "gift" => Some("gifter"),
        "sub" | "resub" => Some("subscriber"), "bits" => Some("cheerer"), _ => None,
    };
    if e["is_anonymous"]!=true {
        if let (Some(role),Some(id))=(role,e["user_id"].as_str().filter(|id|!id.is_empty())) {
            alert["contact"]=json!({"id":id,"role":role});
        }
    }
    Some(alert)
}

fn subscriptions(id: &str, chat: bool) -> Vec<(&'static str, &'static str, Value)> {
    let mut subscriptions = Vec::new();
    for kind in [
        "channel.raid",
        "channel.follow",
        "channel.subscribe",
        "channel.subscription.message",
        "channel.subscription.gift",
        "channel.cheer",
        "channel.channel_points_custom_reward_redemption.add",
    ] {
        let (version, condition) = match kind {
            "channel.raid" => ("1", json!({"to_broadcaster_user_id":id})),
            "channel.follow" => (
                "2",
                json!({"moderator_user_id":id,"broadcaster_user_id":id}),
            ),
            _ => ("1", json!({"broadcaster_user_id":id})),
        };
        subscriptions.push((kind, version, condition));
    }
    if chat {
        for kind in CHAT_TYPES.into_iter().chain([CHAT_NOTICE]) {
            subscriptions.push((kind, "1", json!({"broadcaster_user_id":id,"user_id":id})));
        }
    }
    subscriptions
}

fn notify(app: &AppState, seen: &mut VecDeque<String>, value: &Value) -> Result<()> {
    let mid = value["metadata"]["message_id"]
        .as_str()
        .ok_or("Missing event ID")?;
    if seen.iter().any(|id| id == mid) {
        return Ok(());
    }
    if seen.len() == 1024 {
        seen.pop_front();
    }
    seen.push_back(mid.into());
    let payload = &value["payload"];
    let kind = payload["subscription"]["type"].as_str().unwrap_or("");
    let event = &payload["event"];
    if matches!(kind, "channel.chat.message" | CHAT_NOTICE) {
        app.oauth.support.observe_chat(event);
    }
    if kind == CHAT_NOTICE {
        let at = crate::radar_stats::twitch_time(&value["metadata"]["message_timestamp"])
            .unwrap_or_else(crate::radar_stats::now);
        app.oauth.support.observe_notice(event, at);
        return Ok(());
    }
    if app.chat.event(&app.tx, kind, event) {
        return Ok(());
    }
    if let Some(mut alert) = takeover(kind, event) {
        let timestamp = crate::radar_stats::twitch_time(&value["metadata"]["message_timestamp"])
            .unwrap_or_else(crate::radar_stats::now);
        let supporter = if kind == "channel.raid" { &event["from_broadcaster_user_id"] } else { &event["user_id"] };
        let supporter = supporter.as_str().filter(|id| !id.is_empty() && id.len() <= 128 && event["is_anonymous"] != true);
        if let Some(delta) = app.radar_stats.event(&app.tx, mid, timestamp, &alert, event) {
            alert["radar_delta"] = delta;
        }
        if alert["kind"] == "gift" {
            if let Some(amount) = alert["amount"].as_u64().and_then(|n| usize::try_from(n).ok()).filter(|&n| n > 0) {
                app.oauth.support.gift(mid, timestamp, supporter, amount);
                alert["radar_gift"] = json!(mid);
            }
        }
        let activity=app.activity.lock().unwrap().record(mid,&alert);
        if let Some(event)=activity {app.tx.send(json!({"type":"activity","event":event}).to_string());}
        let mut goals = app.goals.lock().unwrap();
        if goals.record(mid, &mut alert, event) {
            app.tx.send(goals.snapshot());
        }
        app.alerts.lock().unwrap().push_back(Alert {
            takeover: Some(alert),
            supporter: supporter.map(str::to_owned),
            title: String::new(),
            body: String::new(),
        });
    }
    Ok(())
}

type Socket =
    tokio_tungstenite::WebSocketStream<tokio_tungstenite::MaybeTlsStream<tokio::net::TcpStream>>;
fn old_notification(app: &AppState, seen: &mut VecDeque<String>, message: Message) -> Result<()> {
    if let Message::Text(raw) = message {
        let value: Value = serde_json::from_str(&raw).map_err(|_| "Invalid EventSub message")?;
        if value["metadata"]["message_type"] == "notification" {
            notify(app, seen, &value)?;
        }
    }
    Ok(())
}
async fn handover(
    old: &mut Socket,
    url: &str,
    app: &AppState,
    seen: &mut VecDeque<String>,
) -> Result<(Socket, Duration)> {
    // Continue consuming the old connection until the new one welcomes us.
    // Normal disconnects still create a fresh session and all subscriptions.
    timeout(Duration::from_secs(20),async {
        let opening=connect_async(url);
        tokio::pin!(opening);
        let mut old_open = true;
        let mut next=loop {
            tokio::select! {
                result=&mut opening => break result.map_err(|_|"EventSub migration failed")?.0,
                message=old.next(), if old_open => match message {
                    Some(Ok(message)) => old_notification(app,seen,message)?,
                    _ => old_open = false,
                },
            }
        };
        loop {
            tokio::select! {
                message=next.next() => {
                    let raw=match message {
                        Some(Ok(Message::Text(raw))) => raw,
                        Some(Ok(Message::Ping(_) | Message::Pong(_))) => continue,
                        _ => return Err("EventSub migration failed"),
                    };
                    let value:Value=serde_json::from_str(&raw).map_err(|_|"Invalid EventSub welcome")?;
                    if value["metadata"]["message_type"]!="session_welcome" { return Err("Missing EventSub welcome") }
                    // Drain already-buffered notifications before releasing the old socket.
                    for _ in 0..4096 {
                        match old.next().now_or_never() { Some(Some(Ok(message)))=>old_notification(app,seen,message)?,_=>break }
                    }
                    let _=timeout(Duration::from_secs(1),old.close(None)).await;
                    let idle=value["payload"]["session"]["keepalive_timeout_seconds"].as_u64().unwrap_or(10)+5;
                    return Ok((next,Duration::from_secs(idle)));
                },
                message=old.next(), if old_open => match message {
                    Some(Ok(message)) => old_notification(app,seen,message)?,
                    _ => old_open = false,
                },
            }
        }
    }).await.map_err(|_|"EventSub migration timed out")?
}

async fn session(app: &AppState, seen: &mut VecDeque<String>) -> Result<()> {
    let cfg = config()?;
    let client = http();
    let grant = {
        let _guard = app.oauth.exchange.lock().await;
        let raw = std::fs::read(FILE).map_err(|_| "Waiting for broadcaster authorization")?;
        let refresh: String = serde_json::from_slice(&raw).map_err(|_| "Reconnect Twitch")?;
        let grant = exchange(
            &client,
            &cfg,
            &[("grant_type", "refresh_token"), ("refresh_token", &refresh)],
        )
        .await?;
        save(&grant)?;
        grant
    };
    let access = token(&grant)?;
    let identity = validate(&client, &cfg, access).await?;
    let id = identity.id;
    app.chat.ensure_channel_emotes(&id);
    if !identity.chat {
        app.chat.ensure_irc(app.tx.clone(), &cfg.channel);
    }
    let mut validated = Instant::now();
    let mut socket = connect_async(WS)
        .await
        .map_err(|_| "Cannot connect to EventSub")?
        .0;
    let mut idle = Duration::from_secs(15);
    let mut ready = false;
    let totals = app.radar_stats.sync(&app.tx, &client, &cfg.client_id, access, &id);
    tokio::pin!(totals);
    loop {
        if validated.elapsed().as_secs() >= 3500 {
            validate(&client, &cfg, access).await?;
            validated = Instant::now();
        }
        let incoming = tokio::select! {
            msg = timeout(idle, socket.next()) => msg,
            _ = &mut totals, if ready => unreachable!("Radar sync runs for the session"),
        };
        let msg = incoming
            .map_err(|_| "EventSub timed out")?
            .ok_or("EventSub disconnected")?
            .map_err(|_| "EventSub connection lost")?;
        let Message::Text(raw) = msg else { continue };
        let v: Value = serde_json::from_str(&raw).map_err(|_| "Invalid EventSub message")?;
        let payload = &v["payload"];
        match v["metadata"]["message_type"].as_str() {
            Some("session_welcome") => {
                idle = Duration::from_secs(
                    payload["session"]["keepalive_timeout_seconds"]
                        .as_u64()
                        .unwrap_or(10)
                        + 5,
                );
                let mut missing = Vec::new();
                for (kind, version, condition) in subscriptions(&id, identity.chat) {
                    let response = client.post("https://api.twitch.tv/helix/eventsub/subscriptions").header("Client-Id",&cfg.client_id).bearer_auth(access)
                        .json(&json!({"type":kind,"version":version,"condition":condition,"transport":{"method":"websocket","session_id":payload["session"]["id"]}})).send().await.map_err(|_| "Subscription request failed")?;
                    if response.status().is_server_error() || response.status().as_u16() == 429 {
                        return Err("Twitch temporarily unavailable");
                    }
                    if !response.status().is_success() {
                        missing.push(kind);
                    }
                }
                let chat_ready =
                    identity.chat && CHAT_TYPES.iter().all(|kind| !missing.contains(kind));
                if chat_ready {
                    app.chat.eventsub_ready();
                } else {
                    app.chat.ensure_irc(app.tx.clone(), &cfg.channel);
                }
                let status = if missing.is_empty() {
                    if chat_ready {
                        "Connected to all seven alert types and chat (12 subscriptions)".into()
                    } else {
                        "Connected to all seven alert types. Chat needs authorization: http://localhost:8787/auth/twitch".into()
                    }
                } else {
                    format!("Connected. Unavailable event types: {}", missing.join(", "))
                };
                *app.oauth.status.lock().unwrap() = Some(status);
                app.oauth.support.connect(&client, &cfg.client_id, access);
                ready = true;
            }

            Some("notification") => notify(app, seen, &v)?,
            Some("session_reconnect") => {
                let url = payload["session"]["reconnect_url"]
                    .as_str()
                    .ok_or("Missing reconnect URL")?;
                let (next, keepalive) = handover(&mut socket, url, app, seen).await?;
                socket = next;
                idle = keepalive;
            }
            Some("revocation") => {
                return Err("An EventSub subscription was revoked. Reconnect Twitch.")
            }
            _ => {}
        }
    }
}

pub(super) async fn listen(app: Arc<AppState>) {
    let mut seen = VecDeque::new();
    loop {
        let result = tokio::select! {
            result = session(&app, &mut seen) => Some(result),
            _ = app.oauth.changed.notified() => None,
        };
        app.oauth.support.disconnect();
        // An OAuth replacement also drops the old WebSocket. A successful
        // Twitch handover stays inside session() and never starts IRC.
        match config() {
            Ok(cfg) => app.chat.ensure_irc(app.tx.clone(), &cfg.channel),
            Err(_) => app.chat.unconfigured(),
        }
        *app.oauth.status.lock().unwrap() = result.and_then(Result::err).map(String::from);
        if result.is_none() {
            continue;
        }
        tokio::select! { _ = sleep(Duration::from_secs(30)) => (), _ = app.oauth.changed.notified() => () }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::delivery::EventHub;

    #[test]
    fn existing_grants_keep_alerts_and_chat_permissions_add_gift_notices() {
        let cfg = Config {
            client_id: "app".into(),
            client_secret: String::new(),
            channel: "channel".into(),
        };
        let mut token = json!({"client_id":"app","login":"Channel","user_id":"42","scopes":ALERT_SCOPES.split_whitespace().collect::<Vec<_>>()});
        let old = identity(&token, &cfg).unwrap();
        assert!(!old.chat);
        assert_eq!(subscriptions(&old.id, old.chat).len(), 7);
        token["scopes"]
            .as_array_mut()
            .unwrap()
            .push(json!("user:read:chat"));
        let new = identity(&token, &cfg).unwrap();
        assert!(new.chat);
        let subscriptions = subscriptions(&new.id, new.chat);
        assert_eq!(subscriptions.len(), 12);
        assert!(subscriptions.iter().any(|(kind, _, _)| *kind == CHAT_NOTICE));
        for (kind, version, condition) in subscriptions
            .iter()
            .filter(|(kind, _, _)| CHAT_TYPES.contains(kind))
        {
            assert!(kind.starts_with("channel.chat."));
            assert_eq!(*version, "1");
            assert_eq!(
                condition,
                &json!({"broadcaster_user_id":"42","user_id":"42"})
            );
        }
        token["login"] = json!("wrong-account");
        assert!(identity(&token, &cfg).is_err());
    }

    fn app() -> AppState {
        AppState {
            system: crate::system::shared(),
            network_probe: Arc::new(crate::network::Probe::default()),
            control_token: String::new(),
            effect_slots: std::array::from_fn(|_| Arc::new(tokio::sync::Semaphore::new(1))),
            goals: Default::default(),
            activity: Default::default(),
            radar_stats: Default::default(),
            oauth: Default::default(),
            chat: Default::default(),
            tx: EventHub::new(),
            alerts: Default::default(),
            locks: crate::TtfxLocks::new(),
            stream_info: Default::default(),
            now_playing: Default::default(),
        }
    }

    #[test]
    fn activity_observes_gifts_once_without_changing_contribution_processing() {
        let app=app();let mut seen=VecDeque::new();
        let event=json!({"metadata":{"message_id":"activity-gift"},"payload":{"subscription":{"type":"channel.subscription.gift"},"event":{"user_id":"u","user_name":"Fixture","total":5,"is_anonymous":false}}});
        notify(&app,&mut seen,&event).unwrap();notify(&app,&mut seen,&event).unwrap();
        let feed=app.activity.lock().unwrap().snapshot();assert_eq!(feed["entries"].as_array().unwrap().len(),1);assert_eq!(feed["entries"][0]["kind"],"gift");assert_eq!(feed["entries"][0]["amount"],5);
        let goals:Value=serde_json::from_str(&app.goals.lock().unwrap().snapshot()).unwrap();assert_eq!(goals["gift"]["total"],5);
        assert_eq!(app.alerts.lock().unwrap().len(),1);
    }

    #[test]
    fn subscriptions_and_cheers_attach_exact_goal_deltas_to_the_alert_queue() {
        let app = app();
        let mut seen = VecDeque::new();
        for (mid, kind, event) in [
            ("a", "channel.subscribe", json!({"is_gift":false})),
            ("b", "channel.subscription.message", json!({"cumulative_months":22})),
            ("c", "channel.subscription.gift", json!({"is_anonymous":true,"total":8})),
            ("d", "channel.subscribe", json!({"is_gift":true})),
            ("e", "channel.cheer", json!({"bits":81})),
        ] {
            let notice = json!({"metadata":{"message_id":mid},
                "payload":{"subscription":{"type":kind},"event":event}});
            notify(&app, &mut seen, &notice).unwrap();
            notify(&app, &mut seen, &notice).unwrap();
        }
        let queue = app.alerts.lock().unwrap();
        let alerts: Vec<_> = queue.iter().map(|item| item.takeover.as_ref().unwrap()).collect();
        assert_eq!(alerts.len(), 4);
        assert_eq!(alerts[0]["goal"]["total"], 1);
        assert_eq!(alerts[1]["amount"], 22);
        assert_eq!(alerts[1]["goal"]["total"], 2);
        assert_eq!(alerts[2]["goalReached"], true);
        assert_eq!(alerts[2]["channel"], "Anonymous");
        assert_eq!(alerts[2]["goal"]["before"], 2);
        assert_eq!(alerts[3]["goal"], json!({"category":"bits","revision":4,"before":0,"total":81}));
    }

    #[tokio::test]
    async fn reconnect_handover_consumes_old_chat_before_new_welcome() {
        use futures::SinkExt;
        for close_early in [false, true] {
            let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
            let address = listener.local_addr().unwrap();
            let (signal, received) = tokio::sync::oneshot::channel();
            let server = tokio::spawn(async move {
                let (socket, _) = listener.accept().await.unwrap();
                let mut old = tokio_tungstenite::accept_async(socket).await.unwrap();
                let old_task = tokio::spawn(async move {
                    received.await.unwrap();
                    old.send(Message::Text(json!({"metadata":{"message_id":"packet","message_type":"notification"},
                    "payload":{"subscription":{"type":"channel.chat.message"},"event":{"message_id":"message","chatter_user_name":"Viewer","message":{"text":"Before welcome"}}}}).to_string())).await.unwrap();
                    if close_early {
                        let _ = old.close(None).await;
                        return;
                    }
                    while old.next().await.is_some() {}
                });
                let (socket, _) = listener.accept().await.unwrap();
                let mut next = tokio_tungstenite::accept_async(socket).await.unwrap();
                signal.send(()).unwrap();
                sleep(Duration::from_millis(100)).await;
                next.send(Message::Text(json!({"metadata":{"message_type":"session_welcome"},"payload":{"session":{"keepalive_timeout_seconds":20}}}).to_string())).await.unwrap();
                while next.next().await.is_some() {}
                old_task.abort();
            });
            let mut old = connect_async(format!("ws://{address}/old"))
                .await
                .unwrap()
                .0;
            let app = app();
            let (mut events, _) = app.tx.subscribe(None);
            let (next, idle) = handover(
                &mut old,
                &format!("ws://{address}/new"),
                &app,
                &mut VecDeque::new(),
            )
            .await
            .unwrap();
            assert_eq!(idle, Duration::from_secs(25));
            let event: Value = serde_json::from_str(&events.try_recv().unwrap().data).unwrap();
            assert_eq!(event["id"], "message");
            assert_eq!(event["segments"][0]["value"], "Before welcome");
            drop(next);
            server.abort();
        }
    }

    #[test]
    fn gift_batch_has_one_takeover_and_anonymous_fallback() {
        assert!(takeover("channel.subscribe", &json!({"is_gift":true})).is_none());
        let alert = takeover(
            "channel.subscription.gift",
            &json!({"total":5,"user_name":null}),
        )
        .unwrap();
        assert_eq!(alert["amount"], 5);
        assert_eq!(alert["channel"], "Anonymous");
    }

    #[test]
    fn positive_radar_roles_use_supported_events_and_preserve_anonymous_gifts() {
        let follow=takeover("channel.follow",&json!({"user_id":"u","user_name":"Follower"})).unwrap();
        assert_eq!(follow["contact"],json!({"id":"u","role":"follower"}));
        let gift=takeover("channel.subscription.gift",&json!({"user_id":"g","total":5,"is_anonymous":false})).unwrap();
        assert_eq!(gift["contact"],json!({"id":"g","role":"gifter"}));
        let anonymous=takeover("channel.subscription.gift",&json!({"user_id":"must-not-be-used","user_name":"must-not-be-used","total":5,"is_anonymous":true})).unwrap();
        assert!(anonymous.get("contact").is_none());assert!(!anonymous.to_string().contains("must-not-be-used"));
    }

    #[test]
    fn redemption_and_raid_preserve_panel_fields() {
        let alert = takeover(
            "channel.channel_points_custom_reward_redemption.add",
            &json!({"reward":{"title":"Stretch"}}),
        )
        .unwrap();
        assert_eq!(alert["reward"], "Stretch");
        let raid = takeover(
            "channel.raid",
            &json!({"from_broadcaster_user_name":"RaidCrew","viewers":42}),
        )
        .unwrap();
        assert_eq!(
            raid,
            json!({"type":"raid","channel":"RaidCrew","viewers":42})
        );
    }
}
