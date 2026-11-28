//! Aggregate-only network telemetry. Interface identifiers never leave here.
use serde::Serialize;
use std::{fs, path::Path, sync::{Arc, Mutex}, time::{Duration, Instant}};

#[derive(Clone, Serialize)]
pub struct Reading {
    pub status: &'static str,
    pub download_bps: Option<f64>,
    pub upload_bps: Option<f64>,
    pub probe: ProbeReading,
}
#[derive(Clone, Serialize)]
pub struct ProbeReading { pub status: &'static str, pub rtt_ms: Option<f64>, pub sequence: u64 }
#[derive(Default)]
pub struct Sampler { previous: Option<(String, Instant, u64, u64)> }
impl Sampler {
    pub fn sample(&mut self, root: &Path, now: Instant) -> Reading {
        let mut out = Reading { status: "unavailable", download_bps: None, upload_bps: None,
            probe: ProbeReading { status: "unavailable", rtt_ms: None, sequence: 0 } };
        let route = fs::read_to_string(root.join("proc/net/route")).unwrap_or_default();
        let ipv6 = fs::read_to_string(root.join("proc/net/ipv6_route")).unwrap_or_default();
        let traffic = fs::read_to_string(root.join("proc/net/dev")).unwrap_or_default();
        let Some(interface) = default_interface(&route, &ipv6) else { self.previous = None; return out; };
        let Some((received, sent)) = counters(&traffic, &interface) else { self.previous = None; return out; };
        out.status = "ok";
        if let Some((before_interface, at, before_rx, before_tx)) = &self.previous {
            let seconds = now.duration_since(*at).as_secs_f64();
            if *before_interface == interface && (0.5..=3.0).contains(&seconds) {
                out.download_bps = received.checked_sub(*before_rx).map(|n| n as f64 / seconds);
                out.upload_bps = sent.checked_sub(*before_tx).map(|n| n as f64 / seconds);
            }
        }
        self.previous = Some((interface, now, received, sent)); out
    }
}
fn default_interface(ipv4: &str, ipv6: &str) -> Option<String> {
    let v4 = ipv4.lines().skip(1).filter_map(|line| {
        let f: Vec<_> = line.split_whitespace().collect();
        if f.len() < 8 || f[0] == "lo" || f[1] != "00000000" || u32::from_str_radix(f[3], 16).ok()? & 1 == 0 { return None; }
        Some((f[6].parse::<u64>().ok()?, f[0].to_string()))
    }).min_by_key(|(metric, _)| *metric).map(|(_, name)| name);
    v4.or_else(|| ipv6.lines().filter_map(|line| {
        let f: Vec<_> = line.split_whitespace().collect();
        if f.len() < 10 || f[0] != "00000000000000000000000000000000" || f[1] != "00" || f[9] == "lo" || u32::from_str_radix(f[8], 16).ok()? & 1 == 0 { return None; }
        Some((u64::from_str_radix(f[5], 16).ok()?, f[9].to_string()))
    }).min_by_key(|(metric, _)| *metric).map(|(_, name)| name))
}
fn counters(raw: &str, interface: &str) -> Option<(u64, u64)> {
    raw.lines().find_map(|line| {
        let (name, values) = line.split_once(':')?;
        if name.trim() != interface { return None; }
        let f: Vec<_> = values.split_whitespace().collect();
        Some((f.first()?.parse().ok()?, f.get(8)?.parse().ok()?))
    })
}

struct ProbeState { started: Option<Instant>, finished: Option<Instant>, running: bool, result: ProbeReading }
pub struct Probe(Mutex<ProbeState>);
impl Default for Probe {
    fn default() -> Self { Self(Mutex::new(ProbeState { started: None, finished: None, running: false,
        result: ProbeReading { status: "checking", rtt_ms: None, sequence: 0 } })) }
}
impl Probe {
    pub fn sample(self: &Arc<Self>) -> ProbeReading {
        let now = Instant::now(); let mut state = self.0.lock().unwrap();
        if !state.running && state.started.is_none_or(|at| now.duration_since(at) >= Duration::from_secs(15)) {
            state.running = true; state.started = Some(now);
            let probe = self.clone();
            tokio::spawn(async move {
                // Fixed public target, no DNS, credentials, user payload, or
                // caller-supplied destination. This is TCP RTT, not ICMP ping.
                let start = Instant::now();
                let target = std::net::SocketAddr::from(([1,1,1,1],443));
                let reachable = tokio::time::timeout(Duration::from_millis(1200), tokio::net::TcpStream::connect(target)).await.is_ok_and(|r| r.is_ok());
                let rtt_ms = reachable.then(|| start.elapsed().as_secs_f64() * 1000.0);
                let mut state = probe.0.lock().unwrap();
                let sequence = state.result.sequence.saturating_add(1);
                state.running = false; state.finished = Some(Instant::now());
                state.result = ProbeReading { status: if reachable { "ok" } else { "unreachable" }, rtt_ms, sequence };
            });
        }
        if state.finished.is_none_or(|at| now.duration_since(at) > Duration::from_secs(30)) {
            ProbeReading { status: "checking", rtt_ms: None, sequence: state.result.sequence }
        } else { state.result.clone() }
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn default_route_chooses_one_interface_without_double_counting_loopback_or_vpn() {
        let routes = "Iface Destination Gateway Flags RefCnt Use Metric Mask\nprivate0 00000000 0100000A 0003 0 0 600 00000000\nvpn-secret 00000000 00000000 0001 0 0 50 00000000";
        assert_eq!(default_interface(routes, ""), Some("vpn-secret".into()));
        assert_eq!(counters("vpn-secret: 120 0 0 0 0 0 0 0 300 0 0 0 0 0 0 0", "vpn-secret"), Some((120,300)));
        assert_eq!(default_interface("Iface Destination Gateway Flags RefCnt Use Metric Mask", ""), None);
    }
    #[test]
    fn rates_warm_reset_on_interface_or_counter_change_and_never_serialize_identifiers() {
        let root = tempfile::tempdir().unwrap(); let dir = root.path().join("proc/net"); fs::create_dir_all(&dir).unwrap();
        fs::write(dir.join("route"), "Iface Destination Gateway Flags RefCnt Use Metric Mask\nprivate0 00000000 0101A8C0 0003 0 0 1 00000000").unwrap();
        let write = |rx, tx| fs::write(dir.join("dev"), format!("private0: {rx} 0 0 0 0 0 0 0 {tx} 0 0 0 0 0 0 0")).unwrap();
        let mut sampler = Sampler::default(); let now = Instant::now(); write(100,200);
        assert!(sampler.sample(root.path(),now).download_bps.is_none()); write(2100,6200);
        let sample = sampler.sample(root.path(),now+Duration::from_secs(2)); assert_eq!(sample.download_bps,Some(1000.0)); assert_eq!(sample.upload_bps,Some(3000.0));
        let encoded = serde_json::to_string(&sample).unwrap(); assert!(!encoded.contains("private0") && !encoded.contains("192.168") && !encoded.contains("0101A8C0"));
        write(10,20); assert!(sampler.sample(root.path(),now+Duration::from_secs(3)).download_bps.is_none());
        assert!(sampler.sample(root.path(),now+Duration::from_secs(10)).download_bps.is_none());
    }
    #[test]
    fn probe_cache_reuses_recent_results_and_never_starts_a_second_inflight_check() {
        let now=Instant::now();
        let probe=Arc::new(Probe(Mutex::new(ProbeState { started:Some(now),finished:Some(now),running:false,result:ProbeReading {status:"ok",rtt_ms:Some(12.5),sequence:7} })));
        assert_eq!(probe.sample().rtt_ms,Some(12.5));assert_eq!(probe.0.lock().unwrap().started,Some(now));
        assert_eq!(probe.sample().sequence,7);
        {let mut state=probe.0.lock().unwrap();state.running=true;state.started=Some(now-Duration::from_secs(16));}
        assert_eq!(probe.sample().rtt_ms,Some(12.5));assert!(probe.0.lock().unwrap().running);
        {probe.0.lock().unwrap().finished=Some(now-Duration::from_secs(31));}
        let stale=probe.sample();assert_eq!(stale.status,"checking");assert!(stale.rtt_ms.is_none());
        assert_eq!(stale.sequence,7);
    }
}
