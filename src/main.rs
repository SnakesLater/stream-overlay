use axum::{
    extract::State,
    http::{header, StatusCode, Uri},
    response::{IntoResponse, Response},
    routing::get,
    Json, Router,
};
use rust_embed::RustEmbed;
use serde::Deserialize;
use serde_json::{json, Value};
use std::collections::VecDeque;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use tokio::time::{interval, Duration};
use delivery::{EventHub, Frame};

#[derive(RustEmbed)]
#[folder = "web/"]
struct Assets;

mod goals;
mod activity;
mod radar_stats;
mod chat;
mod faceoff;
mod emotes;
mod now_playing;
mod delivery;
mod media;
mod control;
mod theme;
mod twitch;
mod twitch_alerts;
mod twitch_support;
mod system;
mod nvidia;
mod storage;
mod network;

#[derive(Clone)]
struct Alert {
    takeover: Option<Value>,
    supporter: Option<String>,
    title: String,
    body: String,
}

struct AppState {
    control_token: String,
    effect_slots: [Arc<tokio::sync::Semaphore>; 4],
    goals: Mutex<goals::SessionGoals>,
    activity: Mutex<activity::Feed>,
    radar_stats: Arc<radar_stats::Stats>,
    oauth: twitch_alerts::OAuth,
    chat: Arc<chat::Chat>,
    tx: EventHub,
    alerts: Arc<Mutex<VecDeque<Alert>>>,
    locks: TtfxLocks,
    stream_info: Arc<Mutex<Value>>,
    now_playing: Arc<Mutex<now_playing::Track>>,
    system: Arc<Mutex<system::Sampler>>,
    network_probe: Arc<network::Probe>,
}

/// Per-target serialization: only runs aiming at the same terminal need to wait
/// for each other (bg / strip / chat / alert are independent xterm.js terminals).
#[derive(Clone)]
struct TtfxLocks {
    bg: Arc<Mutex<()>>,
    strip: Arc<Mutex<()>>,
    chat: Arc<Mutex<()>>,
    alert: Arc<Mutex<()>>,
}

const AUDIO_FFT_SIZE: usize = 4096;
// 46.875 updates/sec; retain the 4096-sample window for bass resolution.
const AUDIO_HOP_SIZE: usize = 1024;
const AUDIO_BAND_COUNT: usize = 48;

struct AudioPlan {
    window: [f64; AUDIO_FFT_SIZE],
    window_sum: f64,
    bands: [(usize, usize); AUDIO_BAND_COUNT],
}
fn audio_plan() -> &'static AudioPlan {
    static PLAN: std::sync::OnceLock<AudioPlan> = std::sync::OnceLock::new();
    PLAN.get_or_init(|| {
        let window = std::array::from_fn(|i| 0.5
            - 0.5 * (std::f64::consts::TAU * i as f64 / (AUDIO_FFT_SIZE - 1) as f64).cos());
        let window_sum = window.iter().sum();
        let bands = std::array::from_fn(|band| {
            let bin_hz = 48_000.0 / AUDIO_FFT_SIZE as f64;
            let low_hz = 40.0 * (16_000.0_f64 / 40.0).powf(band as f64 / AUDIO_BAND_COUNT as f64);
            let high_hz = 40.0 * (16_000.0_f64 / 40.0).powf((band + 1) as f64 / AUDIO_BAND_COUNT as f64);
            let first = ((low_hz / bin_hz).floor() as usize).max(1);
            let end = ((high_hz / bin_hz).ceil() as usize).clamp(first + 1, AUDIO_FFT_SIZE / 2 + 1);
            (first, end)
        });
        AudioPlan { window, window_sum, bands }
    })
}

fn fft_in_place(real: &mut [f64], imag: &mut [f64]) {
    let n = real.len();
    let mut j = 0usize;
    for i in 1..n {
        let mut bit = n >> 1;
        while j & bit != 0 {
            j ^= bit;
            bit >>= 1;
        }
        j ^= bit;
        if i < j {
            real.swap(i, j);
            imag.swap(i, j);
        }
    }

    let mut width = 2;
    while width <= n {
        let angle = -std::f64::consts::TAU / width as f64;
        let (step_real, step_imag) = (angle.cos(), angle.sin());
        for start in (0..n).step_by(width) {
            let (mut twiddle_real, mut twiddle_imag) = (1.0, 0.0);
            for offset in 0..width / 2 {
                let even = start + offset;
                let odd = even + width / 2;
                let odd_real = real[odd] * twiddle_real - imag[odd] * twiddle_imag;
                let odd_imag = real[odd] * twiddle_imag + imag[odd] * twiddle_real;
                real[odd] = real[even] - odd_real;
                imag[odd] = imag[even] - odd_imag;
                real[even] += odd_real;
                imag[even] += odd_imag;

                let next_real = twiddle_real * step_real - twiddle_imag * step_imag;
                twiddle_imag = twiddle_real * step_imag + twiddle_imag * step_real;
                twiddle_real = next_real;
            }
        }
        width *= 2;
    }
}

fn fft_channel(samples: &[f32], channel: usize) -> Vec<f64> {
    let plan = audio_plan();
    let mut real = vec![0.0; AUDIO_FFT_SIZE];
    let mut imag = vec![0.0; AUDIO_FFT_SIZE];
    for i in 0..AUDIO_FFT_SIZE {
        real[i] = samples[i * 2 + channel] as f64 * plan.window[i];
    }
    fft_in_place(&mut real, &mut imag);

    (0..=AUDIO_FFT_SIZE / 2)
        .map(|bin| (real[bin] * real[bin] + imag[bin] * imag[bin]).sqrt() * 2.0 / plan.window_sum)
        .collect()
}

