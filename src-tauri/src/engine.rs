//! Private OpenCode engine supervisor.
//!
//! Vulcan never talks to the user's own OpenCode installation. It spawns a
//! child `opencode serve` process with its own config, data, state, cache,
//! workspace and log directories under the app data dir, plus a private
//! password, and only ever exposes that private instance to the frontend.
//!
//! See `docs/ENGINE_ISOLATION.md` for the full contract.

use serde::Serialize;
use std::collections::VecDeque;
use std::fs::{self, File, OpenOptions};
use std::io::{BufRead, BufReader, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::mpsc::{self, Receiver, RecvTimeoutError};
use std::sync::{Arc, Mutex, MutexGuard};
use std::thread;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use tauri::Manager;

/// Loopback interface the private engine binds to.
const ENGINE_HOST: &str = "127.0.0.1";
/// Private port, deliberately different from OpenCode's default 4096 so a
/// running user instance is never reused or disturbed.
const ENGINE_PORT: u16 = 4319;
/// Mode reported to the frontend while the engine module is in use.
const ENGINE_MODE: &str = "opencode";
/// How long to wait for the engine to print its listening line.
const STARTUP_TIMEOUT: Duration = Duration::from_secs(15);
/// Number of stderr lines kept in memory to explain startup failures.
const STDERR_TAIL_LINES: usize = 40;

/// Environment variables that could point the child at the user's own
/// OpenCode setup. They are scrubbed before the private values are applied.
const SCRUBBED_ENV_VARS: &[&str] = &[
  "OPENCODE_CONFIG",
  "OPENCODE_CONFIG_CONTENT",
  "OPENCODE_CONFIG_DIR",
  "OPENCODE_DB",
  "OPENCODE_DIRECTORY",
  "OPENCODE_PASSWORD",
  "OPENCODE_PORT",
  "OPENCODE_HOSTNAME",
  "OPENCODE_SERVER_PORT",
  "OPENCODE_SERVER_HOSTNAME",
  "XDG_CONFIG_HOME",
  "XDG_DATA_HOME",
  "XDG_STATE_HOME",
  "XDG_CACHE_HOME",
];

/// Public status of the private engine, returned to the frontend.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EngineInfo {
  pub connected: bool,
  pub mode: String,
  pub base_url: Option<String>,
  pub password: Option<String>,
  pub version: Option<String>,
  pub pid: Option<u32>,
  /// Project folder the engine is serving. Empty for the private scratch
  /// workspace, an absolute path for a folder the user picked.
  pub workspace: Option<String>,
}

impl EngineInfo {
  fn disconnected() -> Self {
    Self {
      connected: false,
      mode: ENGINE_MODE.to_string(),
      base_url: None,
      password: None,
      version: None,
      pid: None,
      workspace: None,
    }
  }

  fn connected_at(workspace: &Path) -> Self {
    Self {
      connected: true,
      mode: ENGINE_MODE.to_string(),
      base_url: Some(engine_base_url()),
      password: None,
      version: None,
      pid: None,
      workspace: Some(workspace.to_string_lossy().into_owned()),
    }
  }
}

impl Default for EngineInfo {
  fn default() -> Self {
    Self::disconnected()
  }
}

#[derive(Default)]
struct EngineInner {
  child: Option<Child>,
  info: Option<EngineInfo>,
  /// Canonical project folder the running child was started in.
  workspace: Option<PathBuf>,
}

/// Tauri managed state that owns the private engine child process.
pub struct EngineState {
  inner: Mutex<EngineInner>,
}

impl Default for EngineState {
  fn default() -> Self {
    Self {
      inner: Mutex::new(EngineInner::default()),
    }
  }
}

impl EngineState {
  fn lock(&self) -> MutexGuard<'_, EngineInner> {
    self
      .inner
      .lock()
      .unwrap_or_else(|poisoned| poisoned.into_inner())
  }
}

impl Drop for EngineState {
  fn drop(&mut self) {
    let mut inner = self
      .inner
      .lock()
      .unwrap_or_else(|poisoned| poisoned.into_inner());
    if let Some(mut child) = inner.child.take() {
      let _ = child.kill();
      let _ = child.wait();
    }
    inner.info = None;
  }
}

