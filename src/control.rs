use crate::{media, AppState};
use axum::{
    extract::{Request, State},
    http::{header, StatusCode},
    middleware::Next,
    response::{IntoResponse, Response},
};
use rand::{distributions::Alphanumeric, Rng};
use std::{
    fs::OpenOptions,
    io::{self, Write},
    os::unix::fs::{OpenOptionsExt, PermissionsExt},
    path::Path,
    process::Child,
    sync::{mpsc, Arc, Mutex},
    thread::JoinHandle,
    time::Duration,
};

pub const TOKEN_FILE: &str = ".overlay-control-token.local";
pub fn load_token(path: &Path) -> io::Result<String> {
    if let Ok(token) = std::env::var("OVERLAY_CONTROL_TOKEN") {
        return valid_token(token);
    }
    load_file_token(path)
}
fn load_file_token(path: &Path) -> io::Result<String> {
    match OpenOptions::new()
        .write(true)
        .create_new(true)
        .mode(0o600)
        .open(path)
    {
        Ok(mut file) => {
            let token: String = rand::thread_rng()
                .sample_iter(&Alphanumeric)
                .take(48)
                .map(char::from)
                .collect();
            file.write_all(token.as_bytes())?;
            Ok(token)
        }
        Err(error) if error.kind() == io::ErrorKind::AlreadyExists => {
            if std::fs::symlink_metadata(path)?.permissions().mode() & 0o077 != 0 {
                return Err(io::Error::other(
                    "control token file must have owner-only permissions",
                ));
            }
            valid_token(std::fs::read_to_string(path)?.trim().to_owned())
        }
        Err(error) => Err(error),
    }
}
fn valid_token(token: String) -> io::Result<String> {
    if token.len() >= 32 && token.bytes().all(|b| b.is_ascii_graphic()) {
        Ok(token)
    } else {
        Err(io::Error::other(
            "control token must contain at least 32 printable ASCII characters",
        ))
    }
}
pub fn matches(provided: &str, expected: &str) -> bool {
    provided.len() == expected.len()
        && provided
            .bytes()
            .zip(expected.bytes())
            .fold(0u8, |diff, (a, b)| diff | (a ^ b))
            == 0
}
pub async fn authorize(State(app): State<Arc<AppState>>, request: Request, next: Next) -> Response {
    if !media::local_origin(request.headers()) {
        return StatusCode::FORBIDDEN.into_response();
    }
    let token = request
        .headers()
        .get(header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.strip_prefix("Bearer "));
    if !token.is_some_and(|token| matches(token, &app.control_token)) {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    next.run(request).await
}

// Only explicit API effects get a deadline; ambient animation lengths stay unchanged.
pub struct ProcessLimit {
    cancel: Option<mpsc::Sender<()>>,
    thread: Option<JoinHandle<()>>,
}
impl ProcessLimit {
    pub fn new(child: Arc<Mutex<Child>>, duration: Duration) -> Self {
        let (cancel, receiver) = mpsc::channel();
        let thread = std::thread::spawn(move || {
            if matches!(
                receiver.recv_timeout(duration),
                Err(mpsc::RecvTimeoutError::Timeout)
            ) {
                let _ = child.lock().unwrap().kill();
            }
        });
        Self {
            cancel: Some(cancel),
            thread: Some(thread),
        }
    }
}
impl Drop for ProcessLimit {
    fn drop(&mut self) {
        if let Some(cancel) = self.cancel.take() {
            let _ = cancel.send(());
        }
        if let Some(thread) = self.thread.take() {
            let _ = thread.join();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn generated_control_token_is_private_and_stable() {
        let directory = tempfile::tempdir().unwrap();
        let path = directory.path().join("control-token");
        let first = load_file_token(&path).unwrap();
        assert!(first.len() >= 32);
        assert_eq!(
            std::fs::metadata(&path).unwrap().permissions().mode() & 0o777,
            0o600
        );
        assert!(matches(&first, &load_file_token(&path).unwrap()));
        assert!(!matches("incorrect", &first));
        std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o644)).unwrap();
        assert!(load_file_token(&path).is_err());
    }
    #[test]
    fn process_deadline_terminates_a_stalled_child() {
        let child = std::process::Command::new("sleep")
            .arg("10")
            .spawn()
            .unwrap();
        let child = Arc::new(Mutex::new(child));
        let _limit = ProcessLimit::new(child.clone(), Duration::from_millis(50));
        let started = std::time::Instant::now();
        loop {
            if let Some(status) = child.lock().unwrap().try_wait().unwrap() {
                assert!(!status.success());
                break;
            }
            assert!(
                started.elapsed() < Duration::from_secs(2),
                "child deadline did not fire"
            );
            std::thread::sleep(Duration::from_millis(10));
        }
    }
}
