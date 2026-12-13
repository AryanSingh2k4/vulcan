import {
  ChevronRight,
  CircleCheck,
  Clock3,
  Folder,
  Inbox,
  ListFilter,
  LoaderCircle,
  MessageCirclePlus,
  Puzzle,
  Search,
  Settings2,
  Sparkles,
} from "lucide-react"
import { useState } from "react"
import { Tooltip } from "../../components/ui/tooltip"
import type { Task, TaskStatus } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn, timeAgo } from "../../lib/utils"

function TaskIndicator({ status }: { status: TaskStatus }) {
  if (status === "running") {
    return <LoaderCircle className="size-4 animate-spin text-foreground-subtle" />
  }
  if (status === "needs_approval" || status === "needs_input") {
    return <Clock3 className="size-3.5 text-warning" />
  }
  if (status === "done" || status === "ready_for_review") {
    return <CircleCheck className="size-3.5 text-success" />
  }
  if (status === "failed") {
    return <span className="size-1.5 rounded-full bg-destructive" />
  }
  return null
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
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-8 w-full shrink-0 items-center justify-start gap-2 rounded-lg px-2.5 text-ui-base text-foreground transition-colors",
        active ? "bg-selected" : "hover:bg-hover",
      )}
    >
      <span className="flex size-4 shrink-0 items-center justify-center">{icon}</span>
      <span className="min-w-0 flex-1 truncate text-left">{label}</span>
      {trailing}
    </button>
  )
}

