//! Git actions for the review surface.
//!
//! OpenCode's VCS API lists changed files and patches but does not stage,
//! revert or commit, so these commands drive the local `git` CLI inside the
//! active workspace. Every path is validated to stay inside the workspace, and
//! commands run off the UI thread because they are `async` Tauri commands.

use serde::Serialize;
use std::path::{Component, Path, PathBuf};
use std::process::Command;

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GitCommitResult {
  pub hash: String,
  pub message: String,
}

fn workspace_dir(workspace: &str) -> Result<PathBuf, String> {
  let trimmed = workspace.trim();
  if trimmed.is_empty() {
    return Err("No workspace folder is open.".to_string());
  }
  let path = PathBuf::from(trimmed);
  if !path.is_dir() {
    return Err(format!("Workspace folder not found: {}", path.display()));
  }
  Ok(path)
}

/// Rejects absolute paths and `..` segments so a renderer can never point git
/// at a file outside the workspace.
fn validate_relative(file: &str) -> Result<String, String> {
  let trimmed = file.trim();
  if trimmed.is_empty() {
    return Err("A file path is required.".to_string());
  }
  let path = Path::new(trimmed);
  if path.is_absolute() {
    return Err(format!("Path must be relative to the workspace: {trimmed}"));
  }
  for component in path.components() {
    match component {
      Component::Normal(_) | Component::CurDir => {}
      _ => return Err(format!("Path must stay inside the workspace: {trimmed}")),
    }
  }
  Ok(trimmed.replace('\\', "/"))
}

fn run_git(workspace: &Path, args: &[&str]) -> Result<String, String> {
  let mut command = Command::new("git");
  command.arg("-C").arg(workspace).args(args);
  #[cfg(windows)]
  command.creation_flags(CREATE_NO_WINDOW);

  let output = command
    .output()
    .map_err(|error| format!("Could not run git: {error}"))?;

  if !output.status.success() {
    let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
    let stdout = String::from_utf8_lossy(&output.stdout).trim().to_string();
    let message = if !stderr.is_empty() {
      stderr
    } else if !stdout.is_empty() {
      stdout
    } else {
      format!("git {} failed", args.join(" "))
    };
    return Err(message);
  }
  Ok(String::from_utf8_lossy(&output.stdout).to_string())
}

fn git_ok(workspace: &Path, args: &[&str]) -> bool {
  let mut command = Command::new("git");
  command.arg("-C").arg(workspace).args(args);
  #[cfg(windows)]
  command.creation_flags(CREATE_NO_WINDOW);
  command
    .stdout(std::process::Stdio::null())
    .stderr(std::process::Stdio::null())
    .status()
    .map(|status| status.success())
    .unwrap_or(false)
}

fn has_head(workspace: &Path) -> bool {
  git_ok(workspace, &["rev-parse", "--verify", "HEAD"])
}

fn in_head(workspace: &Path, file: &str) -> bool {
  git_ok(workspace, &["cat-file", "-e", &format!("HEAD:{file}")])
}

fn in_index(workspace: &Path, file: &str) -> bool {
  git_ok(workspace, &["ls-files", "--error-unmatch", "--", file])
}

/// Stage files (or everything) and commit them.
#[tauri::command(async)]
pub fn git_commit(
  workspace: String,
  message: String,
  files: Option<Vec<String>>,
) -> Result<GitCommitResult, String> {
  let dir = workspace_dir(&workspace)?;
  let message = message.trim().to_string();
  if message.is_empty() {
    return Err("Write a commit message first.".to_string());
  }

  match files.as_ref().filter(|list| !list.is_empty()) {
    Some(list) => {
      let mut paths = Vec::with_capacity(list.len());
      for file in list {
        paths.push(validate_relative(file)?);
      }
      let mut args: Vec<&str> = vec!["add", "-A", "--"];
      for path in &paths {
        args.push(path);
      }
      run_git(&dir, &args)?;
    }
    None => {
      run_git(&dir, &["add", "-A"])?;
    }
  }

  // `git diff --cached --quiet` exits 0 when nothing is staged.
  if git_ok(&dir, &["diff", "--cached", "--quiet"]) {
    return Err("There are no staged changes to commit.".to_string());
  }

  run_git(&dir, &["commit", "-m", &message])?;
  let hash = run_git(&dir, &["rev-parse", "--short", "HEAD"])
    .map(|value| value.trim().to_string())
    .unwrap_or_default();

  Ok(GitCommitResult { hash, message })
}

