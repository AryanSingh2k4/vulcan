import {
  ChevronRight,
  CircleCheck,
  Clock3,
  Folder,
  FolderGit2,
  GitBranchPlus,
  Inbox,
  ListFilter,
  LoaderCircle,
  MessageCirclePlus,
  Puzzle,
  Search,
  Settings2,
  Sparkles,
  X,
} from "lucide-react"
import { useState } from "react"
import { Tooltip } from "../../components/ui/tooltip"
import type { Task, TaskStatus, Workspace } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn, timeAgo } from "../../lib/utils"
import { NewWorktreeDialog } from "./TaskDialogs"
import { TaskActionsMenu } from "./TaskActionsMenu"
import { openSettingsSection } from "./settingsLink"

function TaskIndicator({ status }: { status: TaskStatus }) {
  if (status === "running") {
    return <LoaderCircle className="size-4 animate-spin text-foreground-subtle" aria-hidden="true" />
  }
  if (status === "needs_approval" || status === "needs_input") {
    return <Clock3 className="size-3.5 text-warning" aria-hidden="true" />
  }
  if (status === "done" || status === "ready_for_review") {
    return <CircleCheck className="size-3.5 text-success" aria-hidden="true" />
  }
  if (status === "failed") {
    return <span className="size-1.5 rounded-full bg-destructive" aria-hidden="true" />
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
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex h-8 w-full shrink-0 items-center justify-start gap-2 rounded-lg px-2.5 text-ui-base text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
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
  dirty,
  worktree,
  collapsed,
  onToggle,
  children,
}: {
  name: string
  branch?: string
  dirty?: boolean
  worktree?: boolean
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
          aria-expanded={!collapsed}
          title={`${name}${worktree ? " · worktree" : ""}${branch ? ` · ${branch}` : ""}`}
          className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-lg pl-2.5 pr-1 text-left text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
        >
          <span className="flex size-4 shrink-0 items-center justify-center">
            {worktree ? (
              <FolderGit2 className="size-4 text-icon-purple" aria-hidden="true" />
            ) : (
              <Folder className="size-4 text-foreground-subtle" aria-hidden="true" />
            )}
          </span>
          <span className="flex min-w-0 flex-1 items-center gap-2">
            <span
              className={cn(
                "min-w-0 truncate text-ui-base",
                worktree ? "text-foreground" : "text-foreground-subtle",
              )}
            >
              {name}
            </span>
            {worktree ? (
              <span className="shrink-0 rounded bg-tag px-1 py-0.5 text-ui-2xs font-medium leading-none text-foreground-subtle">
                worktree
              </span>
            ) : null}
            {branch ? (
              <span className="max-w-24 truncate font-mono text-ui-sm text-foreground-subtlest">
                {branch}
              </span>
            ) : null}
            {dirty ? (
              <span
                aria-label="Uncommitted changes"
                title="Uncommitted changes"
                className="size-1.5 shrink-0 rounded-full bg-warning"
              />
            ) : null}
          </span>
          <ChevronRight
            aria-hidden="true"
            className={cn(
              "ml-auto size-3.5 shrink-0 text-foreground-subtlest opacity-0 transition-[transform,opacity] group-hover/project:opacity-100 group-focus-within/project:opacity-100",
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
      <div
        className={cn(
          "group/task relative flex h-8 w-full min-w-0 items-center rounded-lg pr-1 transition-colors",
          active ? "bg-selected" : "hover:bg-surface-hover",
        )}
      >
        <button
          type="button"
          onClick={onSelect}
          aria-current={active ? "page" : undefined}
          className="flex h-8 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg py-1 pl-2.5 pr-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
        >
          <span className="relative flex size-4 shrink-0 items-center justify-center">
            <TaskIndicator status={task.status} />
          </span>
          <span className="min-w-0 flex-1 truncate text-ui-base text-foreground">{task.title}</span>
          <span className="ml-auto flex shrink-0 items-center pl-2 transition-opacity group-hover/task:opacity-0 group-focus-within/task:opacity-0">
            {task.unread ? (
              <span
                aria-label="Unread"
                title="Unread"
                className="size-[7px] shrink-0 rounded-full bg-icon-blue"
              />
            ) : (
              <span className="shrink-0 text-ui-sm text-foreground-subtle">
                {timeAgo(task.updatedAt)}
              </span>
            )}
          </span>
        </button>
        <div className="absolute right-1 top-1/2 -translate-y-1/2">
          <TaskActionsMenu
            task={task}
            ariaLabel={`Task actions for ${task.title}`}
            showErrorNotice={false}
            align="start"
            triggerClassName="opacity-0 transition-opacity focus-visible:opacity-100 group-hover/task:opacity-100 group-focus-within/task:opacity-100 data-[state=open]:opacity-100"
          />
        </div>
      </div>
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
  const actionStatus = useVulcanStore((state) => state.actionStatus)
  const actionError = useVulcanStore((state) => state.actionError)
  const clearActionStatus = useVulcanStore((state) => state.clearActionStatus)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [attentionOnly, setAttentionOnly] = useState(false)
  const [newWorktreeOpen, setNewWorktreeOpen] = useState(false)

  const needle = query.trim().toLowerCase()
  const visibleTasks = tasks.filter((task) => {
    if (attentionOnly && task.status !== "needs_approval" && task.status !== "needs_input") {
      return false
    }
    if (!needle) return true
    return `${task.title} ${task.agent} ${task.model}`.toLowerCase().includes(needle)
  })

  const workspaceIds = new Set(workspaces.map((workspace) => workspace.id))
  const grouped: Array<{ workspace: Workspace; tasks: Task[] }> = []
  for (const workspace of workspaces) {
    const workspaceTasks = visibleTasks.filter((task) => task.workspaceId === workspace.id)
    if (workspaceTasks.length > 0) grouped.push({ workspace, tasks: workspaceTasks })
  }
  // Tasks whose workspace row has not been hydrated yet still belong in the
  // list; show them under a fallback group built from their directory.
  const orphanGroups = new Map<string, { workspace: Workspace; tasks: Task[] }>()
  for (const task of visibleTasks) {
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

  const activeTask = tasks.find((task) => task.id === activeTaskId)
  const activeWorkspace =
    workspaces.find((workspace) => workspace.id === activeTask?.workspaceId) ??
    workspaces.find((workspace) => workspace.path === workspacePath) ??
    workspaces[0]
  const notice = actionError ?? actionStatus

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
              className="flex min-w-0 flex-1 items-center gap-2 rounded-md text-left text-ui-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
            >
              <MessageCirclePlus className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate text-left">New task</span>
            </button>
            <span className="ml-auto shrink-0 text-ui-xs font-normal text-foreground-subtlest">
              Ctrl+N
            </span>
          </div>

          <NavRow
            icon={<Sparkles className="size-4" aria-hidden="true" />}
            label="Automations"
            onClick={() => openSettingsSection("automations")}
          />
          <NavRow
            icon={<Puzzle className="size-4" aria-hidden="true" />}
            label="Plugins"
            onClick={() => openSettingsSection("plugins")}
          />
          <NavRow
            icon={<Inbox className="size-4" aria-hidden="true" />}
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
            <Tooltip content="New worktree">
              <button
                type="button"
                aria-label="New worktree"
                onClick={() => setNewWorktreeOpen(true)}
                className="grid size-6 shrink-0 place-items-center rounded-md text-foreground-subtle hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
              >
                <GitBranchPlus className="size-3.5" aria-hidden="true" />
              </button>
            </Tooltip>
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
                  "grid size-6 shrink-0 place-items-center rounded-md text-foreground-subtle hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
                  searchOpen && "bg-selected text-foreground",
                )}
              >
                <Search className="size-3.5" aria-hidden="true" />
              </button>
            </Tooltip>
            <Tooltip content={attentionOnly ? "Show all tasks" : "Show tasks that need you"}>
              <button
                type="button"
                aria-label={attentionOnly ? "Show all tasks" : "Show tasks that need you"}
                aria-pressed={attentionOnly}
                onClick={() => setAttentionOnly((value) => !value)}
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-md text-foreground-subtle hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
                  attentionOnly && "bg-selected text-foreground",
                )}
              >
                <ListFilter className="size-3.5" aria-hidden="true" />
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
                  className="h-7 w-full rounded-lg border border-border bg-background pl-7 pr-2 text-ui-sm text-foreground outline-none placeholder:text-foreground-subtlest focus:border-border-strong focus-visible:ring-2 focus-visible:ring-input-border-focused"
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
                  dirty={workspace.dirty}
                  worktree={workspace.worktree}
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

        {notice ? (
          <div className="shrink-0 px-2 pb-2">
            <div
              role={actionError ? "alert" : "status"}
              className={cn(
                "flex items-start gap-2 rounded-lg border px-2.5 py-2 text-ui-sm",
                actionError
                  ? "border-destructive/25 bg-destructive-soft text-destructive"
                  : "border-border/60 bg-surface text-foreground-subtle",
              )}
            >
              <span className="min-w-0 flex-1 break-words">{notice}</span>
              <button
                type="button"
                aria-label="Dismiss notice"
                onClick={clearActionStatus}
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
                  actionError ? "text-destructive" : "text-foreground-subtle hover:text-foreground",
                )}
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}

        <footer className="flex shrink-0 flex-col gap-2.5 px-4 pb-4 pr-3 pt-2">
          <div className="flex min-w-0 gap-2">
            <button
              type="button"
              onClick={() => void openWorkspace()}
              title={activeWorkspace?.path ?? "Open a workspace folder"}
              className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden rounded-l-2xl border-0 pl-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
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
                    "grid size-8 place-items-center rounded-lg text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
                    view === "settings" && "bg-selected",
                  )}
                >
                  <Settings2 className="size-4" aria-hidden="true" />
                </button>
              </Tooltip>
            </div>
          </div>
        </footer>
      </div>

      <NewWorktreeDialog open={newWorktreeOpen} onOpenChange={setNewWorktreeOpen} />
    </aside>
  )
}
