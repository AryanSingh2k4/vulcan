import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  CircleCheck,
  CircleX,
  Clock3,
  Inbox,
  ListFilter,
  PanelLeftClose,
  Plus,
  Puzzle,
  Search,
  Settings2,
  Sparkles,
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

function NavRow({
  icon,
  label,
  active,
  trailing,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  active?: boolean
  trailing?: React.ReactNode
  onClick?: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-ui-base transition-colors",
        active
          ? "bg-surface text-foreground"
          : "text-foreground-subtle hover:bg-surface/60 hover:text-foreground",
      )}
    >
      <span className="grid size-4 shrink-0 place-items-center">{icon}</span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {trailing}
    </button>
  )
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
      <div className="flex h-11 items-center gap-1 px-2">
        <Tooltip content="Back">
          <button
            aria-label="Back"
            className="grid size-7 place-items-center rounded-md text-foreground-subtlest/60"
            disabled
          >
            <ArrowLeft className="size-3.5" />
          </button>
        </Tooltip>
        <Tooltip content="Forward">
          <button
            aria-label="Forward"
            className="grid size-7 place-items-center rounded-md text-foreground-subtlest/60"
            disabled
          >
            <ArrowRight className="size-3.5" />
          </button>
        </Tooltip>
        <div className="ml-1 flex min-w-0 items-center gap-2">
          <VulcanMark size="sm" />
          <Tooltip content={engine.connected ? "OpenCode connected" : "Mock engine"}>
            <StatusDot
              tone={engine.connected ? "success" : "neutral"}
              pulse={!engine.connected}
              className="size-1"
            />
          </Tooltip>
        </div>
      </div>

      <nav className="space-y-0.5 px-2 pt-1">
        <NavRow
          icon={<Plus className="size-3.5" />}
          label="New task"
          trailing={<span className="font-mono text-ui-2xs text-foreground-subtlest">Ctrl N</span>}
          onClick={() => createTask("Untitled task")}
        />
        <NavRow
          icon={<Sparkles className="size-3.5" />}
          label="Automations"
          trailing={<span className="rounded bg-tag px-1 py-0.5 text-ui-2xs text-foreground-subtlest">Soon</span>}
        />
        <NavRow
          icon={<Puzzle className="size-3.5" />}
          label="Plugins"
          trailing={<span className="rounded bg-tag px-1 py-0.5 text-ui-2xs text-foreground-subtlest">Soon</span>}
        />
        <NavRow
          icon={<Inbox className="size-3.5" />}
          label="Needs you"
          active={view === "needs"}
          trailing={
            needs.length > 0 ? (
              <span className="rounded-full bg-tag px-1.5 py-0.5 font-mono text-ui-2xs leading-none text-foreground-subtle">
                {needs.length}
              </span>
            ) : null
          }
          onClick={() => setView("needs")}
        />
      </nav>

      <div className="mt-5 flex h-6 items-center justify-between px-3">
        <span className="text-ui-sm font-medium text-foreground">Task list</span>
        <div className="flex items-center gap-0.5">
          <Tooltip content="Search tasks">
            <button
              aria-label="Search tasks"
              className="grid size-6 place-items-center rounded text-foreground-subtlest hover:bg-surface hover:text-foreground-subtle"
            >
              <Search className="size-3" />
            </button>
          </Tooltip>
          <Tooltip content="Filter tasks">
            <button
              aria-label="Filter tasks"
              className="grid size-6 place-items-center rounded text-foreground-subtlest hover:bg-surface hover:text-foreground-subtle"
            >
              <ListFilter className="size-3" />
            </button>
          </Tooltip>
        </div>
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
                        "flex h-8 w-full items-center gap-2 rounded-md px-2 text-left transition-colors",
                        active ? "bg-surface" : "hover:bg-surface/50",
                      )}
                    >
                      <span className="grid size-3.5 shrink-0 place-items-center">
                        <StatusIcon status={task.status} />
                      </span>
                      <span
                        className={cn(
                          "min-w-0 flex-1 truncate text-ui-base",
                          active ? "text-foreground" : "text-foreground-subtle",
                        )}
                      >
                        {task.title}
                      </span>
                      {task.unread ? (
                        <span className="size-1.5 shrink-0 rounded-full bg-info" />
                      ) : (
                        <span className="shrink-0 text-ui-2xs tabular-nums text-foreground-subtlest">
                          {timeAgo(task.updatedAt)}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        ))}

        {grouped.length === 0 && (
          <div className="px-2 py-8 text-center">
            <p className="text-ui-sm text-foreground-subtle">No tasks yet</p>
            <p className="mt-1 text-ui-xs text-foreground-subtlest">
              New tasks will appear here.
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 px-2 py-2">
        <div className="grid size-7 shrink-0 place-items-center rounded-full bg-surface text-ui-xs font-medium text-foreground-subtle">
          AS
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-ui-sm text-foreground">Aryan Singh</div>
          <div className="truncate text-ui-2xs text-foreground-subtlest">Local workspace</div>
        </div>
        <Tooltip content="Settings">
          <button
            aria-label="Settings"
            onClick={() => setView("settings")}
            className={cn(
              "grid size-7 place-items-center rounded-md transition-colors hover:bg-surface hover:text-foreground",
              view === "settings" ? "bg-surface text-foreground" : "text-foreground-subtlest",
            )}
          >
            <Settings2 className="size-3.5" />
          </button>
        </Tooltip>
        <Tooltip content="Collapse sidebar">
          <button
            aria-label="Collapse sidebar"
            className="grid size-7 place-items-center rounded-md text-foreground-subtlest transition-colors hover:bg-surface hover:text-foreground"
          >
            <PanelLeftClose className="size-3.5" />
          </button>
        </Tooltip>
      </div>
    </aside>
  )
}