/// Every path the private engine is allowed to write to.
struct EnginePaths {
  root: PathBuf,
  config: PathBuf,
  data: PathBuf,
  state: PathBuf,
  cache: PathBuf,
  workspace: PathBuf,
  logs: PathBuf,
}

impl EnginePaths {
  fn prepare(app: &tauri::AppHandle) -> Result<Self, String> {
    let root = app
      .path()
      .app_data_dir()
      .map_err(|error| format!("Could not resolve Vulcan's app data directory: {error}"))?
      .join("engine");

    let paths = Self {
      config: root.join("config"),
      data: root.join("data"),
      state: root.join("state"),
      cache: root.join("cache"),
      workspace: root.join("workspace"),
      logs: root.join("logs"),
      root,
    };

    for directory in [
      &paths.root,
      &paths.config,
      &paths.data,
      &paths.state,
      &paths.cache,
      &paths.workspace,
      &paths.logs,
    ] {
      fs::create_dir_all(directory).map_err(|error| {
        format!(
          "Could not create the engine directory {}: {error}",
          directory.display()
        )
      })?;
    }

    Ok(paths)
  }
}

const WORKSPACE_FILE: &str = "workspace.json";

/// Pick the folder the engine should serve.
///
/// Priority: explicit pick → last persisted pick (if it still exists) → the
/// private scratch workspace. The scratch workspace keeps fresh installs usable
/// without ever touching the user's own projects.
fn resolve_workspace(paths: &EnginePaths, requested: Option<&str>) -> Result<PathBuf, String> {
  if let Some(value) = requested.map(str::trim).filter(|value| !value.is_empty()) {
    let workspace = validate_workspace(Path::new(value))?;
    persist_workspace(&paths.root, &workspace);
    return Ok(workspace);
  }

  if let Some(stored) = read_persisted_workspace(&paths.root) {
    if stored.is_dir() {
      return Ok(stored);
    }
  }

  Ok(paths.workspace.clone())
}

fn validate_workspace(path: &Path) -> Result<PathBuf, String> {
  if !path.exists() {
    return Err(format!("The selected workspace {} does not exist.", path.display()));
  }
  if !path.is_dir() {
    return Err(format!("The selected workspace {} is not a folder.", path.display()));
  }
  let canonical = fs::canonicalize(path)
    .map_err(|error| format!("Could not open the workspace {}: {error}", path.display()))?;
  Ok(strip_verbatim_prefix(canonical))
}

/// `canonicalize` returns `\\?\C:\…` on Windows. Strip that prefix so the path
/// is readable and behaves well as a working directory for the engine.
fn strip_verbatim_prefix(path: PathBuf) -> PathBuf {
  let text = path.to_string_lossy();
  if let Some(rest) = text.strip_prefix(r"\\?\UNC\") {
    return PathBuf::from(format!(r"\\{rest}"));
  }
  if let Some(rest) = text.strip_prefix(r"\\?\") {
    return PathBuf::from(rest);
  }
  path
}

fn persist_workspace(root: &Path, workspace: &Path) {
  let payload = serde_json::json!({ "directory": workspace.to_string_lossy() });
  let _ = fs::write(root.join(WORKSPACE_FILE), payload.to_string());
}

fn read_persisted_workspace(root: &Path) -> Option<PathBuf> {
  let text = fs::read_to_string(root.join(WORKSPACE_FILE)).ok()?;
  let value: serde_json::Value = serde_json::from_str(&text).ok()?;
  let directory = value.get("directory")?.as_str()?.trim().to_string();
  if directory.is_empty() {
    return None;
  }
  Some(strip_verbatim_prefix(PathBuf::from(directory)))
}

/// Repository metadata for a project folder, used by the header branch chip.
#[derive(Debug, Clone, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GitInfo {
  pub is_repository: bool,
  pub branch: String,
  pub dirty: bool,
  pub changed_files: u32,
}

#[tauri::command(async)]
pub fn workspace_git_info(path: String) -> GitInfo {
  let root = PathBuf::from(path.trim());
  if !root.is_dir() {
    return GitInfo::default();
  }

  let branch = match run_git(&root, &["rev-parse", "--abbrev-ref", "HEAD"]) {
    Some(name) if name != "HEAD" && !name.is_empty() => name,
    Some(_) => run_git(&root, &["rev-parse", "--short", "HEAD"]).unwrap_or_default(),
    None => read_head_branch(&root).unwrap_or_default(),
  };

  if branch.is_empty() {
    return GitInfo::default();
  }

  let status = run_git(&root, &["--no-optional-locks", "status", "--porcelain"])
    .unwrap_or_default();
  let changed_files = status.lines().filter(|line| !line.trim().is_empty()).count() as u32;

  GitInfo {
    is_repository: true,
    branch,
    dirty: changed_files > 0,
    changed_files,
  }
}

