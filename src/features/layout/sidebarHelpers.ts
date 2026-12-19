import type { Task, TaskStatus, Workspace } from "../../lib/data/types"

export interface SidebarTaskGroup {
  workspace: Workspace
  tasks: Task[]
}

/** Statuses that need the user before the task can continue. */
export function needsAttentionStatus(status: TaskStatus): boolean {
  return status === "needs_approval" || status === "needs_input"
}

/**
 * Compact age label for sidebar task rows, e.g. "now", "12m", "5h", "20d".
 * Returns an empty string when the timestamp cannot be parsed.
 */
export function compactTimeAgo(iso: string, now = Date.now()): string {
  const timestamp = new Date(iso).getTime()
  if (!Number.isFinite(timestamp)) return ""
  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000))
  if (seconds < 60) return "now"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h`
  return `${Math.floor(hours / 24)}d`
}

/** Filter the sidebar task list by free-text query and the attention toggle. */
export function filterSidebarTasks(
  tasks: readonly Task[],
  options: { query: string; attentionOnly: boolean },
): Task[] {
  const needle = options.query.trim().toLowerCase()
  return tasks.filter((task) => {
    if (options.attentionOnly && !needsAttentionStatus(task.status)) return false
    if (!needle) return true
    return `${task.title} ${task.agent} ${task.model}`.toLowerCase().includes(needle)
  })
}

/**
 * Group tasks by their workspace, preserving workspace order. Tasks whose
 * workspace row has not been hydrated yet still appear under a fallback group
 * built from their directory.
 */
export function groupTasksByWorkspace(
  tasks: readonly Task[],
  workspaces: readonly Workspace[],
): SidebarTaskGroup[] {
  const grouped: SidebarTaskGroup[] = []
  for (const workspace of workspaces) {
    const workspaceTasks = tasks.filter((task) => task.workspaceId === workspace.id)
    if (workspaceTasks.length > 0) grouped.push({ workspace, tasks: workspaceTasks })
  }

  const workspaceIds = new Set(workspaces.map((workspace) => workspace.id))
  const orphanGroups = new Map<string, SidebarTaskGroup>()
  for (const task of tasks) {
    if (workspaceIds.has(task.workspaceId)) continue
    const existing = orphanGroups.get(task.workspaceId)
    if (existing) {
      existing.tasks.push(task)
      continue
    }
    const folderName = (task.directory ?? "").split(/[\\/]/).filter(Boolean).pop()
    orphanGroups.set(task.workspaceId, {
      workspace: {
        id: task.workspaceId,
        name: folderName || "Workspace",
        path: task.directory ?? "",
        branch: "",
        dirty: false,
        worktree: task.worktree,
      },
      tasks: [task],
    })
  }
  grouped.push(...orphanGroups.values())
  return grouped
}