function ProjectRow({
  name,
  branch,
  collapsed,
  onToggle,
  children,
}: {
  name: string
  branch?: string
  collapsed: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  return (
    <section className="min-w-0">
      <div className="group/project mx-2 flex h-8 min-w-0 items-center gap-1 rounded-lg pr-1 hover:bg-surface-hover">
        <button
          type="button"
          onClick={onToggle}
          className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-lg pl-2.5 pr-1 text-left text-foreground"
        >
          <span className="flex size-4 shrink-0 items-center justify-center">
            <Folder className="size-4 text-foreground-subtle" />
          </span>
          <span className="flex min-w-0 items-baseline gap-2">
            <span className="truncate text-ui-base text-foreground-subtle">{name}</span>
            {branch ? (
              <span className="max-w-24 truncate font-mono text-ui-sm text-foreground-subtlest">
                {branch}
              </span>
            ) : null}
          </span>
          <ChevronRight
            className={cn(
              "ml-auto size-3.5 shrink-0 text-foreground-subtlest opacity-0 transition-[transform,opacity] group-hover/project:opacity-100",
              !collapsed && "rotate-90",
            )}
          />
        </button>
      </div>
      {!collapsed ? <div className="px-2 pt-0.5">{children}</div> : null}
    </section>
  )
}

function TaskRow({
  task,
  active,
  onSelect,
}: {
  task: Task
  active: boolean
  onSelect: () => void
}) {
  return (
    <div className="py-px">
      <button
        type="button"
        onClick={onSelect}
        className={cn(
          "group/task flex h-8 w-full cursor-pointer items-center gap-2 rounded-lg py-1 pl-2.5 pr-1 text-left transition-colors",
          active ? "bg-selected" : "hover:bg-surface-hover",
        )}
      >
        <span className="relative flex size-4 shrink-0 items-center justify-center">
          <TaskIndicator status={task.status} />
        </span>
        <span className="min-w-0 flex-1 truncate text-ui-base text-foreground">{task.title}</span>
        {task.unread ? (
          <span className="size-[7px] shrink-0 rounded-full bg-icon-blue" />
        ) : (
          <span className="mr-0.5 shrink-0 text-ui-sm text-foreground-subtle">
            {timeAgo(task.updatedAt)}
          </span>
        )}
      </button>
    </div>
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
  const openWorkspace = useVulcanStore((state) => state.openWorkspace)
  const workspacePath = useVulcanStore((state) => state.workspacePath)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [attentionOnly, setAttentionOnly] = useState(false)

  const needle = query.trim().toLowerCase()
  const visibleTasks = tasks.filter((task) => {
    if (attentionOnly && task.status !== "needs_approval" && task.status !== "needs_input") {
      return false
    }
    if (!needle) return true
    return `${task.title} ${task.agent} ${task.model}`.toLowerCase().includes(needle)
  })

  const grouped = workspaces
    .map((workspace) => ({
      workspace,
      tasks: visibleTasks.filter((task) => task.workspaceId === workspace.id),
    }))
    .filter((group) => group.tasks.length > 0)

  const activeTask = tasks.find((task) => task.id === activeTaskId)
  const activeWorkspace =
    workspaces.find((workspace) => workspace.id === activeTask?.workspaceId) ??
    workspaces.find((workspace) => workspace.path === workspacePath) ??
    workspaces[0]

  return (
    <aside className="flex h-full min-h-0 select-none flex-col overflow-hidden bg-sidebar">
      <div className="h-12 shrink-0" />

      <div className="relative flex min-h-0 flex-1 flex-col">
        <nav className="flex flex-col gap-1 px-2 py-3">
          <div
            role="group"
            className="group inline-flex h-8 w-full shrink-0 cursor-pointer items-center justify-stretch gap-2 overflow-hidden rounded-lg px-2.5 hover:bg-surface-hover"
          >
            <button
              type="button"
              onClick={() => createTask("Untitled task")}
              className="flex min-w-0 flex-1 items-center gap-2 text-ui-base text-foreground"
            >
              <MessageCirclePlus className="size-4 shrink-0" />
              <span className="truncate text-left">New task</span>
            </button>
            <span className="ml-auto shrink-0 text-ui-xs font-normal text-foreground-subtlest">
              Ctrl+N
            </span>
          </div>

          <NavRow
            icon={<Sparkles className="size-4" />}
            label="Automations"
            trailing={
              <span className="shrink-0 rounded bg-tag px-1 py-0.5 text-ui-2xs text-foreground-subtle">
                Soon
              </span>
            }
          />
          <NavRow
            icon={<Puzzle className="size-4" />}
            label="Plugins"
            trailing={
              <span className="shrink-0 rounded bg-tag px-1 py-0.5 text-ui-2xs text-foreground-subtle">
                Soon
              </span>
            }
          />
          <NavRow
            icon={<Inbox className="size-4" />}
            label="Needs you"
            active={view === "needs"}
            trailing={
              needs.length > 0 ? (
                <span className="inline-flex h-4 shrink-0 items-center rounded-sm bg-tag px-1 text-ui-xs font-medium tabular-nums text-foreground-subtle">
                  {needs.length}
                </span>
              ) : null
            }
            onClick={() => setView("needs")}
          />
        </nav>

        <div className="flex min-h-0 flex-1 flex-col border-t border-border/50 pt-3">
          <div className="flex min-w-0 shrink-0 items-center gap-1 px-2 pb-2">
            <span className="min-w-0 flex-1 truncate px-2.5 text-ui-base font-medium text-foreground-subtle">
              Task list
            </span>
            <Tooltip content="Search tasks · Ctrl+K">
              <button
                type="button"
                aria-label="Search tasks"
                aria-expanded={searchOpen}
                onClick={() => {
                  setSearchOpen((open) => !open)
                  if (searchOpen) setQuery("")
                }}
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-md text-foreground-subtle hover:bg-hover hover:text-foreground",
                  searchOpen && "bg-selected text-foreground",
                )}
              >
                <Search className="size-3.5" />
              </button>
            </Tooltip>
            <Tooltip content={attentionOnly ? "Show all tasks" : "Show tasks that need you"}>
              <button
                type="button"
                aria-label={attentionOnly ? "Show all tasks" : "Show tasks that need you"}
                aria-pressed={attentionOnly}
                onClick={() => setAttentionOnly((value) => !value)}
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-md text-foreground-subtle hover:bg-hover hover:text-foreground",
                  attentionOnly && "bg-selected text-foreground",
                )}
              >
                <ListFilter className="size-3.5" />
              </button>
            </Tooltip>
          </div>

          {searchOpen ? (
            <div className="px-2 pb-2">
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-foreground-subtlest"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search tasks"
                  aria-label="Search tasks"
                  autoFocus
                  spellCheck={false}
                  className="h-7 w-full rounded-lg border border-border bg-background pl-7 pr-2 text-ui-sm text-foreground outline-none placeholder:text-foreground-subtlest focus:border-border-strong"
                />
              </div>
            </div>
          ) : null}

          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
            <div className="flex flex-col gap-3 pb-3">
              {grouped.map(({ workspace, tasks: workspaceTasks }) => (
                <ProjectRow
                  key={workspace.id}
                  name={workspace.name}
                  branch={workspace.branch}
                  collapsed={Boolean(collapsed[workspace.id])}
                  onToggle={() =>
                    setCollapsed((current) => ({
                      ...current,
                      [workspace.id]: !current[workspace.id],
                    }))
                  }
                >
                  <div className="space-y-0.5">
                    {workspaceTasks.map((task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        active={view === "task" && task.id === activeTaskId}
                        onSelect={() => openTask(task.id)}
                      />
                    ))}
                  </div>
                </ProjectRow>
              ))}

              {grouped.length === 0 && (
                <div className="px-8.5 py-2 text-ui-base text-foreground-subtlest">
                  {needle || attentionOnly ? "No matching tasks" : "No tasks yet"}
                </div>
              )}
            </div>
          </div>
        </div>

        <footer className="flex shrink-0 flex-col gap-2.5 px-4 pb-4 pr-3 pt-2">
          <div className="flex min-w-0 gap-2">
            <button
              type="button"
              onClick={() => void openWorkspace()}
              title={activeWorkspace?.path ?? "Open a workspace folder"}
              className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden rounded-l-2xl border-0 pl-0 text-left"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-background text-foreground ring-1 ring-border">
                <Folder className="size-4 text-foreground-subtle" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1 overflow-hidden">
                <span className="block truncate text-ui-base font-semibold text-foreground">
                  {activeWorkspace?.name ?? "No workspace"}
                </span>
                <span className="block truncate text-ui-xs text-foreground-subtlest">
                  {activeWorkspace?.path ?? "Click to open a folder"}
                </span>
              </span>
            </button>
            <div className="flex shrink-0 items-center gap-1.5">
              <Tooltip content="Settings">
                <button
                  type="button"
                  aria-label="Settings"
                  onClick={() => setView("settings")}
                  className={cn(
                    "grid size-8 place-items-center rounded-lg text-foreground transition-colors hover:bg-surface-hover",
                    view === "settings" && "bg-selected",
                  )}
                >
                  <Settings2 className="size-4" />
                </button>
              </Tooltip>
            </div>
          </div>
        </footer>
      </div>
    </aside>
  )
}
