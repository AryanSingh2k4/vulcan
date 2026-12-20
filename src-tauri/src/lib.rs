mod browser;
mod engine;
mod files;
mod git;

use tauri_plugin_sql::{Migration, MigrationKind};

#[tauri::command]
fn app_version() -> String {
  env!("CARGO_PKG_VERSION").to_string()
}

/// OS account name for the sidebar profile row.
#[tauri::command]
fn current_user_name() -> String {
  let raw = std::env::var("USERNAME")
    .or_else(|_| std::env::var("USER"))
    .unwrap_or_else(|_| "User".to_string());
  let trimmed = raw.trim();
  if trimmed.is_empty() {
    "User".to_string()
  } else {
    trimmed.to_string()
  }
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
    .plugin(tauri_plugin_dialog::init())
    .plugin(tauri_plugin_opener::init())
    .plugin(tauri_plugin_notification::init())
    .plugin(
      tauri_plugin_sql::Builder::default()
        .add_migrations("sqlite:vulcan.db", migrations)
        .build(),
    )
    .manage(engine::EngineState::default())
    .invoke_handler(tauri::generate_handler![
      engine::engine_start,
      engine::engine_stop,
      engine::engine_status,
      engine::workspace_git_info,
      git::git_commit,
      git::git_revert_file,
      git::git_stage_file,
      git::git_unstage_file,
      git::git_checkout_branch,
      git::git_create_branch,
      files::read_text_file,
      files::write_text_file,
      browser::browser_show,
      browser::browser_set_bounds,
      browser::browser_hide,
      browser::browser_close,
      app_version,
      current_user_name
    ])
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
