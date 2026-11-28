//! Optional, in-process NVML readings for an already-active NVIDIA device.
//! Library loading is lazy; every sample releases its NVML/device resources.
use std::{path::Path, sync::OnceLock};

#[derive(Default)]
pub struct Utilization { pub percent: f64, pub name: String, pub temperature_c: Option<f64>, pub memory: Option<crate::storage::Capacity> }

fn active(device: &Path) -> bool {
    std::fs::read_to_string(device.join("power/runtime_status")).is_ok_and(|s| s.trim() == "active")
}

pub fn sample(device: &Path) -> Option<Utilization> {
    // Do not even load/initialize NVML for a suspended or unknown device.
    if !active(device) { return None; }
    static API: OnceLock<Option<Api>> = OnceLock::new();
    API.get_or_init(Api::load).as_ref()?.sample(device)
}

use libloading::Library;
use std::ffi::{c_char, c_int, c_uint, c_void, CStr, CString};

type Device = *mut c_void;
type Init = unsafe extern "C" fn() -> c_int;
type Shutdown = unsafe extern "C" fn() -> c_int;
type Handle = unsafe extern "C" fn(*const c_char, *mut Device) -> c_int;
type Rates = unsafe extern "C" fn(Device, *mut RawUtilization) -> c_int;
type Name = unsafe extern "C" fn(Device, *mut c_char, c_uint) -> c_int;
type Temperature = unsafe extern "C" fn(Device, c_uint, *mut c_uint) -> c_int;
type Memory = unsafe extern "C" fn(Device, *mut RawMemory) -> c_int;
#[repr(C)]
#[derive(Default)]
struct RawMemory { total: u64, free: u64, used: u64 }
#[repr(C)]
#[derive(Default)]
struct RawUtilization { gpu: c_uint, memory: c_uint }