fn run_git(root: &Path, args: &[&str]) -> Option<String> {
  let mut command = Command::new("git");
  command
    .arg("-C")
    .arg(root)
    .args(args)
    .stdin(Stdio::null())
    .stdout(Stdio::piped())
    .stderr(Stdio::null());

  #[cfg(windows)]
  {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    command.creation_flags(CREATE_NO_WINDOW);
  }

  let output = command.output().ok()?;
  if !output.status.success() {
    return None;
  }
  Some(String::from_utf8_lossy(&output.stdout).trim().to_string())
}

/// Fallback branch lookup that works without `git` on PATH: walk up to the
/// repository root and parse `.git/HEAD` (including worktree `gitdir:` files).
fn read_head_branch(start: &Path) -> Option<String> {
  let mut cursor = Some(start);
  while let Some(directory) = cursor {
    let dot_git = directory.join(".git");
    if dot_git.is_dir() {
      return parse_head(&dot_git.join("HEAD"));
    }
    if dot_git.is_file() {
      let text = fs::read_to_string(&dot_git).ok()?;
      let target = text.trim().strip_prefix("gitdir:")?.trim();
      let git_dir = if Path::new(target).is_absolute() {
        PathBuf::from(target)
      } else {
        directory.join(target)
      };
      return parse_head(&git_dir.join("HEAD"));
    }
    cursor = directory.parent();
  }
  None
}

fn parse_head(path: &Path) -> Option<String> {
  let text = fs::read_to_string(path).ok()?;
  let text = text.trim();
  if let Some(reference) = text.strip_prefix("ref:") {
    let reference = reference.trim();
    return Some(
      reference
        .strip_prefix("refs/heads/")
        .unwrap_or(reference)
        .to_string(),
    );
  }
  Some(text.get(..7).unwrap_or(text).to_string())
}

/// Start (or reuse) the private engine and report how to reach it.
///
/// `directory` is the project folder the user picked. When it is omitted the
/// last chosen folder is reused, falling back to the private scratch workspace.
#[tauri::command(async)]
pub fn engine_start(
  app: tauri::AppHandle,
  state: tauri::State<'_, EngineState>,
  directory: Option<String>,
) -> Result<EngineInfo, String> {
  // The guard is held for the whole startup so two concurrent starts cannot
  // spawn two servers on the private port.
  let mut inner = state.lock();

  let paths = EnginePaths::prepare(&app)?;
  let workspace = resolve_workspace(&paths, directory.as_deref())?;

  let running_workspace = inner.workspace.clone();
  let cached_info = inner.info.clone();
  if let Some(child) = inner.child.as_mut() {
    match child.try_wait() {
      // Still running in the same project: reuse it rather than spawning a
      // second process.
      Ok(None) if running_workspace.as_deref() == Some(workspace.as_path()) => {
        return Ok(cached_info.unwrap_or_else(|| EngineInfo::connected_at(&workspace)));
      }
      // Still running, but the user switched project folders: restart it in
      // the new folder, because the engine pins its working directory at spawn.
      Ok(None) => {
        let _ = child.kill();
        let _ = child.wait();
        inner.child = None;
        inner.info = None;
        inner.workspace = None;
      }
      // Exited already; the handle below just needs to be forgotten.
      Ok(Some(_)) => {
        inner.child = None;
        inner.info = None;
        inner.workspace = None;
      }
      // Unknown state: never leave a possibly running private engine behind.
      Err(_) => {
        let _ = child.kill();
        let _ = child.wait();
        inner.child = None;
        inner.info = None;
        inner.workspace = None;
      }
    }
  }

  let binary = resolve_binary(&app)?;
  let password = generate_password();
  let log_path = paths.logs.join("opencode.log");
  write_start_banner(&log_path, &binary, &paths, &workspace);

  let stderr_tail = Arc::new(Mutex::new(VecDeque::new()));
  let (mut child, receiver) =
    spawn_engine(&binary, &paths, &workspace, &password, &log_path, &stderr_tail)?;

  if let Err(error) = wait_for_ready(&mut child, &receiver, &stderr_tail, &log_path) {
    // Ensure no half-started engine survives a failed start.
    let _ = child.kill();
    let _ = child.wait();
    return Err(error);
  }

  let mut info = EngineInfo::connected_at(&workspace);
  info.password = Some(password);
  info.pid = Some(child.id());

  inner.child = Some(child);
  inner.info = Some(info.clone());
  inner.workspace = Some(workspace);
  Ok(info)
}