fn analyze_audio(samples: &[f32]) -> (f64, [f64; AUDIO_BAND_COUNT]) {
    let mut square_sum = 0.0;
    for frame in 0..AUDIO_FFT_SIZE {
        let left = samples[frame * 2] as f64;
        let right = samples[frame * 2 + 1] as f64;
        square_sum += left * left + right * right;
    }
    let rms = (square_sum / (AUDIO_FFT_SIZE * 2) as f64).sqrt();
    let left = fft_channel(samples, 0);
    let right = fft_channel(samples, 1);
    let plan = audio_plan();
    let mut bands = [0.0; AUDIO_BAND_COUNT];

    for (band, value) in bands.iter_mut().enumerate() {
        let (first, end) = plan.bands[band];
        // Peak magnitude avoids diluting a narrow tone across hundreds of
        // bins in the wider treble bands. Analyze channels separately so
        // opposite-phase stereo content cannot cancel out.
        let peak = (first..end)
            .map(|bin| ((left[bin].powi(2) + right[bin].powi(2)) * 0.5).sqrt())
            .fold(0.0_f64, f64::max);
        let db = 20.0 * peak.max(1e-6).log10();
        *value = ((db + 78.0) / 66.0).clamp(0.0, 1.0);
    }

    (rms, bands)
}

impl TtfxLocks {
    fn for_target(&self, target: &str) -> Arc<Mutex<()>> {
        match target {
            "strip" => self.strip.clone(),
            "chat" => self.chat.clone(),
            "alert" => self.alert.clone(),
            _ => self.bg.clone(),
        }
    }
    fn new() -> Self {
        TtfxLocks {
            bg: Arc::new(Mutex::new(())),
            strip: Arc::new(Mutex::new(())),
            chat: Arc::new(Mutex::new(())),
            alert: Arc::new(Mutex::new(())),
        }
    }
}

