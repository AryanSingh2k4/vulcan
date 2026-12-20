import * as DropdownMenu from "@radix-ui/react-dropdown-menu"
import {
  AlarmClock,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CirclePlus,
  Clock3,
  Folder,
  FolderGit2,
  GitBranchPlus,
  Inbox,
  ListFilter,
  LoaderCircle,
  PanelLeftClose,
  Pin,
  Search,
  Settings,
  X,
} from "lucide-react"
import { useEffect, useState } from "react"
import { Tooltip } from "../../components/ui/tooltip"
import { invoke, inTauri } from "../../lib/tauri"
import type { Task, TaskStatus } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { NewWorktreeDialog } from "./TaskDialogs"
import { TaskActionsMenu } from "./TaskActionsMenu"
import { openSettingsSection } from "./settingsLink"
import {
  compactTimeAgo,
  filterSidebarTasks,
  groupTasksByWorkspace,
} from "./sidebarHelpers"

const headerIconButton =
  "grid size-6 shrink-0 place-items-center rounded-md text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused data-[state=open]:bg-hover data-[state=open]:text-foreground"

const footerIconButton =
  "grid size-8 shrink-0 place-items-center rounded-lg text-foreground transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"

const menuItemClassName =
  "flex min-h-8 cursor-default select-none items-center gap-2 rounded-md px-2 py-1.5 text-ui-base text-foreground outline-none data-[highlighted]:bg-menu-hover data-[disabled]:pointer-events-none data-[disabled]:opacity-50"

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
        "inline-flex h-8 w-full shrink-0 items-center justify-start gap-2 rounded-lg px-2.5 text-ui-base text-foreground transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
        active && "bg-selected",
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
  path,
  branch,
  dirty,
  worktree,
  hasUnread,
  collapsed,
  onToggle,
  children,
}: {
  name: string
  path: string
  branch?: string
  dirty?: boolean
  worktree?: boolean
  hasUnread: boolean
  collapsed: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  const details = [
    name,
    worktree ? "worktree" : null,
    branch ? `branch ${branch}` : null,
    dirty ? "uncommitted changes" : null,
    path || null,
  ]
    .filter(Boolean)
    .join(" · ")

  return (
    <section className="min-w-0">
      <div className="group/project mx-2 flex h-8 min-w-0 items-center gap-1 rounded-lg pr-1 hover:bg-surface-hover">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          title={details}
          className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-lg pl-2.5 pr-1 text-left text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
        >
          <span className="flex size-4 shrink-0 items-center justify-center" aria-hidden="true">
            {worktree ? (
              <FolderGit2 className="size-4 text-foreground-subtle" />
            ) : (
              <Folder className="size-4 text-foreground-subtle" />
            )}
          </span>
          <span className="min-w-0 flex-1 truncate text-ui-base text-foreground-subtle">
            {name}
          </span>
          {collapsed && hasUnread ? (
            <span
              role="img"
              aria-label="Has unread tasks"
              className="size-1.5 shrink-0 rounded-full bg-icon-blue"
            />
          ) : null}
          <ChevronRight
            aria-hidden="true"
            className={cn(
              "ml-auto size-3.5 shrink-0 text-foreground-subtlest opacity-0 transition-[transform,opacity] group-hover/project:opacity-100 group-focus-within/project:opacity-100",
              !collapsed && "rotate-90",
            )}
          />
        </button>
      </div>
      {!collapsed ? <div className="px-2 pt-1">{children}</div> : null}
    </section>
  )
}

