use std::{
    collections::VecDeque,
    sync::{
        atomic::{AtomicU64, AtomicUsize, Ordering},
        Arc, Condvar, Mutex,
    },
};
use tokio::sync::{broadcast, watch};

pub const TARGETS: [&str; 4] = ["bg", "strip", "chat", "alert"];
pub fn target_index(target: &str) -> Option<usize> {
    TARGETS.iter().position(|name| *name == target)
}

#[derive(Clone)]
pub struct Control {
    pub id: u64,
    pub data: Arc<str>,
}

pub struct Frame {
    pub target: usize,
    pub run: u64,
    pub grid: (u32, u32, u32),
    pub startup: Arc<[u8]>,
    pub data: Arc<[u8]>,
}
impl Frame {
    pub fn packet(&self, first: bool) -> Vec<u8> {
        let mut packet = vec![self.target as u8, u8::from(first)];
        if first && !Arc::ptr_eq(&self.startup, &self.data) {
            packet.extend_from_slice(&self.startup);
        }
        packet.extend_from_slice(&self.data);
        if !self.data.is_empty() {
            packet.extend_from_slice(b"\x1b[?25l");
        }
        packet
    }
}

struct Inner {
    control: broadcast::Sender<Control>,
    history: Mutex<VecDeque<Control>>,
    sequence: AtomicU64,
    run: AtomicU64,
    audio: watch::Sender<Option<Arc<str>>>,
    frames: [watch::Sender<Option<Arc<Frame>>>; 4],
    viewers: AtomicUsize,
    gate: Mutex<()>,
    visible: Condvar,
}
#[derive(Clone)]
pub struct EventHub(Arc<Inner>);
impl EventHub {
    pub fn new() -> Self {
        Self(Arc::new(Inner {
            control: broadcast::channel(256).0,
            history: Mutex::new(VecDeque::new()),
            sequence: AtomicU64::new(0),
            run: AtomicU64::new(0),
            audio: watch::channel(None).0,
            frames: std::array::from_fn(|_| watch::channel(None).0),
            viewers: AtomicUsize::new(0),
            gate: Mutex::new(()),
            visible: Condvar::new(),
        }))
    }
    pub fn send(&self, data: String) {
        let mut history = self.0.history.lock().unwrap();
        let event = Control {
            id: self.0.sequence.fetch_add(1, Ordering::Relaxed) + 1,
            data: data.into(),
        };
        if history.len() == 1024 {
            history.pop_front();
        }
        history.push_back(event.clone());
        let _ = self.0.control.send(event);
    }
    pub fn subscribe(&self, after: Option<u64>) -> (broadcast::Receiver<Control>, Vec<Control>) {
        let history = self.0.history.lock().unwrap();
        let receiver = self.0.control.subscribe();
        let replay = after
            .map(|id| history.iter().filter(|e| e.id > id).cloned().collect())
            .unwrap_or_default();
        (receiver, replay)
    }
    pub fn receiver_count(&self) -> usize {
        self.0.control.receiver_count()
    }
    pub fn viewer_count(&self) -> usize {
        self.0.viewers.load(Ordering::Acquire)
    }
    pub fn viewer(&self) -> Viewer {
        let _guard = self.0.gate.lock().unwrap();
        self.0.viewers.fetch_add(1, Ordering::Release);
        self.0.visible.notify_all();
        Viewer(self.clone())
    }
    pub fn wait_for_viewer(&self) {
        let mut guard = self.0.gate.lock().unwrap();
        while self.viewer_count() == 0 {
            guard = self.0.visible.wait(guard).unwrap();
        }
    }
    pub fn audio(&self, data: String) {
        self.0.audio.send_replace(Some(data.into()));
    }
    pub fn audio_receiver(&self) -> watch::Receiver<Option<Arc<str>>> {
        self.0.audio.subscribe()
    }
    pub fn frame_receiver(&self, target: usize) -> watch::Receiver<Option<Arc<Frame>>> {
        self.0.frames[target].subscribe()
    }
    pub fn start_run(&self, target: usize, grid: (u32, u32, u32)) -> u64 {
        let run = self.0.run.fetch_add(1, Ordering::Relaxed) + 1;
        self.frame(Frame {
            target,
            run,
            grid,
            startup: Arc::from([]),
            data: Arc::from([]),
        });
        run
    }
    pub fn frame(&self, frame: Frame) {
        self.0.frames[frame.target].send_replace(Some(Arc::new(frame)));
    }
}
pub struct Viewer(EventHub);
impl Drop for Viewer {
    fn drop(&mut self) {
        self.0 .0.viewers.fetch_sub(1, Ordering::Release);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn media_flood_does_not_displace_alerts_and_controls_can_replay() {
        let hub = EventHub::new();
        assert_eq!(hub.receiver_count(), 0);
        let (mut controls, _) = hub.subscribe(None);
        hub.send("first alert".into());
        for i in 0..10000 {
            hub.audio(i.to_string());
        }
        hub.send("second alert".into());
        assert_eq!(&*controls.try_recv().unwrap().data, "first alert");
        assert_eq!(&*controls.try_recv().unwrap().data, "second alert");
        let (_, replay) = hub.subscribe(Some(1));
        assert_eq!(replay.len(), 1);
        assert_eq!(&*replay[0].data, "second alert");
    }
    #[test]
    fn late_frame_subscriber_receives_startup_once_and_viewers_drop_cleanly() {
        let hub = EventHub::new();
        let viewer = hub.viewer();
        assert_eq!(hub.viewer_count(), 1);
        drop(viewer);
        assert_eq!(hub.viewer_count(), 0);
        let frame = Frame {
            target: 0,
            run: 1,
            grid: (95, 24, 30),
            startup: Arc::from(&b"save-cursor"[..]),
            data: Arc::from(&b"full-frame"[..]),
        };
        assert_eq!(&frame.packet(true)[2..], b"save-cursorfull-frame\x1b[?25l");
        assert_eq!(&frame.packet(false)[2..], b"full-frame\x1b[?25l");
    }
}