/// Stop the private engine and clear its state.
#[tauri::command(async)]
pub fn engine_stop(state: tauri::State<'_, EngineState>) -> Result<(), String> {
  let mut inner = state.lock();
  if let Some(mut child) = inner.child.take() {
    // The engine may have already exited on its own.
    let _ = child.kill();
    let _ = child.wait();
  }
  inner.info = None;
  inner.workspace = None;
  Ok(())
}

/// Report the current engine status, cleaning up a child that exited.
#[tauri::command(async)]
pub fn engine_status(state: tauri::State<'_, EngineState>) -> EngineInfo {
  let mut inner = state.lock();

  if let Some(child) = inner.child.as_mut() {
    match child.try_wait() {
      Ok(None) => {
        return inner
          .info
          .clone()
          .unwrap_or_else(EngineInfo::disconnected);
      }
      Ok(Some(_)) => {
        inner.child = None;
        inner.info = None;
        inner.workspace = None;
        return EngineInfo::disconnected();
      }
      Err(_) => {
        // Can't verify the child; stop it so no private engine leaks.
        let _ = child.kill();
        let _ = child.wait();
        inner.child = None;
        inner.info = None;
        inner.workspace = None;
        return EngineInfo::disconnected();
      }
    }
  }

  inner.info.clone().unwrap_or_else(EngineInfo::disconnected)
}

fn engine_base_url() -> String {
  format!("http://{ENGINE_HOST}:{ENGINE_PORT}")
}

/// Resolve the private OpenCode binary. Never falls back to a globally
/// installed `opencode` on PATH, so the user's app can't be picked up.
fn resolve_binary(app: &tauri::AppHandle) -> Result<PathBuf, String> {
  let env_binary = std::env::var("VULCAN_OPENCODE_BIN").ok();
  let mut candidates: Vec<PathBuf> = Vec::new();

  if let Some(value) = env_binary.as_deref() {
    let value = value.trim();
    if !value.is_empty() {
      candidates.push(PathBuf::from(value));
    }
  }

  if let Ok(current_dir) = std::env::current_dir() {
    candidates.push(current_dir.join("node_modules/@opencode/cli/bin/opencode.exe"));
    candidates.push(current_dir.join("../node_modules/@opencode/cli/bin/opencode.exe"));
  }

  // A raw `target/release/app.exe` or `target/debug/app.exe` lives several
  // directories below the repo root; walk up so it can still find the CLI.
  if let Ok(current_exe) = std::env::current_exe() {
    if let Some(exe_dir) = current_exe.parent() {
      candidates.push(exe_dir.join("opencode.exe"));
      candidates.push(exe_dir.join("resources/opencode.exe"));
      let mut cursor = Some(exe_dir);
      for _ in 0..5 {
        if let Some(base) = cursor {
          candidates.push(base.join("node_modules/@opencode/cli/bin/opencode.exe"));
          cursor = base.parent();
        }
      }
    }
  }

  if let Ok(resource_dir) = app.path().resource_dir() {
    candidates.push(resource_dir.join("opencode.exe"));
  }

  for candidate in &candidates {
    if candidate.is_file() {
      return Ok(fs::canonicalize(candidate).unwrap_or_else(|_| candidate.clone()));
    }
  }

  let checked = candidates
    .iter()
    .map(|path| format!("  - {}", path.display()))
    .collect::<Vec<_>>()
    .join("\n");

  let hint = match env_binary {
    Some(value) if !value.trim().is_empty() => format!(
      "\nVULCAN_OPENCODE_BIN is set to `{}` but that file does not exist.",
      value.trim()
    ),
    _ => String::new(),
  };

  Err(format!(
    "Could not find the OpenCode engine binary. Checked:\n{checked}{hint}"
  ))
}

