//! Embedded browser pane backed by a native child webview.
//!
//! The renderer reports the content area's bounds in logical (CSS) pixels and
//! the native webview is positioned over that rectangle. Unlike an iframe this
//! renders pages that send `X-Frame-Options: DENY`, which is what a real
//! browser pane needs. In a plain browser preview the renderer keeps its iframe
//! fallback, so `npm run dev` still works.

use tauri::webview::{Webview, WebviewBuilder};
use tauri::{LogicalPosition, LogicalSize, Manager, WebviewUrl};

/// Stable label so every navigation reuses one webview instead of stacking
/// new ones on top of each other.
const LABEL: &str = "vulcan-browser";

fn describe(error: impl std::fmt::Display) -> String {
  error.to_string()
}

fn parse_url(url: &str) -> Result<tauri::Url, String> {
  let parsed =
    tauri::Url::parse(url.trim()).map_err(|error| format!("Invalid browser URL: {error}"))?;
  match parsed.scheme() {
    "http" | "https" => Ok(parsed),
    other => Err(format!(
      "The embedded browser only supports http and https URLs, not `{other}`."
    )),
  }
}

fn bounds(x: f64, y: f64, width: f64, height: f64) -> (LogicalPosition<f64>, LogicalSize<f64>) {
  (
    LogicalPosition::new(x.max(0.0), y.max(0.0)),
    LogicalSize::new(width.max(1.0), height.max(1.0)),
  )
}

fn existing(app: &tauri::AppHandle) -> Option<Webview> {
  app.get_webview(LABEL)
}

/// Create the child webview or navigate the existing one to `url`.
#[tauri::command]
pub async fn browser_show(
  app: tauri::AppHandle,
  url: String,
  x: f64,
  y: f64,
  width: f64,
  height: f64,
) -> Result<(), String> {
  let target = parse_url(&url)?;
  let (position, size) = bounds(x, y, width, height);

  if let Some(view) = existing(&app) {
    view.set_position(position).map_err(describe)?;
    view.set_size(size).map_err(describe)?;
    view.navigate(target).map_err(describe)?;
    view.show().map_err(describe)?;
    return Ok(());
  }

  let window = app
    .get_window("main")
    .ok_or_else(|| "The main Vulcan window is not available.".to_string())?;

  window
    .add_child(
      WebviewBuilder::new(LABEL, WebviewUrl::External(target))
        // Keyboard focus belongs to the page only after the user clicks into
        // it, so the address bar keeps working while the pane opens.
        .focused(false)
        .zoom_hotkeys_enabled(true),
      position,
      size,
    )
    .map_err(describe)?;
  Ok(())
}

/// Move/resize the child webview as the side pane is resized.
#[tauri::command]
pub async fn browser_set_bounds(
  app: tauri::AppHandle,
  x: f64,
  y: f64,
  width: f64,
  height: f64,
) -> Result<(), String> {
  let Some(view) = existing(&app) else {
    return Ok(());
  };
  let (position, size) = bounds(x, y, width, height);
  view.set_position(position).map_err(describe)?;
  view.set_size(size).map_err(describe)?;
  Ok(())
}

/// Hide the child webview when the browser tab is not showing. The page keeps
/// its state, so switching back is instant.
#[tauri::command]
pub async fn browser_hide(app: tauri::AppHandle) -> Result<(), String> {
  if let Some(view) = existing(&app) {
    view.hide().map_err(describe)?;
  }
  Ok(())
}

/// Destroy the child webview. Used when the side pane closes so no hidden
/// browser process keeps running.
#[tauri::command]
pub async fn browser_close(app: tauri::AppHandle) -> Result<(), String> {
  if let Some(view) = existing(&app) {
    view.close().map_err(describe)?;
  }
  Ok(())
}
