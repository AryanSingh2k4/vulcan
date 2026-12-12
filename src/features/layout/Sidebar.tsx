import {
  ChevronRight,
  CircleCheck,
  CircleX,
  Clock3,
  Inbox,
  ListFilter,
  Plus,
  Search,
  Settings2,
  UserRound,
} from "lucide-react"
import { useState } from "react"
import { VulcanMark } from "../../components/brand/VulcanMark"
import { StatusDot } from "../../components/ui/status-dot"
import { Tooltip } from "../../components/ui/tooltip"
import type { TaskStatus } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn, timeAgo } from "../../lib/utils"

function statusTone(status: TaskStatus) {
  if (status === "running") return "running" as const
  if (status === "needs_approval" || status === "needs_input") return "warning" as const
  if (status === "ready_for_review") return "brand" as const
  if (status === "done") return "success" as const
  if (status === "failed") return "danger" as const
  return "neutral" as const
}

function StatusIcon({ status }: { status: TaskStatus }) {
  if (status === "done") return <CircleCheck className="size-3.5 text-success" />
  if (status === "failed") return <CircleX className="size-3.5 text-destructive" />
  if (status === "needs_approval" || status === "needs_input")
    return <Clock3 className="size-3.5 text-warning" />
  return <StatusDot tone={statusTone(status)} pulse={status === "running"} />
}

export function Sidebar() {
  const view = useVulcanStore((state) => state.view)
  const tasks = useVulcanStore((state) => state.tasks)
  const workspaces = useVulcanStore((state) => state.workspaces)
  const needs = useVulcanStore((state) => state.needs)
  const activeTaskId = useVulcanStore((state) => state.activeTaskId)
  const openTask = useVulcanStore((state) => state.openTask)
  const setView = useVulcanStore((state) => state.setView)
  const createTask = useVulcanStore((state) => state.createTask)
  const engine = useVulcanStore((state) => state.engine)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  const grouped = workspaces
    .map((workspace) => ({
      workspace,
      tasks: tasks.filter((task) => task.workspaceId === workspace.id),
    }))
    .filter((group) => group.tasks.length > 0)

  return (
    <aside className="flex h-full w-[264px] shrink-0 flex-col overflow-hidden rounded-xl border border-border bg-sidebar">
      <div className="flex h-11 items-center justify-between px-3">
        <VulcanMark size="sm" />
        <div className="flex items-center gap-0.5">
          <Tooltip content="Search">
            <button
              aria-label="Search"
              className="grid size-7 place-items-center rounded-md text-foreground-subtlest transition-colors hover:bg-surface hover:text-foreground-subtle"
            >
              <Search className="size-3.5" />
            </button>
          </Tooltip>
          <Tooltip content="Filter">
            <button
              aria-label="Filter"
              className="grid size-7 place-items-center rounded-md text-foreground-subtlest transition-colors hover:bg-surface hover:text-foreground-subtle"
            >
              <ListFilter className="size-3.5" />
            </button>
          </Tooltip>
        </div>
      </div>

      <nav className="space-y-0.5 px-2 pt-1">
        <button
          onClick={() => createTask("Untitled task")}
          className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-ui-sm text-foreground-subtle transition-colors hover:bg-surface hover:text-foreground"
        >
          <Plus className="size-3.5" />
          <span>New task</span>
          <span className="ml-auto font-mono text-ui-2xs text-foreground-subtlest">Ctrl N</span>
        </button>

        <button
          onClick={() => setView("needs")}
          className={cn(
            "flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-ui-sm transition-colors",
            view === "needs"
              ? "bg-surface text-foreground"
              : "text-foreground-subtle hover:bg-surface hover:text-foreground",
          )}
        >
          <Inbox className="size-3.5" />
          <span>Needs you</span>
          {needs.length > 0 && (
            <span className="ml-auto rounded-full bg-tag px-1.5 py-0.5 font-mono text-ui-2xs leading-none text-foreground-subtle">
              {needs.length}
            </span>
          )}
        </button>
      </nav>

      <div className="mt-5 flex h-6 items-center justify-between px-3">
        <span className="text-ui-2xs font-medium uppercase tracking-[0.12em] text-foreground-subtlest">
          Task list
        </span>
        <span className="font-mono text-ui-2xs text-foreground-subtlest">{tasks.length}</span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {grouped.map(({ workspace, tasks: workspaceTasks }) => (
          <div key={workspace.id} className="mb-2">
            <button
              onClick={() =>
                setCollapsed((current) => ({ ...current, [workspace.id]: !current[workspace.id] }))
              }
              className="flex h-7 w-full items-center gap-1 rounded-md px-2 text-left text-ui-xs text-foreground-subtlest transition-colors hover:text-foreground-subtle"
            >
              <ChevronRight
                className={cn(
                  "size-3 transition-transform",
                  !collapsed[workspace.id] && "rotate-90",
                )}
              />
              <span className="truncate">{workspace.name}</span>
              <span className="ml-auto truncate font-mono text-ui-2xs">{workspace.branch}</span>
            </button>

            {!collapsed[workspace.id] && (
              <div className="mt-0.5 space-y-px">
                {workspaceTasks.map((task) => {
                  const active = view === "task" && task.id === activeTaskId
                  return (
                    <button
                      key={task.id}
                      onClick={() => openTask(task.id)}
                      className={cn(
                        "flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left transition-colors",
                        active ? "bg-surface" : "hover:bg-surface/60",
                      )}
                    >
                      <span className="mt-[3px] grid size-3.5 shrink-0 place-items-center">
                        <StatusIcon status={task.status} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={cn(
                            "block truncate text-ui-sm leading-5",
                            active ? "text-foreground" : "text-foreground-subtle",
                          )}
                        >
                          {task.title}
                        </span>
                        <span className="mt-0.5 flex items-center gap-1.5 text-ui-2xs leading-4 text-foreground-subtlest">
                          <span className="truncate">{task.agent}</span>
                          <span className="text-border-strong">·</span>
                          <span className="shrink-0 tabular-nums">{timeAgo(task.updatedAt)}</span>
                        </span>
                      </span>
                      {task.unread ? (
                        <span className="mt-2 size-1.5 shrink-0 rounded-full bg-info" />
                      ) : null}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="border-t border-border px-2 py-2">
        <button
          onClick={() => setView("settings")}
          className={cn(
            "flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-ui-sm transition-colors",
            view === "settings"
              ? "bg-surface text-foreground"
              : "text-foreground-subtle hover:bg-surface hover:text-foreground",
          )}
        >
          <Settings2 className="size-3.5" />
          <span>Settings</span>
        </button>

        <div className="mt-1 flex items-center gap-2 rounded-md px-2 py-1.5">
          <div className="grid size-6 place-items-center rounded-full bg-surface text-ui-2xs text-foreground-subtle">
            <UserRound className="size-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-ui-xs text-foreground-subtle">Local workspace</div>
            <div className="flex items-center gap-1 text-ui-2xs text-foreground-subtlest">
              <StatusDot
                tone={engine.connected ? "success" : "neutral"}
                pulse={!engine.connected}
                className="size-1"
              />
              {engine.connected ? "OpenCode" : "Mock engine"}
            </div>
          </div>
          <span className="font-mono text-ui-2xs text-foreground-subtlest">v0.1.0</span>
        </div>
      </div>
    </aside>
  )
}