#[tokio::main]
async fn main() {
    let control_token = control::load_token(std::path::Path::new(control::TOKEN_FILE))
        .expect("Cannot initialize the private overlay control token");
    let tx = EventHub::new();
    let now_playing = Arc::new(Mutex::new(now_playing::Track::default()));
    let chat = Arc::new(chat::Chat::default());
    let alerts: Arc<Mutex<VecDeque<Alert>>> = Arc::new(Mutex::new(VecDeque::new()));
    let alert_showing: Arc<Mutex<bool>> = Arc::new(Mutex::new(false));
    let ttfx_locks = TtfxLocks::new();
    let stream_info = Arc::new(Mutex::new(twitch::initial()));
    let radar_stats = Arc::new(radar_stats::Stats::load(std::path::Path::new(radar_stats::FILE)));
    tokio::spawn(twitch::run(tx.clone(), stream_info.clone(), radar_stats.clone()));
    let state = Arc::new(AppState {
        control_token,
        effect_slots: std::array::from_fn(|_| Arc::new(tokio::sync::Semaphore::new(1))),
        goals: Mutex::new(goals::SessionGoals::load(std::path::Path::new(goals::FILE)).expect("Cannot load private stream goals")),
        activity: Default::default(),
        radar_stats,
        oauth: Default::default(),
        chat: chat.clone(),
        stream_info,
        now_playing: now_playing.clone(),
        system: system::shared(),
        network_probe: Arc::new(network::Probe::default()),
        tx: tx.clone(),
        alerts: alerts.clone(),
        locks: ttfx_locks.clone(),
    });

    // Immutable lookup snapshots are rebuilt only when emote sets change.
    let catalog = chat.emotes.clone();
    tokio::spawn(async move { emotes::load(&catalog, None).await; });

    // Theme watcher
    let tx_theme = tx.clone();
    tokio::spawn(async move {
        let mut last: Option<String> = None;
        let mut tick = interval(Duration::from_secs(2));
        loop {
            tick.tick().await;
            if let Some(vars) = load_theme_vars() {
                let key = vars.to_string();
                if last.as_ref() != Some(&key) {
                    last = Some(key);
                    let msg = json!({"type":"theme","vars":vars}).to_string();
                    tx_theme.send(msg);
                }
            }
        }
    });

    // Structured metadata goes directly to the panel; no ticker subprocess.
    tokio::spawn(now_playing::run(tx.clone(), now_playing));

    // Rotate one-line community prompts above chat using compact TTFX effects.
    // The 29x1 grid matches the strip's 25px text while keeping effects on one row.
    let tx_chat_header = tx.clone();
    let lock_chat_header = ttfx_locks.chat.clone();
    tokio::spawn(async move {
        let prompts = [
            "CHAT IS OPEN",
            "SQUAD UP",
            "GAMERS, CHECK IN",
            "WHERE MY GIRLS AT?",
            "WHERE MY BOYS AT?",
            "WHERE MY NON-BINARY FOLKS AT?",
        ];
        let effects = ["print", "middleout", "wipe", "slice"];
        let mut index = 0usize;
        let mut tick = interval(Duration::from_secs(45));
        loop {
            tick.tick().await;
            let text = prompts[index % prompts.len()].to_string();
            let effect = effects[index % effects.len()].to_string();
            index += 1;
            let tx = tx_chat_header.clone();
            let lock = lock_chat_header.clone();
            tokio::task::spawn_blocking(move || {
                let _g = lock.lock().unwrap();
                let (cols, rows, fps) = default_grid("chat");
                run_ttfx_once(&tx, "chat", &effect, &text, (cols, rows, fps), true, None);
            });
        }
    });

    // Alert queue processor: sequential takeovers
    let tx_alert = tx.clone();
    let alerts_q = alerts.clone();
    let showing = alert_showing.clone();
    let lock_alert = ttfx_locks.alert.clone();
    let twitch_support = state.oauth.support.clone();
    tokio::spawn(async move {
        loop {
            tokio::time::sleep(Duration::from_millis(300)).await;
            if *showing.lock().unwrap() { continue; }
            let next = alerts_q.lock().unwrap().pop_front();
            if let Some(a) = next {
                *showing.lock().unwrap() = true;
                if let Some(mut msg) = a.takeover {
                    if let Some(id) = &a.supporter {
                        if let Some(color) = twitch_support.color(id).await.filter(|color| !color.is_empty()) {
                            msg["name_color"] = json!(color);
                        }
                    }
                    if let Some(event) = msg["radar_gift"].as_str() {
                        let event = event.to_owned();
                        let support = twitch_support.clone();
                        let tx = tx_alert.clone();
                        tokio::spawn(async move {
                            // Chat and subscription notifications can arrive in either order.
                            tokio::time::sleep(Duration::from_millis(4500)).await;
                            if let Some(recipients) = support.gift_roster(&event).await {
                                tx.send(json!({"type":"radar-gift","id":event,"recipients":recipients}).to_string());
                            }
                        });
                    }
                    tx_alert.send(msg.to_string());
                    tokio::time::sleep(Duration::from_secs(8)).await;
                    *showing.lock().unwrap() = false;
                    continue;
                }
                let msg = json!({"type":"alert","title":a.title,"body":a.body}).to_string();
                tx_alert.send(msg);
                // animate alert text via ttfx
                let tx_t = tx_alert.clone();
                let lock_t = lock_alert.clone();
                let title = a.title.clone();
                let body = a.body.clone();
                let alert_effect = default_effect("alert");
                tokio::task::spawn_blocking(move || {
                    let _g = lock_t.lock().unwrap();
                    let text = if body.is_empty() { title } else { format!("{}\n\n{}", title, body) };
                    let (c, r, f) = default_grid("alert");
                    run_ttfx_once(&tx_t, "alert", &alert_effect, &text, (c, r, f), false, None);
                });
                tokio::time::sleep(Duration::from_secs(6)).await;
                tx_alert.send(r#"{"type":"alert-clear"}"#.to_string());
                *showing.lock().unwrap() = false;
            }
        }
    });

    // Audio capture (system monitor source) -> levels via SSE
    let tx_audio = tx.clone();
    std::thread::spawn(move || loop {
        use std::io::Read;
        use std::process::{Command, Stdio};
        let Some(target) = find_monitor_source() else {
            std::thread::sleep(Duration::from_secs(2));
            continue;
        };
        // parec (PulseAudio compat) because pw-cat gets pinned to the node's
        // active route (mic) on this system — parec taps the .monitor directly
        // Flush each capture fragment immediately instead of batching PCM in
        // libc's stdout buffer. stdbuf is supplied by coreutils on this host.
        let mut child = match Command::new("stdbuf")
            .args(["-o0", "parec"])
            .args(["--device", &target, "--format=s16le", "--rate=48000", "--channels=2",
                "--latency-msec=20", "--process-time-msec=10"])
            .stdout(Stdio::piped())
            .spawn() {
            Ok(c) => c,
            Err(_) => {
                std::thread::sleep(Duration::from_secs(2));
                continue;
            },
        };
        let mut stdout = child.stdout.take().unwrap();
        let mut buf = vec![0u8; 8192];
        let mut byte_tail = Vec::with_capacity(4);
        let mut samples = Vec::with_capacity(AUDIO_FFT_SIZE * 4);
        let mut smoothed = 0.0f64;
        // monitor music hovers ~0.05-0.25 rms on this setup; lift into visible range
        let gain: f64 = std::env::var("TTFX_AUDIO_GAIN").ok().and_then(|v| v.parse().ok()).unwrap_or(5.0);
        loop {
            match stdout.read(&mut buf) {
                Ok(0) => break,
                Ok(n) => {
                    // Keep partial stereo frames between reads so a short pipe read
                    // cannot swap the left/right channel alignment.
                    byte_tail.extend_from_slice(&buf[..n]);
                    let complete_bytes = byte_tail.len() / 4 * 4;
                    for frame in byte_tail[..complete_bytes].as_chunks::<4>().0 {
                        let left = i16::from_le_bytes([frame[0], frame[1]]) as f32 / 32768.0;
                        let right = i16::from_le_bytes([frame[2], frame[3]]) as f32 / 32768.0;
                        samples.extend_from_slice(&[left, right]);
                    }
                    byte_tail.drain(..complete_bytes);

                    while samples.len() >= AUDIO_FFT_SIZE * 2 {
                        if tx_audio.viewer_count() == 0 {
                            samples.drain(..AUDIO_HOP_SIZE * 2);
                            smoothed = 0.0;
                            continue;
                        }
                        let (rms, bands) = analyze_audio(&samples[..AUDIO_FFT_SIZE * 2]);
                        let level = (rms * gain).min(1.0);
                        smoothed = smoothed * 0.85 + level * 0.15;
                        if smoothed < 0.001 { smoothed = 0.0; } // no denormal ghosting
                        let msg = json!({"type":"audio","level": smoothed,"bands": bands.to_vec()}).to_string();
                        tx_audio.audio(msg);
                        samples.drain(..AUDIO_HOP_SIZE * 2);
                    }
                }
                Err(error) if error.kind() == std::io::ErrorKind::Interrupted => continue,
                Err(_) => break,
            }
        }
        let _ = child.kill();
        let _ = child.wait();
        tx_audio.audio(json!({"type":"audio","level":0.0,"bands":vec![0.0; AUDIO_BAND_COUNT]}).to_string());
        std::thread::sleep(Duration::from_secs(2));
    });

    // Ambient ttfx loop (background) — cycles effects in #bg (on by default; TTFX_AMBIENT=0 disables)
    {
        let ambient_enabled = std::env::var("TTFX_AMBIENT").as_deref() != Ok("0");
        if ambient_enabled {
            let tx_ambient = tx.clone();
            let lock_ambient = ttfx_locks.bg.clone();
            let effects = ambient_effects(
                std::env::var("TTFX_EFFECTS").ok().as_deref(),
                std::env::var("TTFX_EFFECT").ok().as_deref(),
            );
            let (cols, rows, fps) = default_grid("bg");
            let text = std::env::var("TTFX_TEXT").unwrap_or_else(|_| {
                // A sparse glyph pattern for the ambient terminal.
                (0..rows)
                    .map(|r| {
                        (0..cols)
                            .map(|c| if (r * 13 + c * 7) % 37 == 0 { '3' } else { '·' })
                            .collect::<String>()
                    })
                    .collect::<Vec<String>>()
                    .join("\n")
            });
            std::thread::spawn(move || {
                let mut idx = 0usize;
                loop {
                    tx_ambient.wait_for_viewer();
                    let effect = &effects[idx % effects.len()];
                    {
                        let _g = match lock_ambient.try_lock() {
                            Ok(g) => g,
                            Err(_) => {
                                std::thread::sleep(Duration::from_millis(500));
                                continue;
                            }
                        };
                        run_ttfx_once(&tx_ambient, "bg", effect, &text, (cols, rows, fps), false, None);
                    }
                    idx += 1;
                    std::thread::sleep(Duration::from_secs(2));
                }
            });
        }
    }

    tokio::spawn(twitch_alerts::listen(state.clone()));
    let mutations = Router::new()
        .route("/api/alert", axum::routing::post(post_alert))
        .route("/api/goals", axum::routing::post(goals::configure))
        .route("/api/ttfx", axum::routing::post(post_ttfx))
        .layer(axum::extract::DefaultBodyLimit::max(64 * 1024))
        .route_layer(axum::middleware::from_fn_with_state(state.clone(), control::authorize));
    let app = Router::new()
        .merge(mutations)
        .route("/auth/twitch", get(twitch_alerts::start))
        .route("/auth/twitch/callback", get(twitch_alerts::callback))
        .route("/auth/twitch/status", get(twitch_alerts::status))
        .route("/api/health", get(health))
        .route("/api/system", get(system::endpoint))
        .route("/events", get(media::events))
        .route("/frames", get(media::frames))
        .fallback(static_handler)
        .with_state(state);

    let address: std::net::SocketAddr = std::env::var("OVERLAY_LISTEN_ADDR")
        .unwrap_or_else(|_| "127.0.0.1:8787".into())
        .parse().expect("OVERLAY_LISTEN_ADDR must be a loopback IP address and port");
    assert!(address.ip().is_loopback(), "OVERLAY_LISTEN_ADDR must stay on loopback");
    // OAuth's registered CALLBACK remains explicit and independent of this socket.
    let listener = tokio::net::TcpListener::bind(address).await.unwrap();
    println!("overlay server on http://{}/", listener.local_addr().unwrap());
    axum::serve(listener, app).await.unwrap();
}

async fn health(State(state): State<Arc<AppState>>) -> Json<Value> {
    Json(json!({"ok": true, "clients": state.tx.receiver_count(), "visible_clients": state.tx.viewer_count(),
        "chat_transport":state.chat.transport(),"emote_codes":state.chat.emotes.count()}))
}

#[derive(Deserialize)]
struct AlertReq {
    kind: Option<String>,
    channel: Option<String>,
    viewers: Option<u32>,
    amount: Option<u32>,
    reward: Option<String>,
    title: Option<String>,
    body: Option<String>,
}

async fn post_alert(State(state): State<Arc<AppState>>, Json(req): Json<AlertReq>) -> Result<Json<Value>, StatusCode> {
    if req.title.as_ref().is_some_and(|s| s.chars().count() > 128)
        || req.body.as_ref().is_some_and(|s| s.chars().count() > 4096) {
        return Err(StatusCode::BAD_REQUEST);
    }
    let takeover = match req.kind.as_deref() {
        Some("raid") => {
            let channel = req.channel.filter(|s| !s.trim().is_empty() && s.chars().count() <= 64)
                .ok_or(StatusCode::BAD_REQUEST)?;
            Some(json!({"type":"raid","channel":channel,"viewers":req.viewers.ok_or(StatusCode::BAD_REQUEST)?}))
        }
        Some(kind @ ("follow" | "sub" | "resub" | "gift" | "bits" | "redemption")) => {
            let channel = req.channel.filter(|s| !s.trim().is_empty() && s.chars().count() <= 64)
                .ok_or(StatusCode::BAD_REQUEST)?;
            if matches!(kind, "resub" | "gift" | "bits") && req.amount.unwrap_or(0) == 0 {
                return Err(StatusCode::BAD_REQUEST);
            }
            if kind == "redemption" && !req.reward.as_deref().is_some_and(|s| !s.trim().is_empty() && s.chars().count() <= 128) {
                return Err(StatusCode::BAD_REQUEST);
            }
            Some(json!({"type":"takeover","kind":kind,"channel":channel,"amount":req.amount,"reward":req.reward}))
        }
        None => None,
        Some(_) => return Err(StatusCode::BAD_REQUEST),
    };
    let a = Alert {
        takeover,
        supporter: None,
        title: req.title.unwrap_or_else(|| "ALERT".to_string()),
        body: req.body.unwrap_or_default(),
    };
    let mut alerts = state.alerts.lock().unwrap();
    if alerts.len() >= 64 {return Err(StatusCode::TOO_MANY_REQUESTS)}
    alerts.push_back(a);
    Ok(Json(json!({"ok": true})))
}

#[derive(Deserialize)]
struct TtfxReq {
    target: Option<String>,
    effect: Option<String>,
    text: Option<String>,
    cols: Option<u32>,
    rows: Option<u32>,
    fps: Option<u32>,
}

fn default_grid(target: &str) -> (u32, u32, u32) {
    match target {
        "chat" => (
            std::env::var("TTFX_CHAT_COLS").ok().and_then(|s| s.parse().ok()).unwrap_or(29),
            std::env::var("TTFX_CHAT_ROWS").ok().and_then(|s| s.parse().ok()).unwrap_or(1),
            std::env::var("TTFX_CHAT_FPS").ok().and_then(|s| s.parse().ok()).unwrap_or(30),
        ),
        "strip" => (
            std::env::var("TTFX_STRIP_COLS").ok().and_then(|s| s.parse().ok()).unwrap_or(126),
            std::env::var("TTFX_STRIP_ROWS").ok().and_then(|s| s.parse().ok()).unwrap_or(6),
            std::env::var("TTFX_STRIP_FPS").ok().and_then(|s| s.parse().ok()).unwrap_or(30),
        ),
        "alert" => (
            std::env::var("TTFX_ALERT_COLS").ok().and_then(|s| s.parse().ok()).unwrap_or(26),
            std::env::var("TTFX_ALERT_ROWS").ok().and_then(|s| s.parse().ok()).unwrap_or(20),
            std::env::var("TTFX_ALERT_FPS").ok().and_then(|s| s.parse().ok()).unwrap_or(30),
        ),
        _ => (
            // bg runs full-res 95x24: the WebGL renderer draws the whole grid
            // in one GPU pass, and the finer cells halve the rain's per-step
            // hop (40px vs 88px) — big chunky hops at 87px cells read as
            // whole-grid "flicker". (Measure note: full-res was the software-
            // raster worst case ~40ms/frame in the DOM renderer era; headless
            // software-GL may still be heavy — real OBS/browser GPU is the
            // environment this targets.)
            std::env::var("TTFX_COLS").ok().and_then(|s| s.parse().ok()).unwrap_or(95),
            std::env::var("TTFX_ROWS").ok().and_then(|s| s.parse().ok()).unwrap_or(24),
            std::env::var("TTFX_FPS").ok().and_then(|s| s.parse().ok()).unwrap_or(30),
        ),
    }
}

fn ambient_effects(list: Option<&str>, single: Option<&str>) -> Vec<String> {
    const DEFAULTS: &str = "matrix,rain,thunderstorm,smoke,colorshift,bubbles,synthgrid,beams,vhstape,binarypath,blackhole,bouncyballs,burn,crumble,decrypt,errorcorrect,expand,fireworks,highlight,laseretch,middleout,orbittingvolley,overflow,pour,print,randomsequence,rings,scattered,slice,slide,spotlights,spray,swarm,sweep,unstable,wipe";
    let split = |input: &str| {
        input.split(',').map(str::trim).filter(|s| !s.is_empty())
            .map(str::to_owned).collect::<Vec<_>>()
    };
    let effects = split(list.unwrap_or_default());
    if !effects.is_empty() {
        effects
    } else if let Some(effect) = single.map(str::trim).filter(|s| !s.is_empty()) {
        vec![effect.to_owned()]
    } else {
        split(DEFAULTS)
    }
}

#[test]
fn ambient_effects_ignore_empty_overrides_in_precedence_order() {
    let defaults = ambient_effects(None, None);
    assert_eq!(defaults.len(), 36);
    assert_eq!(ambient_effects(Some(" , , "), Some(" ")), defaults);
    assert_eq!(ambient_effects(Some(""), Some(" wipe ")), ["wipe"]);
    assert_eq!(ambient_effects(Some(" rain, , wipe, "), Some("print")), ["rain", "wipe"]);
}

fn default_effect(target: &str) -> String {
    let (env_name, fallback) = match target {
        "chat" => ("TTFX_CHAT_EFFECT", "print"),
        "strip" => ("TTFX_STRIP_EFFECT", "print"),
        "alert" => ("TTFX_ALERT_EFFECT", "expand"),
        _ => ("TTFX_EFFECT", "rain"),
    };
    std::env::var(env_name)
        .ok()
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| fallback.to_string())
}

