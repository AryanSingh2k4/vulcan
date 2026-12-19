/**
 * Repository metadata and actions for the active workspace.
 *
 * The engine's VCS API lists changed files but not the current branch, and it
 * has no stage/revert/commit endpoint. The desktop bridge handles both through
 * git (with a `.git/HEAD` fallback for branch info). In a plain browser preview
 * there is no desktop bridge, and callers surface an explicit error instead of
 * inventing state.
 */
import { inTauri, invoke } from "../tauri"
import type { GitCommitInfo } from "../data/types"

export interface WorkspaceGitInfo {
  isRepository: boolean
  branch: string
  dirty: boolean
  changedFiles: number
}

export async function workspaceGitInfo(path: string): Promise<WorkspaceGitInfo | null> {
  if (!inTauri() || !path.trim()) return null
  try {
    return await invoke<WorkspaceGitInfo>("workspace_git_info", { path })
  } catch {
    return null
  }
}

export async function gitCommit(
  workspace: string,
  message: string,
  files?: string[],
): Promise<GitCommitInfo> {
  if (!inTauri()) throw new Error("Committing is only available in the desktop app.")
  return invoke<GitCommitInfo>("git_commit", {
    workspace,
    message,
    files: files && files.length > 0 ? files : null,
  })
}

export async function gitRevertFile(workspace: string, file: string): Promise<void> {
  if (!inTauri()) throw new Error("Reverting files is only available in the desktop app.")
  await invoke<void>("git_revert_file", { workspace, file })
}

export async function gitStageFile(workspace: string, file: string): Promise<void> {
  if (!inTauri()) throw new Error("Staging files is only available in the desktop app.")
  await invoke<void>("git_stage_file", { workspace, file })
}

export async function gitUnstageFile(workspace: string, file: string): Promise<void> {
  if (!inTauri()) throw new Error("Unstaging files is only available in the desktop app.")
  await invoke<void>("git_unstage_file", { workspace, file })
}

export async function gitCheckoutBranch(
  workspace: string,
  branch: string,
): Promise<WorkspaceGitInfo> {
  if (!inTauri()) throw new Error("Switching branches is only available in the desktop app.")
  return invoke<WorkspaceGitInfo>("git_checkout_branch", { workspace, branch })
}

export async function gitCreateBranch(
  workspace: string,
  name: string,
  from?: string,
): Promise<WorkspaceGitInfo> {
  if (!inTauri()) throw new Error("Creating branches is only available in the desktop app.")
  return invoke<WorkspaceGitInfo>("git_create_branch", {
    workspace,
    name,
    from: from?.trim() ? from.trim() : null,
  })
}
