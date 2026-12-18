import { FolderGit2, FolderOpen, GitBranch, PanelRight, SquareTerminal } from "lucide-react"
import { Badge } from "../../components/ui/badge"
import { Tooltip } from "../../components/ui/tooltip"
import type { Task, TaskStatus } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { TaskActionsMenu } from "./TaskActionsMenu"

function tone(status: TaskStatus) {
  if (status === "running") return "bg-icon-blue"
  if (status === "needs_approval" || status === "needs_input") return "bg-warning"
  if (status === "done") return "bg-success"
  if (status === "failed") return "bg-destructive"
  if (status === "ready_for_review") return "bg-foreground"
  return "bg-foreground-subtlest"
}

const iconButton =
  "grid size-7 shrink-0 place-items-center rounded-lg text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused disabled:pointer-events-none disabled:opacity-40"

/**
 * ZCode workspace header: 48px, hairline bottom border, title on the left,
 * panel controls on the right. The window uses the native Windows title bar,
 * so this header is ordinary page chrome and never needs caption buttons.
 */
export function WorkspaceHeader({ task }: { task?: Task }) {
  const workbenchOpen = useVulcanStore((state) => state.workbenchOpen)
  const terminalOpen = useVulcanStore((state) => state.terminalOpen)
  const toggleWorkbench = useVulcanStore((state) => state.toggleWorkbench)
  const toggleTerminal = useVulcanStore((state) => state.toggleTerminal)
  const openWorkspace = useVulcanStore((state) => state.openWorkspace)
  const engineBusy = useVulcanStore((state) => state.engineBusy)
  const sidebarOpen = useVulcanStore((state) => state.sidebarOpen)
  const workspace = useVulcanStore((state) =>
    task
      ? state.workspaces.find((item) => item.id === task.workspaceId)
      : state.workspaces.find((item) => item.path === state.workspacePath) ?? state.workspaces[0],
  )

  const title = task?.title ?? workspace?.name ?? "New task"

  return (
    <header
      className={cn(
        "relative flex h-12 w-full shrink-0 items-center gap-2 overflow-hidden border-b border-border/50 p-2",
        // The floating top overlay (brand, back/forward, new task) occupies the
        // leading edge when the sidebar is collapsed. Reserve its width so the
        // header controls never render underneath it.
        !sidebarOpen && "pl-[152px]",
      )}
    >
      <Tooltip content="Open workspace folder">
        <button
          type="button"
          aria-label="Open workspace folder"
          disabled={engineBusy}
          onClick={() => void openWorkspace()}
          className={iconButton}
        >
          <FolderOpen className="size-4" aria-hidden="true" />
        </button>
      </Tooltip>

      <div className="flex min-w-0 flex-1 items-center gap-2">
        {task ? (
          <span
            className={cn(
              "size-1.5 shrink-0 rounded-full",
              tone(task.status),
              task.status === "running" && "animate-vulcan-pulse",
            )}
          />
        ) : null}
        <h1 className="truncate text-ui-base font-medium text-foreground">{title}</h1>
        {task?.agent ? (
          <span className="hidden shrink-0 truncate text-ui-sm text-foreground-subtlest sm:block">
            {task.agent}
          </span>
        ) : null}
        {workspace?.worktree ? (
          <Badge
            variant="neutral"
            size="sm"
            className="h-5 shrink-0 gap-1 px-1.5"
            title={`Worktree · ${workspace.name || workspace.branch || "workspace"}`}
          >
            <FolderGit2 className="size-3" aria-hidden="true" />
            Worktree
          </Badge>
        ) : null}
        {workspace?.branch ? (
          <>
            <span className="h-3 w-px shrink-0 bg-border" />
            <span
              title={`${workspace.branch}${workspace.dirty ? " · uncommitted changes" : ""}`}
              className="flex min-w-0 shrink items-center gap-1 truncate rounded-md px-1.5 py-0.5 text-ui-sm text-foreground-subtle"
            >
              <GitBranch className="size-3.5 shrink-0 text-foreground-subtlest" />
              <span className="max-w-48 truncate font-mono">{workspace.branch}</span>
              {workspace.dirty ? (
                <span
                  aria-label="Uncommitted changes"
                  className="size-1.5 shrink-0 rounded-full bg-warning"
                />
              ) : null}
            </span>
          </>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        {task ? (
          <TaskActionsMenu
            task={task}
            ariaLabel="Task actions"
            align="end"
            triggerClassName="size-7 rounded-lg"
          />
        ) : null}
        <Tooltip content="Toggle terminal">
          <button
            type="button"
            aria-label="Toggle terminal"
            aria-pressed={terminalOpen}
            onClick={toggleTerminal}
            className={cn(iconButton, terminalOpen && "bg-selected text-foreground")}
          >
            <SquareTerminal className="size-4" aria-hidden="true" />
          </button>
        </Tooltip>
        <Tooltip content={workbenchOpen ? "Hide side pane · Ctrl+Alt+B" : "Show side pane · Ctrl+Alt+B"}>
          <button
            type="button"
            aria-label="Toggle side pane"
            aria-pressed={workbenchOpen}
            onClick={toggleWorkbench}
            className={cn(iconButton, workbenchOpen && "bg-selected text-foreground")}
          >
            <PanelRight className="size-4" aria-hidden="true" />
          </button>
        </Tooltip>
      </div>
    </header>
  )
}