async fn post_ttfx(State(state): State<Arc<AppState>>, Json(req): Json<TtfxReq>) -> Result<Json<Value>, StatusCode> {
    let target = req.target.unwrap_or_else(|| "bg".to_string());
    let target_id = delivery::target_index(&target).ok_or(StatusCode::BAD_REQUEST)?;
    let (def_cols, def_rows, def_fps) = default_grid(&target);
    let effect = req.effect.unwrap_or_else(|| default_effect(&target));
    let text = req.text.unwrap_or_else(|| std::env::var("TTFX_TEXT").unwrap_or_else(|_| "STREAM OVERLAY".to_string()));
    let cols = req.cols.unwrap_or(def_cols);
    let rows = req.rows.unwrap_or(def_rows);
    let fps = req.fps.unwrap_or(def_fps);
    if cols == 0 || cols > 240 || rows == 0 || rows > 80 || cols.saturating_mul(rows) > 20_000
        || fps == 0 || fps > 60 || text.chars().count() > 16_384
        || effect.is_empty() || effect.len() > 64 || !effect.as_bytes()[0].is_ascii_alphabetic()
        || !effect.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_') {
        return Err(StatusCode::BAD_REQUEST);
    }
    let permit = state.effect_slots[target_id].clone().try_acquire_owned()
        .map_err(|_| StatusCode::TOO_MANY_REQUESTS)?;
    let tx = state.tx.clone();
    let lock = state.locks.for_target(&target);
    let t = target.clone();
    tokio::task::spawn_blocking(move || {
        let _permit = permit;
        let _g = lock.lock().unwrap();
        run_ttfx_once(&tx, &t, &effect, &text, (cols, rows, fps), false, Some(Duration::from_secs(60)));
    });
    Ok(Json(json!({"ok": true, "target": target})))
}

