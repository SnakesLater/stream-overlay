use super::{cfg_json, load_theme_vars, AppState};
use crate::delivery::{EventHub, Frame, TARGETS};
use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        Query, State,
    },
    http::{header, HeaderMap, StatusCode},
    response::{
        sse::{Event, KeepAlive},
        Response, Sse,
    },
};
use futures::{
    stream::{self, BoxStream},
    StreamExt,
};
use serde::Deserialize;
use serde_json::json;
use std::sync::Arc;
use tokio_stream::wrappers::{BroadcastStream, WatchStream};

#[derive(Deserialize)]
pub(super) struct Options {
    transport: Option<String>,
    duel: Option<f64>,
}

pub(super) async fn events(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(options): Query<Options>,
) -> Sse<impl futures::Stream<Item = Result<Event, axum::Error>>> {
    let duel = options.duel
        .filter(|n| n.is_finite() && local_origin(&headers))
        .map(|n| state.chat.faceoff.watch(n));
    let after = headers
        .get("last-event-id")
        .and_then(|h| h.to_str().ok())
        .and_then(|s| s.parse().ok());
    let (receiver, replay) = state.tx.subscribe(after);
    let controls = BroadcastStream::new(receiver).map(|message| match message {
        Ok(event) => Ok(Event::default().id(event.id.to_string()).data(event.data)),
        // Reconnect with Last-Event-ID so retained controls replay after backpressure.
        Err(error) => Err(axum::Error::new(error)),
    });
    let mut streams: Vec<BoxStream<'static, Result<Event, axum::Error>>> = vec![controls.boxed()];
    let viewer = if options.transport.as_deref() == Some("websocket") {
        None
    } else {
        streams.push(
            WatchStream::new(state.tx.audio_receiver())
                .filter_map(|data| async move { data.map(|data| Ok(Event::default().data(data))) })
                .boxed(),
        );
        for (target, name) in TARGETS.iter().enumerate() {
            streams.push(
                WatchStream::new(state.tx.frame_receiver(target))
                    .filter_map(|frame| async move { frame })
                    .scan(0, move |started, frame| {
                        let first = *started != frame.run;
                        let mut events = Vec::new();
                        if first {
                            events.push(Ok(Event::default().data(config(&frame))));
                            events.push(Ok(Event::default().data(
                                json!({"type":"ttfx-reset","target":name}).to_string(),
                            )));
                        }
                        if !frame.data.is_empty() {
                            let packet = frame.packet(first);
                            let data = std::str::from_utf8(&packet[2..])
                                .expect("TTFX decoder supplies valid UTF-8");
                            events.push(Ok(Event::default().data(
                                json!({"type":"ttfx","target":name,"data":data})
                                    .to_string(),
                            )));
                            *started = frame.run;
                        }
                        futures::future::ready(Some(events))
                    })
                    .flat_map(stream::iter)
                    .boxed(),
            );
        }
        Some(state.tx.viewer())
    };
    let targets = json!({"bg":cfg_json("bg"),"strip":cfg_json("strip"),"chat":cfg_json("chat"),"alert":cfg_json("alert")});
    let mut init = vec![
        Ok(Event::default().data(r#"{"type":"hello"}"#)),
        Ok(Event::default().data(state.goals.lock().unwrap().snapshot())),
        Ok(Event::default().data(state.activity.lock().unwrap().snapshot().to_string())),
        Ok(Event::default().data(state.radar_stats.snapshot(crate::radar_stats::now()).to_string())),
        Ok(Event::default().data(state.now_playing.lock().unwrap().message().to_string())),
        Ok(Event::default().data(json!({"type":"ttfx-config","targets":targets}).to_string())),
    ];
    if let Some(vars) = load_theme_vars() {
        init.push(Ok(
            Event::default().data(json!({"type":"theme","vars":vars}).to_string())
        ));
    }
    init.push(Ok(
        Event::default().data(state.stream_info.lock().unwrap().to_string())
    ));
    init.extend(
        replay
            .into_iter()
            .map(|event| Ok(Event::default().id(event.id.to_string()).data(event.data))),
    );
    let live = stream::select_all(streams).map(move |event| {
        let _keep_viewer = &viewer;
        let _keep_duel = &duel;
        event
    });
    Sse::new(stream::iter(init).chain(live)).keep_alive(KeepAlive::default())
}

fn config(frame: &Frame) -> String {
    let (cols, rows, fps) = frame.grid;
    let mut targets = serde_json::Map::new();
    targets.insert(
        TARGETS[frame.target].into(),
        json!({"cols":cols,"rows":rows,"fps":fps}),
    );
    json!({"type":"ttfx-config","targets":targets}).to_string()
}

pub(super) fn local_origin(headers: &HeaderMap) -> bool {
    let Some(host) = headers.get(header::HOST).and_then(|h| h.to_str().ok()) else {
        return false;
    };
    let Ok(url) = reqwest::Url::parse(&format!("http://{host}")) else {
        return false;
    };
    let local = url.host_str().is_some_and(|name| {
        name == "localhost"
            || name
                .trim_matches(['[', ']'])
                .parse::<std::net::IpAddr>()
                .is_ok_and(|ip| ip.is_loopback())
    });
    local
        && headers.get(header::ORIGIN).is_none_or(|origin| {
            origin
                .to_str()
                .is_ok_and(|value| value == format!("http://{host}"))
        })
}

pub(super) async fn frames(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    ws: WebSocketUpgrade,
) -> Result<Response, StatusCode> {
    if !local_origin(&headers) {
        return Err(StatusCode::FORBIDDEN);
    }
    Ok(ws.on_upgrade(move |socket| send_media(socket, state.tx.clone())))
}

enum Media {
    Audio(Arc<str>),
    Frame(Arc<Frame>),
}
async fn send_media(mut socket: WebSocket, hub: EventHub) {
    let _viewer = hub.viewer();
    let mut streams: Vec<BoxStream<'static, Media>> = vec![WatchStream::new(hub.audio_receiver())
        .filter_map(|data| async move { data.map(Media::Audio) })
        .boxed()];
    for target in 0..4 {
        streams.push(
            WatchStream::new(hub.frame_receiver(target))
                .filter_map(|frame| async move { frame.map(Media::Frame) })
                .boxed(),
        );
    }
    let mut stream = stream::select_all(streams);
    let mut started = [0; 4];
    loop {
        let media = tokio::select! {
            incoming = socket.recv() => {
                match incoming {None | Some(Err(_)) | Some(Ok(Message::Close(_))) => break, _ => continue}
            }
            media = stream.next() => match media {Some(media) => media, None => break},
        };
        match media {
            Media::Audio(data) => {
                if socket.send(Message::Text(data.to_string())).await.is_err() {
                    break;
                }
            }
            Media::Frame(frame) => {
                let first = started[frame.target] != frame.run;
                if first && socket.send(Message::Text(config(&frame))).await.is_err() {
                    break;
                }
                if socket
                    .send(Message::Binary(frame.packet(first)))
                    .await
                    .is_err()
                {
                    break;
                }
                if !frame.data.is_empty() {
                    started[frame.target] = frame.run;
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn websocket_accepts_only_loopback_hosts_and_matching_browser_origins() {
        let mut headers = HeaderMap::new();
        headers.insert(header::HOST, "127.0.0.1:8787".parse().unwrap());
        assert!(local_origin(&headers));
        headers.insert(header::ORIGIN, "http://127.0.0.1:8787".parse().unwrap());
        assert!(local_origin(&headers));
        headers.insert(header::ORIGIN, "https://example.com".parse().unwrap());
        assert!(!local_origin(&headers));
        headers.insert(header::HOST, "example.com:8787".parse().unwrap());
        headers.insert(header::ORIGIN, "http://example.com:8787".parse().unwrap());
        assert!(!local_origin(&headers));
        headers.insert(header::HOST, "[::1]:8787".parse().unwrap());
        headers.remove(header::ORIGIN);
        assert!(local_origin(&headers));
    }
}
