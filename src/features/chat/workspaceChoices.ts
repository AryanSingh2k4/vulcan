import type { Workspace } from "../../lib/data/types"

export interface WorkspaceChoice {
  id: string
  name: string
  path: string
  /** True for the folder the engine is currently serving. */
  current: boolean
}

function normalizeWorkspacePath(value: string): string {
  return value
    .trim()
    .replace(/[\\/]+$/, "")
    .replace(/\\/g, "/")
    .toLowerCase()
}

/** Compare two folders tolerating separators, trailing slashes and case. */
export function sameWorkspacePath(left: string, right: string): boolean {
  const a = normalizeWorkspacePath(left)
  if (!a) return false
  return a === normalizeWorkspacePath(right)
}

/** Last path segment, used when a folder has no hydrated workspace name. */
export function workspaceBaseName(path: string): string {
  const parts = path.split(/[\\/]/).filter(Boolean)
  return parts[parts.length - 1] ?? ""
}

/**
 * Turn the store's real workspaces plus the active engine folder into folder
 * choices for the new-chat picker. The current folder is always represented
 * once and listed first; duplicates and empty paths are dropped.
 */
export function workspaceChoices(
  workspaces: readonly Workspace[],
  currentPath: string,
): WorkspaceChoice[] {
  const choices: WorkspaceChoice[] = []
  const seen = new Set<string>()
  for (const workspace of workspaces) {
    const path = workspace.path.trim()
    const key = normalizeWorkspacePath(path)
    if (!path || !key || seen.has(key)) continue
    seen.add(key)
    choices.push({
      id: workspace.id,
      name: workspace.name.trim() || workspaceBaseName(path) || path,
      path,
      current: sameWorkspacePath(path, currentPath),
    })
  }

  const activePath = currentPath.trim()
  const activeKey = normalizeWorkspacePath(activePath)
  if (activePath && activeKey && !seen.has(activeKey)) {
    choices.unshift({
      id: `current:${activeKey}`,
      name: workspaceBaseName(activePath) || activePath,
      path: activePath,
      current: true,
    })
  }
  return choices
}

/** Other known folders the user can switch to, excluding the current one. */
export function recentWorkspaceChoices(
  workspaces: readonly Workspace[],
  currentPath: string,
): WorkspaceChoice[] {
  return workspaceChoices(workspaces, currentPath).filter((choice) => !choice.current)
}