struct Api {
    _library: Library,
    init: Init,
    shutdown: Shutdown,
    handle: Handle,
    rates: Rates,
    name: Name,
    temperature: Option<Temperature>,
    memory: Option<Memory>,
}
impl Api {
    fn load() -> Option<Self> {
        // SAFETY: load the installed NVIDIA library, using the signatures in
        // nvml.h. The Library owns every copied function pointer's lifetime.
        unsafe {
            let library = Library::new("libnvidia-ml.so.1").ok()?;
            let init = *library.get::<Init>(b"nvmlInit_v2\0").ok()?;
            let shutdown = *library.get::<Shutdown>(b"nvmlShutdown\0").ok()?;
            let handle = *library.get::<Handle>(b"nvmlDeviceGetHandleByPciBusId_v2\0").ok()?;
            let rates = *library.get::<Rates>(b"nvmlDeviceGetUtilizationRates\0").ok()?;
            let name = *library.get::<Name>(b"nvmlDeviceGetName\0").ok()?;
            let temperature = library.get::<Temperature>(b"nvmlDeviceGetTemperature\0").ok().map(|f| *f);
            let memory = library.get::<Memory>(b"nvmlDeviceGetMemoryInfo\0").ok().map(|f| *f);
            Some(Self { _library: library, init, shutdown, handle, rates, name, temperature, memory })
        }
    }
    fn sample(&self, device: &Path) -> Option<Utilization> {
        let path = device.canonicalize().ok()?;
        let bus_id = CString::new(path.file_name()?.to_str()?).ok()?;
        self.query(bus_id.as_c_str(), || active(device))
    }
    fn query(&self, bus_id: &CStr, is_active: impl Fn() -> bool) -> Option<Utilization> {
        if !is_active() { return None; }
        // SAFETY: all pointers refer to initialized local buffers of the NVML
        // ABI's documented sizes. No device handle escapes this session.
        unsafe {
            // v2 initializes lazily without enumerating devices. Resolve only
            // this already-active PCI bus ID; never enumerate by count/index.
            if (self.init)() != 0 { return None; }
            let _session = Session(self.shutdown);
            if !is_active() { return None; }
            let mut device = std::ptr::null_mut();
            if (self.handle)(bus_id.as_ptr(), &mut device) != 0 || device.is_null() || !is_active() { return None; }
            let mut rates = RawUtilization::default();
            if (self.rates)(device, &mut rates) != 0 || rates.gpu > 100 || !is_active() { return None; }
            let mut name = [0_u8; 96];
            let name = if (self.name)(device, name.as_mut_ptr().cast(), name.len() as c_uint) == 0 {
                CStr::from_bytes_until_nul(&name).ok().and_then(|s| s.to_str().ok()).unwrap_or("NVIDIA")
            } else { "NVIDIA" };
            let name = name.trim().strip_prefix("NVIDIA ").unwrap_or(name.trim()).to_string();
            let mut degrees = 0;
            let temperature_c = self.temperature.filter(|_| is_active()).and_then(|f| ((f)(device, 0, &mut degrees) == 0 && degrees <= 150).then_some(f64::from(degrees)));
            let mut info = RawMemory::default();
            let memory = self.memory.filter(|_| is_active()).and_then(|f| ((f)(device, &mut info) == 0 && info.total > 0 && info.used <= info.total && info.free <= info.total)
                .then_some(crate::storage::Capacity { used: info.used, total: info.total, available: info.free }));
            Some(Utilization { percent: f64::from(rates.gpu), name, temperature_c, memory })
            // Drop also runs for every error path after successful init.
        }
    }
}
struct Session(Shutdown);
impl Drop for Session {
    fn drop(&mut self) {
        // SAFETY: this balances exactly one successful initialization, before
        // its Api/Library can be dropped. No handles survive this call.
        unsafe { (self.0)(); }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicUsize, Ordering::SeqCst};
    static INITIALIZED: AtomicUsize = AtomicUsize::new(0);
    static CLOSED: AtomicUsize = AtomicUsize::new(0);
    static QUERIES: AtomicUsize = AtomicUsize::new(0);
    static RATE_ERROR: AtomicUsize = AtomicUsize::new(0);
    static RATE_VALUE: AtomicUsize = AtomicUsize::new(37);
    unsafe extern "C" fn init() -> c_int { INITIALIZED.fetch_add(1, SeqCst); 0 }
    unsafe extern "C" fn shutdown() -> c_int { CLOSED.fetch_add(1, SeqCst); 0 }
    unsafe extern "C" fn handle(bus: *const c_char, device: *mut Device) -> c_int {
        assert_eq!(unsafe { CStr::from_ptr(bus) }.to_bytes(), b"0000:01:00.0");
        unsafe { *device = std::ptr::dangling_mut::<u8>().cast(); } 0
    }
    unsafe extern "C" fn rates(_: Device, result: *mut RawUtilization) -> c_int {
        QUERIES.fetch_add(1, SeqCst); unsafe { (*result).gpu = RATE_VALUE.load(SeqCst) as c_uint; } RATE_ERROR.load(SeqCst) as c_int
    }
    unsafe extern "C" fn name(_: Device, result: *mut c_char, size: c_uint) -> c_int {
        let value = b"NVIDIA GeForce RTX 3060 Laptop GPU\0"; assert!(size as usize >= value.len());
        unsafe { std::ptr::copy_nonoverlapping(value.as_ptr().cast(), result, value.len()); } 0
    }
    unsafe extern "C" fn temperature(_: Device, sensor: c_uint, value: *mut c_uint) -> c_int {
        assert_eq!(sensor, 0); unsafe { *value = 62; } 0
    }
    unsafe extern "C" fn memory(_: Device, value: *mut RawMemory) -> c_int {
        unsafe { *value = RawMemory { total: 6442450944, free: 3221225472, used: 3221225472 }; } 0
    }
    #[test]
    fn sessions_target_one_pci_device_release_resources_and_skip_sleep_transitions() {
        // The process image supplies a real Library lifetime without loading
        // NVIDIA. Stub ABI functions exercise all native buffer/session logic.
        let api = Api { _library: libloading::os::unix::Library::this().into(), init, shutdown, handle, rates, name, temperature: Some(temperature), memory: Some(memory) };
        let bus = c"0000:01:00.0";
        assert!(api.query(bus, || false).is_none());
        assert_eq!(INITIALIZED.load(SeqCst), 0);
        let sample = api.query(bus, || true).unwrap();
        assert_eq!(sample.percent, 37.0); assert_eq!(sample.name, "GeForce RTX 3060 Laptop GPU");
        assert_eq!(sample.temperature_c, Some(62.0)); assert_eq!(sample.memory.unwrap().total, 6442450944);
        assert_eq!(QUERIES.load(SeqCst), 1); assert_eq!(CLOSED.load(SeqCst), 1);
        let checks = AtomicUsize::new(0);
        assert!(api.query(bus, || checks.fetch_add(1, SeqCst) == 0).is_none());
        assert_eq!(INITIALIZED.load(SeqCst), 2); assert_eq!(CLOSED.load(SeqCst), 2); assert_eq!(QUERIES.load(SeqCst), 1);
        RATE_ERROR.store(3, SeqCst); // NVML_ERROR_NOT_SUPPORTED
        assert!(api.query(bus, || true).is_none());
        RATE_ERROR.store(0, SeqCst); RATE_VALUE.store(101, SeqCst);
        assert!(api.query(bus, || true).is_none());
        RATE_VALUE.store(0, SeqCst); // A genuine idle zero remains valid.
        assert_eq!(api.query(bus, || true).unwrap().percent, 0.0);
        assert_eq!(INITIALIZED.load(SeqCst), 5); assert_eq!(CLOSED.load(SeqCst), 5);
    }
}
