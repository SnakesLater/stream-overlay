//! Small, shared on-demand snapshots. No polling thread or GPU subprocess.
use axum::{extract::State, http::{HeaderMap, StatusCode}, Json};
use serde::Serialize;
use std::{fs, path::{Path, PathBuf}, sync::{Arc, Mutex}, time::{Duration, Instant, SystemTime, UNIX_EPOCH}};

#[derive(Clone, Serialize)]
pub struct Reading {
    key: &'static str,
    label: &'static str,
    status: &'static str,
    value: Option<f64>,
    unit: &'static str,
    max: f64,
    detail: String,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    devices: Vec<Reading>,
    #[serde(skip_serializing_if = "Option::is_none")]
    temperature_c: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    memory: Option<crate::storage::Capacity>,
}
impl Reading {
    fn missing(key: &'static str, label: &'static str, unit: &'static str, max: f64) -> Self {
        Self { key, label, status: "unavailable", value: None, unit, max, detail: "Not available".into(), devices: Vec::new(), temperature_c: None, memory: None }
    }
    fn value(mut self, value: f64) -> Self {
        if value.is_finite() { self.value = Some(value); self.status = "ok"; self.detail.clear(); }
        self
    }
}
#[derive(Clone, Serialize)]
pub struct Snapshot { sampled_at: u64, readings: Vec<Reading>, cpu_cores: Vec<Option<f64>>, ram: Option<crate::storage::Capacity>, storage: crate::storage::Storage, network: crate::network::Reading, external_power: Option<bool> }
pub struct Sampler {
    root: PathBuf,
    previous_cpu: Option<(u64, u64)>,
    previous_cores: Vec<(usize, (u64, u64))>,
    storage: crate::storage::Sampler,
    network: crate::network::Sampler,
    cached: Option<(Instant, Snapshot)>,
}
impl Default for Sampler {
    fn default() -> Self { Self::new(PathBuf::from("/")) }
}
impl Sampler {
    fn new(root: PathBuf) -> Self { Self { root, previous_cpu: None, previous_cores: Vec::new(), storage: Default::default(), network: Default::default(), cached: None } }
    fn path(&self, path: &str) -> PathBuf { self.root.join(path) }
    pub fn sample(&mut self, now: Instant) -> Snapshot {
        if let Some((at, snapshot)) = &self.cached {
            if now.duration_since(*at) < Duration::from_secs(1) { return snapshot.clone(); }
            if now.duration_since(*at) > Duration::from_secs(3) { self.previous_cpu = None; self.previous_cores.clear(); }
        }
        let mut cpu = Reading::missing("cpu", "CPU", "%", 100.0);
        let raw_cpu = read(&self.path("proc/stat"));
        let cores: Vec<_> = raw_cpu.as_deref().unwrap_or("").lines().skip(1).take_while(|line| line.split_whitespace().next().is_some_and(|s| s.strip_prefix("cpu").is_some_and(|n| !n.is_empty() && n.chars().all(|c| c.is_ascii_digit()))))
            .take(128).filter_map(|line| {
                let name = line.split_whitespace().next()?;
                Some((name.strip_prefix("cpu")?.parse::<usize>().ok()?, cpu_counters(&line.replacen(name, "cpu", 1))?))
            }).collect();
        let cpu_cores = cores.iter().map(|&(id, value)| self.previous_cores.iter().find(|&&(previous_id, _)| previous_id == id).and_then(|&(_, before)| cpu_delta(before, value))).collect();
        self.previous_cores = cores;
        if let Some(current) = raw_cpu.and_then(|s| cpu_counters(&s)) {
            if let Some(previous) = self.previous_cpu { if let Some(value) = cpu_delta(previous, current) { cpu = cpu.value(value); } }
            if cpu.value.is_none() { cpu.status = "warming"; cpu.detail = "Measuring interval".into(); }
            self.previous_cpu = Some(current);
        } else { self.previous_cpu = None; }
        let mut memory = Reading::missing("ram", "RAM", "%", 100.0);
        let mut ram = None;
        if let Some((used, total)) = read(&self.path("proc/meminfo")).and_then(|s| memory_used(&s)) {
            memory = memory.value(used as f64 / total as f64 * 100.0);
            memory.detail = format!("{:.1} / {:.1} GiB", used as f64 / 1_048_576.0, total as f64 / 1_048_576.0);
            ram = Some(crate::storage::Capacity { used: used * 1024, total: total * 1024, available: (total - used) * 1024 });
        }
        let mut temp = Reading::missing("temperature", "CPU TEMP", "°C", 100.0);
        if let Some(value) = cpu_temperature(&self.path("sys")) { temp = temp.value(value); }
        let mut battery = Reading::missing("battery", "BATTERY", "%", 100.0);
        let mut power = Reading::missing("power", "BATTERY POWER", "W", 60.0);
        for device in children(&self.path("sys/class/power_supply")) {
            if read(&device.join("type")).as_deref() != Some("Battery") { continue; }
            if let Some(value) = number(&device.join("capacity")).filter(|v| (0.0..=100.0).contains(v)) { battery = battery.value(value); }
            if let Some(value) = battery_watts(&device) { power = power.value(value); }
            let status = read(&device.join("status")).unwrap_or_else(|| "Unknown state".into());
            battery.detail = status.clone(); power.detail = status;
            break;
        }
        let gpu = gpu_reading(&self.path("sys/class/drm"));
        let storage = self.storage.sample(&self.root, now);
        let network = self.network.sample(&self.root, now);
        let snapshot = Snapshot { sampled_at: SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_millis() as u64,
            readings: vec![cpu, memory, temp, battery, power, gpu], cpu_cores, ram, storage, network,
            external_power: external_power(&self.path("sys/class/power_supply")) };
        self.cached = Some((now, snapshot.clone())); snapshot
    }
}
fn read(path: &Path) -> Option<String> { fs::read_to_string(path).ok().map(|s| s.trim().to_string()) }
fn number(path: &Path) -> Option<f64> { read(path)?.parse::<f64>().ok().filter(|v| v.is_finite()) }
fn children(path: &Path) -> Vec<PathBuf> {
    let mut result: Vec<_> = fs::read_dir(path).into_iter().flatten().flatten().map(|entry| entry.path()).collect();
    result.sort(); result
}
fn cpu_counters(raw: &str) -> Option<(u64, u64)> {
    let mut parts = raw.lines().next()?.split_whitespace();
    if parts.next()? != "cpu" { return None; }
    // guest fields are already included in user/nice, so do not count twice.
    let values: Vec<u64> = parts.take(8).map(str::parse).collect::<Result<_, _>>().ok()?;
    if values.len() < 4 { return None; }
    let total = values.iter().try_fold(0_u64, |n, v| n.checked_add(*v))?;
    Some((total, values[3].checked_add(values.get(4).copied().unwrap_or(0))?))
}
fn cpu_delta(previous: (u64, u64), current: (u64, u64)) -> Option<f64> {
    let total = current.0.checked_sub(previous.0)?;
    let idle = current.1.checked_sub(previous.1)?;
    if total == 0 || idle > total { return None; }
    Some((total - idle) as f64 / total as f64 * 100.0)
}
fn memory_used(raw: &str) -> Option<(u64, u64)> {
    let value = |name| raw.lines().find_map(|line| {
        let mut fields = line.split_whitespace();
        (fields.next()? == name).then(|| fields.next()?.parse::<u64>().ok()).flatten()
    });
    let total = value("MemTotal:")?;
    let available = value("MemAvailable:")?;
    (total > 0 && available <= total).then(|| (total - available, total))
}
fn cpu_temperature(sys: &Path) -> Option<f64> {
    for device in children(&sys.join("class/hwmon")) {
        if !matches!(read(&device.join("name")).as_deref(), Some("k10temp" | "coretemp" | "zenpower" | "cpu_thermal")) { continue; }
        let inputs = children(&device);
        let preferred = inputs.iter().find(|path| path.file_name().is_some_and(|s| s.to_string_lossy().ends_with("_label"))
            && read(path).is_some_and(|label| matches!(label.as_str(), "Tctl" | "Tdie" | "Package id 0")));
        if let Some(label) = preferred {
            let path = label.with_file_name(label.file_name()?.to_string_lossy().replace("_label", "_input"));
            if let Some(value) = number(&path).filter(|v| (-20_000.0..=150_000.0).contains(v)) { return Some(value / 1000.0); }
        }
        if let Some(value) = number(&device.join("temp1_input")).filter(|v| (-20_000.0..=150_000.0).contains(v)) { return Some(value / 1000.0); }
    }
    for zone in children(&sys.join("class/thermal")) {
        if !matches!(read(&zone.join("type")).as_deref(), Some("x86_pkg_temp" | "cpu-thermal")) { continue; }
        if let Some(value) = number(&zone.join("temp")).filter(|v| (-20_000.0..=150_000.0).contains(v)) { return Some(value / 1000.0); }
    }
    None
}
fn battery_watts(device: &Path) -> Option<f64> {
    if let Some(value) = number(&device.join("power_now")) { return Some(value.abs() / 1_000_000.0); }
    Some(number(&device.join("current_now"))?.abs() * number(&device.join("voltage_now"))?.abs() / 1_000_000_000_000.0)
}
// External supply presence is independent of battery charging/full state.
// Only this aggregate boolean leaves the server, never supply/device names.
fn external_power(supplies: &Path) -> Option<bool> {
    let mut known = false;
    for supply in children(supplies) {
        let kind = read(&supply.join("type")).unwrap_or_default();
        if kind != "Mains" && kind != "Wireless" && !kind.starts_with("USB") { continue; }
        match read(&supply.join("online")).as_deref() {
            Some("1") => return Some(true),
            Some("0") => known = true,
            _ => {},
        }
    }
    known.then_some(false)
}
fn gpu_reading(drm: &Path) -> Reading {
    gpu_reading_with(drm, crate::nvidia::sample)
}
fn gpu_reading_with(drm: &Path, mut nvidia: impl FnMut(&Path) -> Option<crate::nvidia::Utilization>) -> Reading {
    let mut devices = [Reading::missing("gpu-amd", "AMD", "%", 100.0), Reading::missing("gpu-nvidia", "NVIDIA", "%", 100.0)];
    let mut active_card = false;
    for card in children(drm) {
        let name = card.file_name().unwrap_or_default().to_string_lossy();
        if !name.strip_prefix("card").is_some_and(|suffix| !suffix.is_empty() && suffix.chars().all(|c| c.is_ascii_digit())) { continue; }
        let device = card.join("device");
        let driver = fs::read_link(device.join("driver")).ok();
        let driver = driver.as_ref().and_then(|p| p.file_name()).and_then(|s| s.to_str());
        let index = match (driver, read(&device.join("vendor")).as_deref()) {
            (Some("amdgpu"), _) | (_, Some("0x1002")) => 0,
            (Some("nvidia"), _) | (_, Some("0x10de")) => 1,
            _ => continue,
        };
        if devices[index].status == "ok" { continue; }
        let state = read(&device.join("power/runtime_status"));
        if state.as_deref() == Some("suspended") {
            devices[index].status = "asleep"; devices[index].detail = "GPU asleep".into(); continue;
        }
        if state.as_deref() != Some("active") {
            devices[index].detail = "Power state unavailable".into(); continue;
        }
        active_card = true;
        devices[index].status = "unavailable"; devices[index].detail = "Counter unavailable".into();
        match driver {
            Some("nvidia") => {
                if let Some(sample) = nvidia(&device).filter(|s| s.percent.is_finite() && (0.0..=100.0).contains(&s.percent)) {
                    devices[index] = devices[index].clone().value(sample.percent);
                    devices[index].detail = format!("{} · active", sample.name);
                    devices[index].temperature_c = sample.temperature_c;
                    devices[index].memory = sample.memory;
                }
            }
            Some("amdgpu") => {
                if read(&device.join("power/runtime_status")).as_deref() != Some("active") { continue; }
                if let Some(value) = number(&device.join("gpu_busy_percent")).filter(|v| (0.0..=100.0).contains(v)) {
                    devices[index] = devices[index].clone().value(value); devices[index].detail = "AMD · active".into();
                    if read(&device.join("power/runtime_status")).as_deref() == Some("active") {
                        devices[index].temperature_c = children(&device.join("hwmon")).iter().find_map(|p| number(&p.join("temp1_input"))).filter(|v| (-20_000.0..=150_000.0).contains(v)).map(|v| v / 1000.0);
                        if let Some((used, total)) = read(&device.join("mem_info_vram_used")).and_then(|s| s.parse::<u64>().ok()).zip(read(&device.join("mem_info_vram_total")).and_then(|s| s.parse::<u64>().ok())).filter(|(used,total)| *total > 0 && used <= total) {
                            devices[index].memory = Some(crate::storage::Capacity { used, total, available: total - used });
                        }
                    }
                }
            }
            _ => {},
        }
    }
    // Preserve the original six-reading API's preferred aggregate while the
    // GPU section now receives both independent vendor slots, including N/A.
    let mut result = devices.iter().rev().find(|r| r.status == "ok").cloned()
        .unwrap_or_else(|| Reading::missing("gpu", "GPU", "%", 100.0));
    if !active_card && devices.iter().any(|r| r.status == "asleep") {
        result.status = "asleep"; result.detail = "GPU asleep / no active counter".into();
    }
    result.key = "gpu"; result.label = "GPU"; result.devices = devices.into();
    result
}
pub async fn endpoint(State(state): State<Arc<crate::AppState>>, headers: HeaderMap) -> Result<Json<Snapshot>, StatusCode> {
    if !crate::media::local_origin(&headers) { return Err(StatusCode::FORBIDDEN); }
    let sampler = state.system.clone();
    let mut snapshot = tokio::task::spawn_blocking(move || sampler.lock().unwrap().sample(Instant::now())).await
        .map_err(|_| StatusCode::SERVICE_UNAVAILABLE)?;
    if snapshot.network.status == "ok" { snapshot.network.probe = state.network_probe.sample(); }
    Ok(Json(snapshot))
}
pub fn shared() -> Arc<Mutex<Sampler>> { Arc::new(Mutex::new(Sampler::default())) }