async fn static_handler(uri: Uri) -> Response {
    let path = uri.path().trim_start_matches('/');
    let requested = if path.is_empty() { "index.html" } else { path };
    if let Some(file) = Assets::get(requested) {
        let mime = mime_guess::from_path(requested).first_or_octet_stream();
        return Response::builder()
            .status(StatusCode::OK)
            .header(header::CONTENT_TYPE, mime.as_ref())
            .header(header::CACHE_CONTROL, "no-store")
            .body(axum::body::Body::from(file.data))
            .unwrap();
    }
    if let Some(file) = Assets::get("index.html") {
        return Response::builder()
            .status(StatusCode::OK)
            .header(header::CONTENT_TYPE, "text/html; charset=utf-8")
            .header(header::CACHE_CONTROL, "no-store")
            .body(axum::body::Body::from(file.data))
            .unwrap();
    }
    StatusCode::NOT_FOUND.into_response()
}

fn theme_path_from(home: Option<std::ffi::OsString>, state: Option<std::ffi::OsString>) -> Option<PathBuf> {
    let base = state.filter(|value| !value.is_empty()).map(PathBuf::from)
        .or_else(|| home.filter(|value| !value.is_empty()).map(|home| PathBuf::from(home).join(".local/state")))?;
    Some(base.join("omarchy/current/theme/colors.toml"))
}
fn theme_path() -> Option<PathBuf> {
    std::env::var_os("OVERLAY_THEME_FILE")
        .filter(|path| !path.is_empty())
        .map(PathBuf::from)
        .or_else(|| theme_path_from(std::env::var_os("HOME"), std::env::var_os("XDG_STATE_HOME")))
}

