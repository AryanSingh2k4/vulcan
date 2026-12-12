use tauri_plugin_sql::{Migration, MigrationKind};

use serde::Serialize;
use std::net::{SocketAddr, TcpStream};
use std::time::Duration;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct EngineStatus {
  connected: bool,
  mode: String,
  version: Option<String>,
  base_url: Option<String>,
}

#[tauri::command]
fn engine_status() -> EngineStatus {
  let base_url = std::env::var("VULCAN_OPENCODE_URL")
    .unwrap_or_else(|_| "http://127.0.0.1:4096".to_string());
  let port = base_url
    .rsplit(':')
    .next()
    .and_then(|value| value.trim_end_matches('/').parse::<u16>().ok())
    .unwrap_or(4096);

  let address = SocketAddr::from(([127, 0, 0, 1], port));
  let connected = TcpStream::connect_timeout(&address, Duration::from_millis(350)).is_ok();

  EngineStatus {
    connected,
    mode: if connected {
      "opencode".to_string()
    } else {
      "mock".to_string()
    },
    version: None,
    base_url: Some(base_url),
  }
}

#[tauri::command]
fn app_version() -> String {
  env!("CARGO_PKG_VERSION").to_string()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  let migrations = vec![Migration {
    version: 1,
    description: "create vulcan local state",
    sql: "
      CREATE TABLE IF NOT EXISTS needs (
        id TEXT PRIMARY KEY,
        task_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        title TEXT NOT NULL,
        detail TEXT,
        created_at TEXT NOT NULL,
        dismissed INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS task_preferences (
        task_id TEXT PRIMARY KEY,
        pinned INTEGER NOT NULL DEFAULT 0,
        archived INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS review_comments (
        id TEXT PRIMARY KEY,
        task_id TEXT NOT NULL,
        path TEXT NOT NULL,
        line INTEGER,
        body TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    ",
    kind: MigrationKind::Up,
  }];

  tauri::Builder::default()
    .plugin(
      tauri_plugin_sql::Builder::default()
        .add_migrations("sqlite:vulcan.db", migrations)
        .build(),
    )
    .invoke_handler(tauri::generate_handler![engine_status, app_version])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
