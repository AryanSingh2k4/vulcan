/**
 * Repository metadata for the active workspace.
 *
 * The engine's VCS API lists changed files but not the current branch, so the
 * desktop bridge reads it through git (with a `.git/HEAD` fallback). In a plain
 * browser preview there is no desktop bridge, and the header simply omits the
 * branch chip rather than inventing one.
 */
import { inTauri, invoke } from "../tauri"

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