function TaskRow({
  task,
  active,
  pinned = false,
  onSelect,
}: {
  task: Task
  active: boolean
  pinned?: boolean
  onSelect: () => void
}) {
  const age = compactTimeAgo(task.updatedAt)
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
            {pinned ? (
              <Pin
                className="size-3.5 -rotate-45 text-foreground-subtle"
                aria-hidden="true"
              />
            ) : (
              <TaskIndicator status={task.status} />
            )}
          </span>
          <span className="min-w-0 flex-1 truncate text-ui-base text-foreground">
            {task.title}
          </span>
          <span className="ml-auto flex shrink-0 items-center pl-2 text-ui-sm text-foreground-subtle transition-opacity group-hover/task:opacity-0 group-focus-within/task:opacity-0">
            {task.unread ? (
              <span
                aria-label="Unread"
                title="Unread"
                className="size-[7px] shrink-0 rounded-full bg-icon-blue"
              />
            ) : (
              <span className="shrink-0 tabular-nums">{age}</span>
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
  const pinnedTaskIds = useVulcanStore((state) => state.pinnedTaskIds)
  const needs = useVulcanStore((state) => state.needs)
  const activeTaskId = useVulcanStore((state) => state.activeTaskId)
  const openTask = useVulcanStore((state) => state.openTask)
  const setView = useVulcanStore((state) => state.setView)
  const createTask = useVulcanStore((state) => state.createTask)
  const toggleSidebar = useVulcanStore((state) => state.toggleSidebar)
  const actionStatus = useVulcanStore((state) => state.actionStatus)
  const actionError = useVulcanStore((state) => state.actionError)
  const clearActionStatus = useVulcanStore((state) => state.clearActionStatus)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [projectsCollapsed, setProjectsCollapsed] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [attentionOnly, setAttentionOnly] = useState(false)
  const [newWorktreeOpen, setNewWorktreeOpen] = useState(false)
  const [userName, setUserName] = useState("User")

  useEffect(() => {
    if (!inTauri()) {
      setUserName("You")
      return
    }
    let cancelled = false
    void invoke<string>("current_user_name")
      .then((value) => {
        if (!cancelled && typeof value === "string" && value.trim()) {
          setUserName(value.trim())
        }
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [])

  const visibleTasks = filterSidebarTasks(tasks, { query, attentionOnly })
  const pinnedTasks = visibleTasks.filter((task) => pinnedTaskIds.includes(task.id))
  const unpinnedTasks = visibleTasks.filter((task) => !pinnedTaskIds.includes(task.id))
  const grouped = groupTasksByWorkspace(unpinnedTasks, workspaces)
  const notice = actionError ?? actionStatus
  const hasFilter = query.trim().length > 0 || attentionOnly

  return (
    <aside className="flex h-full min-h-0 select-none flex-col overflow-hidden bg-sidebar">
      <div className="h-12 shrink-0" />

      <div className="relative flex min-h-0 flex-1 flex-col">
        <nav aria-label="Primary" className="flex flex-col gap-1 px-2 py-3">
          <button
            type="button"
            onClick={() => createTask("Untitled task")}
            aria-label="New task"
            title="New task · Ctrl+N"
            className="inline-flex h-8 w-full shrink-0 items-center justify-start gap-2 rounded-lg px-2.5 text-ui-base text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
          >
            <CirclePlus className="size-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-left">New task</span>
            <span className="shrink-0 text-ui-xs font-normal text-foreground-subtlest">
              Ctrl+N
            </span>
          </button>

          <NavRow
            icon={<AlarmClock className="size-4" aria-hidden="true" />}
            label="Automations"
            onClick={() => openSettingsSection("automations")}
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
            <Tooltip content="Search tasks">
              <button
                type="button"
                aria-label="Search tasks"
                aria-expanded={searchOpen}
                onClick={() => {
                  setSearchOpen((open) => !open)
                  if (searchOpen) setQuery("")
                }}
                className={cn(
                  headerIconButton,
                  searchOpen && "bg-selected text-foreground",
                )}
              >
                <Search className="size-3.5" aria-hidden="true" />
              </button>
            </Tooltip>
            <DropdownMenu.Root modal={false}>
              <Tooltip content="Filter tasks">
                <DropdownMenu.Trigger asChild>
                  <button
                    type="button"
                    aria-label={
                      attentionOnly
                        ? "Task list options, needs attention filter on"
                        : "Task list options"
                    }
                    className={cn(
                      headerIconButton,
                      attentionOnly && "bg-selected text-foreground",
                    )}
                  >
                    <ListFilter className="size-3.5" aria-hidden="true" />
                  </button>
                </DropdownMenu.Trigger>
              </Tooltip>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={4}
                  className="z-50 min-w-48 animate-vulcan-fade-in overflow-hidden rounded-lg border border-popover-border bg-menu p-1 text-foreground shadow-md [app-region:no-drag]"
                >
                  <DropdownMenu.Label className="px-2 py-1 text-ui-xs text-foreground-subtlest">
                    Show
                  </DropdownMenu.Label>
                  <DropdownMenu.CheckboxItem
                    checked={attentionOnly}
                    onCheckedChange={(checked) => setAttentionOnly(checked === true)}
                    className={cn(menuItemClassName, "pl-1.5")}
                  >
                    <Clock3
                      className="size-3.5 shrink-0 text-foreground-subtle"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">Needs attention</span>
                    <DropdownMenu.ItemIndicator className="ml-auto text-foreground">
                      <Check className="size-3.5" aria-hidden="true" />
                    </DropdownMenu.ItemIndicator>
                  </DropdownMenu.CheckboxItem>
                  <DropdownMenu.Separator className="my-1 h-px bg-border" />
                  <DropdownMenu.Item
                    className={menuItemClassName}
                    onSelect={() => setNewWorktreeOpen(true)}
                  >
                    <GitBranchPlus
                      className="size-3.5 shrink-0 text-foreground-subtle"
                      aria-hidden="true"
                    />
                    New worktree…
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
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
              {pinnedTasks.length > 0 ? (
                <section aria-label="Pinned" className="min-w-0">
                  <div className="ml-2 mr-1 flex h-7 min-w-0 items-center px-2.5 text-ui-base font-medium text-foreground-subtlest">
                    Pinned
                  </div>
                  <div className="px-2 pt-0.5">
                    <div className="space-y-0.5">
                      {pinnedTasks.map((task) => (
                        <TaskRow
                          key={task.id}
                          task={task}
                          pinned
                          active={view === "task" && task.id === activeTaskId}
                          onSelect={() => openTask(task.id)}
                        />
                      ))}
                    </div>
                  </div>
                </section>
              ) : null}

              <section aria-label="Projects" className="group/projects relative min-w-0">
                <div className="ml-2 mr-1 flex h-7 min-w-0 items-center">
                  <button
                    type="button"
                    aria-expanded={!projectsCollapsed}
                    onClick={() => setProjectsCollapsed((value) => !value)}
                    className="flex h-7 min-w-0 flex-1 items-center gap-1 rounded-md px-2.5 text-left text-ui-base font-medium text-foreground-subtlest outline-none transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-input-border-focused"
                  >
                    <span className="min-w-0 truncate">Projects</span>
                    {projectsCollapsed ? (
                      <ChevronRight
                        aria-hidden="true"
                        className="size-3.5 shrink-0 opacity-0 transition-opacity group-hover/projects:opacity-100 group-focus-within/projects:opacity-100"
                      />
                    ) : (
                      <ChevronDown
                        aria-hidden="true"
                        className="size-3.5 shrink-0 opacity-0 transition-opacity group-hover/projects:opacity-100 group-focus-within/projects:opacity-100"
                      />
                    )}
                  </button>
                </div>

                {!projectsCollapsed ? (
                  <div className="grid grid-cols-1 gap-3">
                    {grouped.map(({ workspace, tasks: workspaceTasks }) => (
                      <ProjectRow
                        key={workspace.id}
                        name={workspace.name}
                        path={workspace.path}
                        branch={workspace.branch}
                        dirty={workspace.dirty}
                        worktree={workspace.worktree}
                        hasUnread={workspaceTasks.some((task) => Boolean(task.unread))}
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
                  </div>
                ) : null}
              </section>

              {grouped.length === 0 && pinnedTasks.length === 0 ? (
                <div className="px-8.5 py-2 text-ui-base text-foreground-subtlest">
                  {hasFilter ? "No matching tasks" : "No tasks yet"}
                </div>
              ) : null}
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
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 min-w-0 flex-1 items-center gap-2 overflow-hidden">
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-full bg-success text-ui-sm font-semibold text-background"
              >
                {userName.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1 truncate text-left text-ui-base font-semibold text-foreground">
                {userName}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Tooltip content="Hide sidebar · Ctrl+B">
                <button
                  type="button"
                  aria-label="Hide sidebar"
                  onClick={toggleSidebar}
                  className={footerIconButton}
                >
                  <PanelLeftClose className="size-4" aria-hidden="true" />
                </button>
              </Tooltip>
              <Tooltip content="Settings">
                <button
                  type="button"
                  aria-label="Settings"
                  aria-current={view === "settings" ? "page" : undefined}
                  onClick={() => setView("settings")}
                  className={cn(footerIconButton, view === "settings" && "bg-selected")}
                >
                  <Settings className="size-4" aria-hidden="true" />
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