fn load_theme_vars() -> Option<Value> {
    let raw = std::fs::read_to_string(theme_path()?).ok()?;
    theme::parse(&raw)
}

struct IrcLine<'a> {
    tags: &'a str,
    prefix: &'a str,
    command: &'a str,
    params: &'a str,
}

fn parse_irc(line: &str) -> Option<IrcLine<'_>> {
    let line = line.trim_end_matches(['\r', '\n']);
    let (tags, line) = match line.strip_prefix('@') {
        Some(tagged) => tagged.split_once(' ')?,
        None => ("", line),
    };
    let (prefix, rest) = match line.strip_prefix(':') {
        Some(prefixed) => prefixed.split_once(' ')?,
        None => ("", line),
    };
    let (command, params) = rest.split_once(' ').unwrap_or((rest, ""));
    Some(IrcLine { tags, prefix, command, params })
}

impl IrcLine<'_> {
    fn chat_body(&self) -> Option<&str> {
        if self.command != "PRIVMSG" { return None; }
        let (_, text) = self.params.split_once(" :")?;
        Some(text).filter(|s| !s.is_empty())
    }
}

#[test]
fn twitch_chat_preserves_message_boundaries() {
    let line = parse_irc("@color=#abc :viewer!v@host PRIVMSG #channel :PING : hello 🌵  \r\n").unwrap();
    assert_eq!(line.chat_body(), Some("PING : hello 🌵  "));
    assert_eq!(line.tags, "color=#abc");
    assert_eq!(parse_irc(":viewer!v@host PRIVMSG #channel :hi").unwrap().chat_body(), Some("hi"));
    assert!(parse_irc(":server NOTICE #channel :PRIVMSG").unwrap().chat_body().is_none());
    let ping = parse_irc("PING :server\r\n").unwrap();
    assert_eq!((ping.command, ping.params), ("PING", ":server"));
}

fn twitch_irc_loop(tx: EventHub, chat: Arc<chat::Chat>) {
    use std::io::{BufRead, BufReader, Write};
    use std::net::TcpStream;
    loop {
        let channel = chat.wait_for_irc();
        let stream = match TcpStream::connect("irc.chat.twitch.tv:6667") {
            Ok(s) => s,
            Err(e) => { eprintln!("irc connect error: {}", e); std::thread::sleep(Duration::from_secs(5)); continue; }
        };
        // A TCP socket can stay established after IRC stops delivering data.
        // Bound the handshake separately from the longer wait for Twitch PINGs.
        if stream.set_read_timeout(Some(Duration::from_secs(30))).is_err() {
            std::thread::sleep(Duration::from_secs(5));
            continue;
        }
        if !chat.register_irc(&channel, &stream) {
            std::thread::sleep(Duration::from_secs(5)); continue;
        }
        let Ok(copy) = stream.try_clone() else { chat.forget_irc(); continue; };
        let mut reader = BufReader::new(copy);
        let mut writer = std::io::BufWriter::new(stream);
        let nick = format!("justinfan{}", rand_u32());
        if write!(writer, "CAP REQ :twitch.tv/tags twitch.tv/commands\r\nPASS oauth:placeholder\r\nNICK {}\r\n", nick)
            .and_then(|_| writer.flush())
            .is_err()
        {
            chat.forget_irc();
            eprintln!("irc: failed to send login commands");
            std::thread::sleep(Duration::from_secs(5));
            continue;
        }
        eprintln!("irc: login sent as {}; waiting for Twitch response", nick);

        let mut line = String::new();
        loop {
            line.clear();
            match reader.read_line(&mut line) {
                Ok(0) => break,
                Ok(_) => {}
                Err(_) => break,
            }
            if !chat.irc_connected() { break; }
            let Some(parsed) = parse_irc(&line) else { continue; };
            if parsed.command == "PING" {
                if write!(writer, "PONG {}\r\n", parsed.params).and_then(|_| writer.flush()).is_err() { break; }
                continue;
            }
            if parsed.command == "001" {
                eprintln!("irc: authenticated as {}; joining #{}", nick, channel);
                if write!(writer, "JOIN #{}\r\n", channel).and_then(|_| writer.flush()).is_err() {
                    eprintln!("irc: failed to send JOIN #{}", channel);
                    break;
                }
                continue;
            }
            if parsed.command == "NOTICE" {
                eprintln!("irc: Twitch {} {}", parsed.command, parsed.params);
                continue;
            }
            if parsed.command == "RECONNECT" || parsed.command == "ERROR" {
                break;
            }
            if parsed.command == "366" {
                if reader.get_ref().set_read_timeout(Some(Duration::from_secs(600))).is_err() {
                    break;
                }
                eprintln!("irc: channel join confirmed for #{}", channel);
                continue;
            }
            let Some(msg) = parsed.chat_body() else { continue; };
            let tags = parsed.tags;
            // parse color and emotes from tags
            let mut color = String::from("#ffffff");
            let mut emote_tag = String::new();
            let mut message_id = String::new();
            let mut user_id = String::new();
            let mut badges = String::new();
            for tag in tags.split(';') {
                let mut kv = tag.splitn(2, '=');
                let k = kv.next().unwrap_or("");
                let v = kv.next().unwrap_or("");
                if k == "color" && !v.is_empty() { color = v.to_string(); }
                if k == "emotes" { emote_tag = v.to_string(); }
                if k == "id" { message_id = v.to_string(); }
                if k == "user-id" { user_id = v.to_string(); }
                if k == "badges" { badges = v.to_string(); }
            }
            let user = parsed.prefix.split('!').next().unwrap_or("");
            let segments = chat.irc_segments(msg, &emote_tag);
            if chat.irc_connected() {
                chat.publish(&tx, json!({"type":"chat","id":message_id,"user_id":user_id,"user":user,"color":color,"badges":badges,"segments":segments}));
            }
        }
        if !chat.irc_connected() { continue; }
        chat.forget_irc();
        eprintln!("irc: disconnected, retrying in 5s");
        std::thread::sleep(Duration::from_secs(5));
    }
}