fn generate_password() -> String {
  let nanos = SystemTime::now()
    .duration_since(UNIX_EPOCH)
    .map(|elapsed| elapsed.as_nanos())
    .unwrap_or_default();
  format!("vulcan-{nanos:x}-{:x}", std::process::id())
}

fn spawn_engine(
  binary: &Path,
  paths: &EnginePaths,
  workspace: &Path,
  password: &str,
  log_path: &Path,
  stderr_tail: &Arc<Mutex<VecDeque<String>>>,
) -> Result<(Child, Receiver<String>), String> {
  let mut command = Command::new(binary);

  command
    .arg("serve")
    .arg("--port")
    .arg(ENGINE_PORT.to_string())
    .arg("--hostname")
    .arg(ENGINE_HOST)
    .arg("--cors")
    .arg("http://localhost:5173")
    .arg("--cors")
    .arg("http://tauri.localhost")
    .arg("--cors")
    .arg("tauri://localhost")
    .current_dir(workspace)
    .stdin(Stdio::null())
    .stdout(Stdio::piped())
    .stderr(Stdio::piped());

  for name in SCRUBBED_ENV_VARS {
    command.env_remove(name);
  }

  command
    .env("OPENCODE_CONFIG_DIR", &paths.config)
    .env("OPENCODE_DB", paths.data.join("opencode.db"))
    .env("XDG_CONFIG_HOME", &paths.config)
    .env("XDG_DATA_HOME", &paths.data)
    .env("XDG_STATE_HOME", &paths.state)
    .env("XDG_CACHE_HOME", &paths.cache)
    .env("OPENCODE_DIRECTORY", workspace)
    .env("OPENCODE_PASSWORD", password)
    // Keep the private copy from trying to update itself in place.
    .env("OPENCODE_DISABLE_AUTOUPDATE", "1");

  #[cfg(windows)]
  {
    use std::os::windows::process::CommandExt;
    // CREATE_NO_WINDOW: no console flashes for the GUI app's child process.
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    command.creation_flags(CREATE_NO_WINDOW);
  }

  let mut child = command.spawn().map_err(|error| {
    format!(
      "Failed to start the OpenCode engine from {}: {error}",
      binary.display()
    )
  })?;

  #[cfg(windows)]
  attach_kill_on_close_job(child.id());

  let stdout = child.stdout.take();
  let stderr = child.stderr.take();
  let (sender, receiver) = mpsc::channel::<String>();

  if let Some(stdout) = stdout {
    let stdout_sender = sender.clone();
    let stdout_log = log_path.to_path_buf();
    thread::spawn(move || {
      let mut log = open_log(&stdout_log);
      for line in BufReader::new(stdout).lines() {
        let Ok(line) = line else { break };
        // Forward lines while startup is being awaited; the receiver is
        // dropped once start finishes, after which the send is ignored.
        write_log_line(&mut log, &format!("[stdout] {line}"));
        let _ = stdout_sender.send(line);
      }
    });
  }

  if let Some(stderr) = stderr {
    let stderr_log = log_path.to_path_buf();
    let tail = Arc::clone(stderr_tail);
    thread::spawn(move || {
      let mut log = open_log(&stderr_log);
      for line in BufReader::new(stderr).lines() {
        let Ok(line) = line else { break };
        write_log_line(&mut log, &line);
        if let Ok(mut tail) = tail.lock() {
          if tail.len() >= STDERR_TAIL_LINES {
            tail.pop_front();
          }
          tail.push_back(line.clone());
        }
        let _ = sender.send(line);
      }
    });
  } else {
    drop(sender);
  }

  Ok((child, receiver))
}