#[cfg(test)]
mod tests {
    use super::*;
    fn write(root: &Path, name: &str, value: &str) {
        let p = root.join(name); fs::create_dir_all(p.parent().unwrap()).unwrap(); fs::write(p, value).unwrap();
    }
    #[test]
    fn cpu_and_memory_are_real_deltas_and_available_memory_not_free() {
        assert_eq!(cpu_counters("cpu 10 0 20 70 5 0 0 0 9 0"), Some((105, 75)));
        assert_eq!(cpu_delta((100, 60), (200, 130)), Some(30.0));
        assert_eq!(cpu_delta((200, 130), (100, 60)), None);
        assert_eq!(cpu_delta((100, 60), (100, 60)), None);
        assert_eq!(memory_used("MemTotal: 1000 kB\nMemFree: 10 kB\nMemAvailable: 400 kB"), Some((600, 1000)));
    }
    #[test]
    fn shared_cache_first_interval_long_idle_and_missing_sensors_are_truthful() {
        let root = tempfile::tempdir().unwrap(); let mut s = Sampler::new(root.path().into()); let now = Instant::now();
        write(root.path(), "proc/stat", "cpu 20 0 0 80");
        assert_eq!(s.sample(now).readings[0].status, "warming");
        write(root.path(), "proc/stat", "cpu 40 0 0 160");
        assert_eq!(s.sample(now + Duration::from_millis(900)).readings[0].status, "warming");
        let sample = s.sample(now + Duration::from_secs(1));
        assert_eq!(sample.readings[0].value, Some(20.0));
        assert!(sample.readings[1..].iter().all(|r| r.value.is_none()));
        assert_eq!(s.sample(now + Duration::from_secs(10)).readings[0].status, "warming");
    }
    #[test]
    fn logical_core_loads_share_the_aggregate_interval_and_reset_after_idle() {
        let root = tempfile::tempdir().unwrap(); let mut sampler = Sampler::new(root.path().into()); let now = Instant::now();
        write(root.path(), "proc/stat", "cpu 20 0 0 80\ncpu0 10 0 0 40\ncpu1 10 0 0 40\nintr 1");
        assert_eq!(sampler.sample(now).cpu_cores, vec![None, None]);
        write(root.path(), "proc/stat", "cpu 50 0 0 150\ncpu0 20 0 0 80\ncpu1 30 0 0 70\nintr 1");
        assert_eq!(sampler.sample(now + Duration::from_secs(1)).cpu_cores, vec![Some(20.0), Some(40.0)]);
        write(root.path(), "proc/stat", "cpu 70 0 0 230\ncpu0 30 0 0 120\ncpu2 40 0 0 110\nintr 1");
        assert_eq!(sampler.sample(now + Duration::from_secs(2)).cpu_cores, vec![Some(20.0), None]);
        assert_eq!(sampler.sample(now + Duration::from_secs(10)).cpu_cores, vec![None, None]);
    }
    #[test]
    fn battery_units_sensor_identity_and_sleeping_gpu_do_not_require_commands() {
        let root = tempfile::tempdir().unwrap(); let p = root.path();
        write(p, "sys/class/power_supply/BAT9/type", "Battery"); write(p, "sys/class/power_supply/BAT9/capacity", "64");
        write(p, "sys/class/power_supply/BAT9/current_now", "2000000"); write(p, "sys/class/power_supply/BAT9/voltage_now", "12000000");
        write(p, "sys/class/power_supply/BAT9/status", "Discharging");
        write(p, "sys/class/hwmon/hwmon87/name", "k10temp"); write(p, "sys/class/hwmon/hwmon87/temp2_label", "Tctl"); write(p, "sys/class/hwmon/hwmon87/temp2_input", "64000");
        write(p, "sys/class/drm/card0/device/power/runtime_status", "suspended");
        write(p, "sys/class/drm/card0/device/vendor", "0x10de");
        // An apparently readable busy file on a sleeping card must be ignored.
        write(p, "sys/class/drm/card0/device/gpu_busy_percent", "99");
        let sample = Sampler::new(p.into()).sample(Instant::now());
        assert_eq!(sample.readings[2].value, Some(64.0)); assert_eq!(sample.readings[3].value, Some(64.0));
        assert_eq!(sample.readings[4].value, Some(24.0)); assert_eq!(sample.readings[4].detail, "Discharging");
        assert_eq!(sample.readings[5].status, "asleep"); assert_eq!(sample.readings[5].value, None);
    }
    #[test]
    fn external_supply_presence_is_explicit_and_independent_of_battery_state() {
        let root = tempfile::tempdir().unwrap(); let p = root.path();
        write(p, "BAT/type", "Battery"); write(p, "BAT/status", "Full");
        assert_eq!(external_power(p), None);
        write(p, "AC/type", "Mains"); write(p, "AC/online", "0");
        assert_eq!(external_power(p), Some(false));
        write(p, "PD/type", "USB_PD"); write(p, "PD/online", "1");
        assert_eq!(external_power(p), Some(true));
        write(p, "PD/online", "unknown");
        assert_eq!(external_power(p), Some(false));
    }
    #[test]
    fn active_nvidia_is_preferred_and_sleeping_unknown_or_failed_cards_fall_back() {
        use std::os::unix::fs::symlink;
        let root = tempfile::tempdir().unwrap(); let p = root.path();
        // AMD sorts first: preference must not depend on card numbering.
        write(p, "card0/device/power/runtime_status", "active"); write(p, "card0/device/gpu_busy_percent", "12");
        symlink("/drivers/amdgpu", p.join("card0/device/driver")).unwrap();
        write(p, "card9/device/power/runtime_status", "active");
        symlink("/drivers/nvidia", p.join("card9/device/driver")).unwrap();
        let mut calls = 0;
        let sample = gpu_reading_with(p, |_| { calls += 1; Some(crate::nvidia::Utilization { percent: 43.0, name: "RTX 3060".into(), ..Default::default() }) });
        assert_eq!(calls, 1); assert_eq!(sample.value, Some(43.0)); assert_eq!(sample.detail, "RTX 3060 · active");
        assert_eq!(sample.devices.len(), 2); assert_eq!(sample.devices[0].value, Some(12.0)); assert_eq!(sample.devices[1].value, Some(43.0));
        for state in ["suspended", "suspending", "resuming", "unknown"] {
            write(p, "card9/device/power/runtime_status", state);
            let sample = gpu_reading_with(p, |_| panic!("must not query a sleeping/transitioning GPU"));
            assert_eq!(sample.value, Some(12.0)); assert_eq!(sample.detail, "AMD · active");
            assert_eq!(sample.devices[0].value, Some(12.0)); assert!(sample.devices[1].value.is_none());
            assert_eq!(sample.devices[1].status, if state == "suspended" { "asleep" } else { "unavailable" });
        }
        write(p, "card9/device/power/runtime_status", "active");
        assert_eq!(gpu_reading_with(p, |_| None).value, Some(12.0));
        assert_eq!(gpu_reading_with(p, |_| Some(crate::nvidia::Utilization { percent: 101.0, name: "NVIDIA".into(), ..Default::default() })).value, Some(12.0));
        write(p, "card0/device/power/runtime_status", "suspended");
        let sample = gpu_reading_with(p, |_| None); assert!(sample.value.is_none()); assert_eq!(sample.status, "unavailable");
        write(p, "card9/device/power/runtime_status", "suspended");
        assert_eq!(gpu_reading_with(p, |_| panic!("sleeping")).status, "asleep");
    }
}