/// Restore one tracked file to HEAD, or delete it if it is a new untracked file.
#[tauri::command(async)]
pub fn git_revert_file(workspace: String, file: String) -> Result<(), String> {
  let dir = workspace_dir(&workspace)?;
  let file = validate_relative(&file)?;

  if in_head(&dir, &file) {
    return run_git(
      &dir,
      &["restore", "--source=HEAD", "--staged", "--worktree", "--", &file],
    )
    .map(|_| ());
  }

  if in_index(&dir, &file) {
    run_git(&dir, &["rm", "--cached", "--force", "--quiet", "--", &file])?;
  }

  let target = dir.join(&file);
  if target.is_file() {
    std::fs::remove_file(&target)
      .map_err(|error| format!("Could not remove {}: {error}", target.display()))?;
  } else if target.is_dir() {
    std::fs::remove_dir_all(&target)
      .map_err(|error| format!("Could not remove {}: {error}", target.display()))?;
  }
  Ok(())
}

/// Stage a single file.
#[tauri::command(async)]
pub fn git_stage_file(workspace: String, file: String) -> Result<(), String> {
  let dir = workspace_dir(&workspace)?;
  let file = validate_relative(&file)?;
  run_git(&dir, &["add", "-A", "--", &file]).map(|_| ())
}

/// Unstage a single file while keeping its working-tree edits.
#[tauri::command(async)]
pub fn git_unstage_file(workspace: String, file: String) -> Result<(), String> {
  let dir = workspace_dir(&workspace)?;
  let file = validate_relative(&file)?;
  if has_head(&dir) {
    run_git(&dir, &["reset", "--quiet", "HEAD", "--", &file]).map(|_| ())
  } else {
    run_git(&dir, &["rm", "--cached", "--force", "--quiet", "--", &file]).map(|_| ())
  }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GitBranchResult {
  pub branch: String,
  pub dirty: bool,
}

fn branch_state(workspace: &Path) -> GitBranchResult {
  let branch = run_git(workspace, &["symbolic-ref", "--short", "HEAD"])
    .or_else(|_| run_git(workspace, &["rev-parse", "--abbrev-ref", "HEAD"]))
    .unwrap_or_default();
  let dirty = !run_git(workspace, &["--no-optional-locks", "status", "--porcelain"])
    .unwrap_or_default()
    .trim()
    .is_empty();
  GitBranchResult { branch, dirty }
}

fn validate_branch_name(name: &str) -> Result<String, String> {
  let trimmed = name.trim();
  if trimmed.is_empty() {
    return Err("Enter a branch name.".to_string());
  }
  if trimmed.starts_with('-')
    || trimmed.contains("..")
    || trimmed.contains(' ')
    || trimmed.contains('\t')
    || trimmed.contains('\n')
    || trimmed.contains('\\')
  {
    return Err(format!("Invalid branch name: {trimmed}"));
  }
  Ok(trimmed.to_string())
}

/// Switch the workspace to an existing branch.
#[tauri::command(async)]
pub fn git_checkout_branch(workspace: String, branch: String) -> Result<GitBranchResult, String> {
  let dir = workspace_dir(&workspace)?;
  let branch = validate_branch_name(&branch)?;
  run_git(&dir, &["checkout", &branch])?;
  Ok(branch_state(&dir))
}

/// Create a new branch from an optional base ref and switch to it.
#[tauri::command(async)]
pub fn git_create_branch(
  workspace: String,
  name: String,
  from: Option<String>,
) -> Result<GitBranchResult, String> {
  let dir = workspace_dir(&workspace)?;
  let name = validate_branch_name(&name)?;
  let base = match from.as_deref().map(str::trim).filter(|value| !value.is_empty()) {
    Some(value) => Some(validate_branch_name(value)?),
    None => None,
  };
  match base {
    Some(base) => {
      run_git(&dir, &["checkout", "-b", &name, &base])?;
    }
    None => {
      run_git(&dir, &["checkout", "-b", &name])?;
    }
  }
  Ok(branch_state(&dir))
}