fn choose_monitor(sources: &str, default_sink: &str) -> Option<String> {
    let names: Vec<_> = sources.lines().filter_map(|line| line.split_whitespace().nth(1))
        .filter(|name| name.ends_with(".monitor")).collect();
    let preferred = format!("{}.monitor", default_sink.trim());
    names.iter().find(|name| **name == preferred).or_else(|| names.first()).map(|name| (*name).to_string())
}
fn find_monitor_source() -> Option<String> {
    let sink = std::process::Command::new("pactl").arg("get-default-sink").output().ok()
        .filter(|out| out.status.success()).map(|out| String::from_utf8_lossy(&out.stdout).into_owned()).unwrap_or_default();
    let out = std::process::Command::new("pactl").args(["list", "short", "sources"]).output().ok()?;
    if !out.status.success() { return None; }
    choose_monitor(&String::from_utf8_lossy(&out.stdout), &sink)
}

fn cfg_json(target: &str) -> Value {
    let (cols, rows, fps) = default_grid(target);
    json!({"cols": cols, "rows": rows, "fps": fps})
}

fn rand_u32() -> u32 {
    use std::time::{SystemTime, UNIX_EPOCH};
    (SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_millis() as u32) % 90000 + 10000
}

fn run_ttfx_once(tx: &EventHub, target: &str, effect: &str, text: &str, grid: (u32, u32, u32), no_eol: bool, deadline: Option<Duration>) {
    use std::io::{Read, Write};
    use std::process::{Command, Stdio};
    let (cols, rows, fps) = grid;
    // Reset BEFORE the run so the previous settled frame stays visible until the
    // new animation begins (avoids blank gaps on bg/strip and blanked alert boxes).
    if tx.viewer_count() == 0 { return; }
    let target_id = delivery::target_index(target).unwrap_or(0);
    let run = tx.start_run(target_id, (cols, rows, fps));
    let mut args = vec![
        "--canvas-width".to_string(), cols.to_string(),
        "--canvas-height".to_string(), rows.to_string(),
        "--frame-rate".to_string(), fps.to_string(),
        "--ignore-terminal-dimensions".to_string(),
    ];
    // The background fills the terminal. A trailing newline scrolls away
    // row one and replaces every settled 3 with a dot from the next row.
    if no_eol || target == "bg" {
        args.push("--no-eol".to_string());
    }
    args.push(effect.to_string());
    let mut child = match Command::new("ttfx")
        .args(args)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
    {
        Ok(c) => c,
        Err(e) => { eprintln!("ttfx spawn error: {}", e); return; }
    };
    let stdin = child.stdin.take();
    let mut stdout = match child.stdout.take() {
        Some(s) => s,
        None => { let _ = child.wait(); return; }
    };
    let child = Arc::new(Mutex::new(child));
    let _limit = deadline.map(|duration| control::ProcessLimit::new(child.clone(), duration));
    if let Some(mut stdin) = stdin {
        let _ = stdin.write_all(text.as_bytes());
        let _ = stdin.write_all(b"\n");
        // drop closes stdin; API deadlines also cover a stalled input reader.
    }
    let mut buf = vec![0u8; 4096];
    // Incremental UTF-8 decoder: a 4096-byte chunk boundary can cut inside a
    // multi-byte codepoint (every '·' is 2B; kana/waves blocks are 3B — the
    // stream is multibyte-dense in every effect). Decoding each chunk with
    // from_utf8_lossy produced U+FFFD tofu boxes that visually flicker for
    // the 1-2 flushes until the rest of the codepoint arrived. Carry the
    // trailing partial codepoint into the next read instead.
    let mut carry: Vec<u8> = Vec::new();
    // stdout reads are transport chunks, not TTFX frame boundaries. ESC 8
    // restores the cursor saved at the start of each full-canvas frame; split
    // there so the browser can pace whole frames instead of replaying bursts.
    let mut frame_buffer = String::new();
    let mut frame_started = false;
    let mut search_from = 0;
    let mut startup = None;
    let mut send_frame = |data: &str| {
        if !data.is_empty() {
            let data: Arc<[u8]> = Arc::from(data.as_bytes());
            let first = startup.get_or_insert_with(|| data.clone()).clone();
            tx.frame(Frame { target: target_id, run, grid: (cols, rows, fps), startup: first, data });
        }
    };
    let mut tofu_count: usize = 0;
    let mut abandoned = false;
    loop {
        // Release the terminal lock too, so hidden effects cannot hold API jobs forever.
        if deadline.is_none() && tx.viewer_count() == 0 {
            let _ = child.lock().unwrap().kill();
            abandoned = true;
            break;
        }
        match stdout.read(&mut buf) {
            Ok(0) => break,
            Ok(n) => {
                carry.extend_from_slice(&buf[..n]);
                // decode the longest valid prefix; on a REAL invalid sequence
                // lossy-decode just the bad run to tofu and keep going, on a
                // merely incomplete tail carry it to the next read
                let mut s = String::new();
                let mut tofu_here = 0usize;
                loop {
                    match std::str::from_utf8(&carry) {
                        Ok(v) => { s.push_str(v); carry.clear(); break; }
                        Err(e) => {
                            let v = e.valid_up_to();
                            s.push_str(std::str::from_utf8(&carry[..v]).unwrap_or(""));
                            match e.error_len() {
                                None => { carry.drain(..v); break; }   // incomplete tail: carry
                                Some(bad) => {
                                    // invalid run -> tofu (counted)
                                    let ff = String::from_utf8_lossy(&carry[v..v + bad]);
                                    tofu_here += ff.matches('\u{fffd}').count();
                                    s.push_str(&ff);
                                    carry.drain(..v + bad);
                                    if carry.is_empty() { break; }
                                }
                            }
                        }
                    }
                }
                tofu_count += tofu_here;
                if tofu_here > 0 {
                    eprintln!("[ttfx:{}:{}] corrupted codepoints: +{} (total {})", target, effect, tofu_here, tofu_count);
                }
                if !s.is_empty() {
                    // ttfx emits bare \n after each canvas row (no \r). xterm.js's
                    // lineFeed differs from real terminals at the wrap boundary:
                    // on LF at the last column it decrements the cursor instead of
                    // leaving it pending, so the next row's first character wraps
                    // onto the previous row's last column. Rewriting \n as \r\n
                    // restores the intended CR semantics.
                    if s.contains('\n') {
                        s = s.replace('\n', "\r\n");
                    }
                    frame_buffer.push_str(&s);
                    loop {
                        // The first ESC 8 marks frame one. Keep its startup
                        // prelude with that frame, then emit each frame when
                        // the next restore-cursor marker closes it.
                        let Some(relative) = frame_buffer
                            .get(search_from..)
                            .and_then(|tail| tail.find("\x1b8"))
                        else {
                            // A restore marker may straddle two pipe reads.
                            search_from = frame_buffer.len() - usize::from(frame_buffer.ends_with('\x1b'));
                            break;
                        };
                        let boundary = search_from + relative;
                        if frame_started {
                            let frame = frame_buffer[..boundary].to_string();
                            send_frame(&frame);
                            frame_buffer.drain(..boundary);
                            search_from = 2;
                        } else {
                            frame_started = true;
                            search_from = boundary + 2;
                        }
                    }
                }
            }
            Err(_) => break,
        }
    }
    if tofu_count > 0 {
        eprintln!("[ttfx:{}:{}] total corrupted codepoints: {}", target, effect, tofu_count);
    }
    // The final frame has no following ESC 8 to close it.
    if !abandoned {send_frame(&frame_buffer);}
    if deadline.is_some() {
        while let Ok(None) = child.lock().unwrap().try_wait() {
            std::thread::sleep(Duration::from_millis(10));
        }
    } else {let _ = child.lock().unwrap().wait();}
}