fn wait_for_ready(
  child: &mut Child,
  receiver: &Receiver<String>,
  stderr_tail: &Arc<Mutex<VecDeque<String>>>,
  log_path: &Path,
) -> Result<(), String> {
  let deadline = Instant::now() + STARTUP_TIMEOUT;
  let mut channel_open = true;

  loop {
    if Instant::now() >= deadline {
      terminate(child);
      // Give the stderr reader a moment to drain whatever the engine wrote
      // just before it was killed.
      thread::sleep(Duration::from_millis(100));
      return Err(format!(
        "The OpenCode engine did not become ready within {} seconds. Full log: {}.{}",
        STARTUP_TIMEOUT.as_secs(),
        log_path.display(),
        stderr_suffix(stderr_tail)
      ));
    }

    if channel_open {
      match receiver.recv_timeout(Duration::from_millis(150)) {
        Ok(line) => {
          if line.to_ascii_lowercase().contains("server listening on") {
            return Ok(());
          }
        }
        Err(RecvTimeoutError::Timeout) => {}
        Err(RecvTimeoutError::Disconnected) => {
          channel_open = false;
        }
      }
    } else {
      thread::sleep(Duration::from_millis(75));
    }

    match child.try_wait() {
      Ok(Some(status)) => {
        // The pipes close on exit; let the reader thread drain the last
        // stderr lines before quoting them in the error.
        thread::sleep(Duration::from_millis(100));
        return Err(format!(
          "The OpenCode engine exited before it was ready ({status}). Full log: {}.{}",
          log_path.display(),
          stderr_suffix(stderr_tail)
        ));
      }
      Ok(None) => {}
      Err(error) => {
        terminate(child);
        return Err(format!(
          "Failed to check the OpenCode engine process: {error}"
        ));
      }
    }
  }
}

fn terminate(child: &mut Child) {
  let _ = child.kill();
  let _ = child.wait();
}

/// Windows: put the engine in a job object with KILL_ON_JOB_CLOSE so the OS
/// reaps it even if the app is force-killed or crashes, not just on a clean
/// `Drop`. The job handle is intentionally kept open for the app's lifetime.
#[cfg(windows)]
fn attach_kill_on_close_job(pid: u32) {
  use std::mem::{size_of, zeroed};
  use windows_sys::Win32::Foundation::CloseHandle;
  use windows_sys::Win32::System::JobObjects::{
    AssignProcessToJobObject, CreateJobObjectW, JobObjectExtendedLimitInformation,
    SetInformationJobObject, JOBOBJECT_EXTENDED_LIMIT_INFORMATION,
    JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE,
  };
  use windows_sys::Win32::System::Threading::{
    OpenProcess, PROCESS_SET_QUOTA, PROCESS_TERMINATE,
  };

  unsafe {
    let job = CreateJobObjectW(std::ptr::null(), std::ptr::null());
    if job.is_null() {
      return;
    }

    let mut info: JOBOBJECT_EXTENDED_LIMIT_INFORMATION = zeroed();
    info.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
    let configured = SetInformationJobObject(
      job,
      JobObjectExtendedLimitInformation,
      &info as *const _ as *const _,
      size_of::<JOBOBJECT_EXTENDED_LIMIT_INFORMATION>() as u32,
    );
    if configured == 0 {
      CloseHandle(job);
      return;
    }

    let process = OpenProcess(PROCESS_SET_QUOTA | PROCESS_TERMINATE, 0, pid);
    if process.is_null() {
      CloseHandle(job);
      return;
    }
    let _ = AssignProcessToJobObject(job, process);
    CloseHandle(process);
  }
}

fn stderr_suffix(buffer: &Arc<Mutex<VecDeque<String>>>) -> String {
  let lines = match buffer.lock() {
    Ok(tail) if !tail.is_empty() => tail.iter().cloned().collect::<Vec<_>>(),
    _ => return String::new(),
  };
  format!("\nLast stderr lines:\n{}", lines.join("\n"))
}

fn write_start_banner(log_path: &Path, binary: &Path, paths: &EnginePaths, workspace: &Path) {
  let seconds = SystemTime::now()
    .duration_since(UNIX_EPOCH)
    .map(|elapsed| elapsed.as_secs())
    .unwrap_or_default();
  let banner = format!(
    "\n--- Vulcan private engine start (unix {seconds}) ---\nbinary: {}\nengine root: {}\nworkspace: {}\nport: {ENGINE_PORT}\n",
    binary.display(),
    paths.root.display(),
    workspace.display()
  );
  if let Ok(mut file) = OpenOptions::new()
    .create(true)
    .append(true)
    .open(log_path)
  {
    let _ = file.write_all(banner.as_bytes());
  }
}

fn open_log(log_path: &Path) -> Option<File> {
  OpenOptions::new()
    .create(true)
    .append(true)
    .open(log_path)
    .ok()
}

fn write_log_line(log: &mut Option<File>, line: &str) {
  if let Some(file) = log.as_mut() {
    let _ = writeln!(file, "{line}");
    let _ = file.flush();
  }
}
