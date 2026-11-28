//! Cached filesystem capacity and logical-volume I/O, sampled only on demand.
use serde::Serialize;
use std::{ffi::CString, fs, os::unix::{ffi::OsStrExt, fs::MetadataExt}, path::{Path, PathBuf}, time::Instant};

#[derive(Clone, Serialize)]
pub struct Capacity { pub used: u64, pub total: u64, pub available: u64 }
#[derive(Clone, Serialize)]
pub struct Storage {
    pub status: &'static str,
    pub label: &'static str,
    pub capacity: Option<Capacity>,
    pub read_bps: Option<f64>,
    pub write_bps: Option<f64>,
}
#[derive(Default)]
pub struct Sampler { previous: Option<(String, Instant, u64, u64)> }
impl Sampler {
    pub fn sample(&mut self, root: &Path, now: Instant) -> Storage {
        let mut result = Storage { status: "unavailable", label: "HOME FS", capacity: None, read_bps: None, write_bps: None };
        let target = std::env::var_os("HOME").map(PathBuf::from).filter(|p| p.is_absolute()).unwrap_or_else(|| PathBuf::from("/"));
        let Some(mounts) = fs::read_to_string(root.join("proc/self/mountinfo")).ok() else { self.previous = None; return result; };
        let Some((_, source)) = mount_source(&mounts, &target) else { self.previous = None; return result; };
        // Fixture roots never query the host filesystem through fixture data.
        if root == Path::new("/") { result.capacity = capacity(&target); }
        result.status = if result.capacity.is_some() { "ok" } else { "unavailable" };
        let device = root.join(source.trim_start_matches('/'));
        let id = fs::metadata(device).ok().map(|m| m.rdev());
        let stats = fs::read_to_string(root.join("proc/diskstats")).ok();
        if let Some((id, stats)) = id.zip(stats) {
            let major = libc::major(id); let minor = libc::minor(id);
            if let Some((name, read, written)) = disk_counters(&stats, major, minor) {
                if let Some((previous_name, at, before_read, before_write)) = &self.previous {
                    let elapsed = now.duration_since(*at).as_secs_f64();
                    if *previous_name == name && (0.5..=3.0).contains(&elapsed) {
                        result.read_bps = rate(*before_read, read, elapsed);
                        result.write_bps = rate(*before_write, written, elapsed);
                    }
                }
                self.previous = Some((name, now, read, written)); return result;
            }
        }
        self.previous = None; result
    }
}
fn unescape(value: &str) -> String { value.replace("\\040", " ").replace("\\011", "\t").replace("\\012", "\n").replace("\\134", "\\") }
fn mount_source(raw: &str, target: &Path) -> Option<(PathBuf, String)> {
    raw.lines().filter_map(|line| {
        let (left, right) = line.split_once(" - ")?;
        let mount = PathBuf::from(unescape(left.split_whitespace().nth(4)?));
        if !target.starts_with(&mount) { return None; }
        let source = unescape(right.split_whitespace().nth(1)?);
        Some((mount, source))
    }).max_by_key(|(path, _)| path.as_os_str().len())
}
fn capacity(path: &Path) -> Option<Capacity> {
    let path = CString::new(path.as_os_str().as_bytes()).ok()?;
    let mut out = std::mem::MaybeUninit::<libc::statvfs>::uninit();
    // SAFETY: path is NUL-terminated; statvfs initializes out on success.
    if unsafe { libc::statvfs(path.as_ptr(), out.as_mut_ptr()) } != 0 { return None; }
    let out = unsafe { out.assume_init() };
    let total = out.f_blocks.checked_mul(out.f_frsize)?;
    let free = out.f_bfree.checked_mul(out.f_frsize)?;
    let available = out.f_bavail.checked_mul(out.f_frsize)?;
    let used = total.checked_sub(free)?;
    (total > 0 && available <= total).then_some(Capacity { used, total, available })
}
fn disk_counters(raw: &str, major: u32, minor: u32) -> Option<(String, u64, u64)> {
    raw.lines().find_map(|line| {
        let fields: Vec<_> = line.split_whitespace().collect();
        if fields.len() < 10 || fields[0].parse::<u32>().ok()? != major || fields[1].parse::<u32>().ok()? != minor { return None; }
        Some((fields[2].into(), fields[5].parse().ok()?, fields[9].parse().ok()?))
    })
}
fn rate(before: u64, after: u64, seconds: f64) -> Option<f64> {
    (seconds.is_finite() && seconds > 0.0).then(|| after.checked_sub(before).map(|delta| delta as f64 * 512.0 / seconds)).flatten()
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn mount_selection_respects_path_boundaries_submounts_and_escaped_spaces() {
        let text = "1 0 8:0 / / rw - ext4 /dev/sda rw\n2 1 8:1 / /home rw - ext4 /dev/sda1 rw\n3 1 8:2 / /home/a\\040b rw - ext4 /dev/sda2 rw";
        assert_eq!(mount_source(text, Path::new("/home/a b/Documents")).unwrap().1, "/dev/sda2");
        assert_eq!(mount_source(text, Path::new("/homeother")).unwrap().1, "/dev/sda");
    }
    #[test]
    fn io_uses_kernel_512_byte_sectors_real_elapsed_time_and_reset_guards() {
        assert_eq!(disk_counters("8 1 sda1 1 0 10 0 2 0 20 0 0 0 0", 8, 1), Some(("sda1".into(), 10, 20)));
        assert_eq!(rate(10, 14, 2.0), Some(1024.0)); assert_eq!(rate(10, 10, 1.0), Some(0.0));
        assert_eq!(rate(14, 10, 1.0), None); assert_eq!(rate(1, 2, 0.0), None);
        let c = capacity(Path::new("/tmp")).unwrap(); assert!(c.total >= c.used && c.total >= c.available);
    }
}
