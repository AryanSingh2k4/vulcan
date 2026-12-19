//! Local text-file helpers for session export/import dialogs.
//!
//! Paths always come from the native save/open dialog owned by the user, so
//! the renderer only ever writes or reads a file the user explicitly chose.

use std::fs;
use std::path::PathBuf;

/// Upper bound for imported session JSON files (25 MiB).
const MAX_READ_BYTES: u64 = 25 * 1024 * 1024;

#[tauri::command(async)]
pub fn read_text_file(path: String) -> Result<String, String> {
  let trimmed = path.trim();
  if trimmed.is_empty() {
    return Err("A file path is required.".to_string());
  }
  let file = PathBuf::from(trimmed);
  let metadata = fs::metadata(&file)
    .map_err(|error| format!("Could not open {}: {error}", file.display()))?;
  if !metadata.is_file() {
    return Err(format!("Not a file: {}", file.display()));
  }
  if metadata.len() > MAX_READ_BYTES {
    return Err("The selected file is too large to import (25 MB limit).".to_string());
  }
  let bytes =
    fs::read(&file).map_err(|error| format!("Could not read {}: {error}", file.display()))?;
  String::from_utf8(bytes)
    .map_err(|_| "The selected file is not valid UTF-8 text.".to_string())
}

#[tauri::command(async)]
pub fn write_text_file(path: String, content: String) -> Result<(), String> {
  let trimmed = path.trim();
  if trimmed.is_empty() {
    return Err("A file path is required.".to_string());
  }
  let file = PathBuf::from(trimmed);
  if let Some(parent) = file.parent() {
    if !parent.as_os_str().is_empty() {
      fs::create_dir_all(parent)
        .map_err(|error| format!("Could not create {}: {error}", parent.display()))?;
    }
  }
  fs::write(&file, content)
    .map_err(|error| format!("Could not write {}: {error}", file.display()))
}