#[cfg(test)]
mod audio_tests {
    use super::*;

    fn tone(hz: f64, amplitude: f64) -> Vec<f32> {
        (0..AUDIO_FFT_SIZE).flat_map(|i| {
            let sample = (amplitude * (std::f64::consts::TAU * hz * i as f64 / 48_000.0).sin()) as f32;
            [sample, -sample]
        }).collect()
    }

    #[test]
    fn silence_stays_silent() {
        let (rms, bands) = analyze_audio(&vec![0.0; AUDIO_FFT_SIZE * 2]);
        assert_eq!(rms, 0.0);
        assert!(bands.iter().all(|v| *v == 0.0));
    }

    #[test]
    fn bass_and_treble_tones_remain_visible_without_stereo_cancellation() {
        for (hz, expected_band) in [(43.0, 0), (15_500.0, 47)] {
            let (rms, bands) = analyze_audio(&tone(hz, 0.03));
            assert!(rms > 0.015);
            assert!(bands[expected_band] > 0.6, "{hz} Hz: {}", bands[expected_band]);
            assert!(bands.iter().all(|v| v.is_finite() && (0.0..=1.0).contains(v)));
        }
    }

    #[test]
    fn equal_amplitude_tones_have_comparable_levels_across_spectrum() {
        let levels: Vec<f64> = [43.0, 1000.0, 15_500.0].iter().map(|hz| {
            analyze_audio(&tone(*hz, 0.03)).1.into_iter().fold(0.0, f64::max)
        }).collect();
        let spread = levels.iter().copied().fold(0.0, f64::max)
            - levels.iter().copied().fold(1.0, f64::min);
        assert!(spread < 0.05, "levels: {levels:?}");
        let quiet = analyze_audio(&tone(1000.0, 0.003)).1.into_iter().fold(0.0, f64::max);
        assert!(quiet < levels[1] - 0.2);
    }
}

#[cfg(test)]
mod runtime_defaults_tests {
    use super::*;
    #[test]
    fn monitor_selection_prefers_default_sink_and_never_falls_back_to_a_microphone() {
        let sources="1 microphone input\n2 hdmi.monitor output\n3 analog.monitor output";
        assert_eq!(choose_monitor(sources,"analog"),Some("analog.monitor".into()));
        assert_eq!(choose_monitor(sources,"missing"),Some("hdmi.monitor".into()));
        assert_eq!(choose_monitor("1 microphone input", "microphone"),None);
    }
    #[test]
    fn theme_paths_follow_xdg_or_current_home_and_have_no_machine_home_fallback() {
        assert_eq!(theme_path_from(Some("/home/example".into()),None),Some(PathBuf::from("/home/example/.local/state/omarchy/current/theme/colors.toml")));
        assert_eq!(theme_path_from(Some("/home/example".into()),Some("/tmp/state".into())),Some(PathBuf::from("/tmp/state/omarchy/current/theme/colors.toml")));
        assert_eq!(theme_path_from(None,None),None);
    }
}
