import { FolderOpen, GitBranch, PanelRight, SquareTerminal } from "lucide-react"
import { Tooltip } from "../../components/ui/tooltip"
import type { Task, TaskStatus } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { WindowControls } from "./WindowControls"

function tone(status: TaskStatus) {
  if (status === "running") return "bg-icon-blue"
  if (status === "needs_approval" || status === "needs_input") return "bg-warning"
  if (status === "done") return "bg-success"
  if (status === "failed") return "bg-destructive"
  if (status === "ready_for_review") return "bg-foreground"
  return "bg-foreground-subtlest"
}

const iconButton =
  "grid size-7 shrink-0 place-items-center rounded-lg text-foreground-subtle transition-colors [app-region:no-drag] hover:bg-hover hover:text-foreground"

/**
 * ZCode workspace header: 48px, hairline bottom border, drag region,
 * title on the left, panel controls on the right.
 */
export function WorkspaceHeader({ task }: { task?: Task }) {
  const workbenchOpen = useVulcanStore((state) => state.workbenchOpen)
  const terminalOpen = useVulcanStore((state) => state.terminalOpen)
  const toggleWorkbench = useVulcanStore((state) => state.toggleWorkbench)
  const toggleTerminal = useVulcanStore((state) => state.toggleTerminal)
  const branch = useVulcanStore((state) =>
    task ? state.workspaces.find((item) => item.id === task.workspaceId)?.branch : undefined,
  )

  return (
    <header className="relative flex h-12 w-full shrink-0 items-center gap-2 overflow-hidden border-b border-border/50 p-2 [app-region:drag]">
      <Tooltip content="Open workspace">
        <button type="button" aria-label="Open workspace" className={iconButton}>
          <FolderOpen className="size-4" />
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
        <h1 className="truncate text-ui-base font-medium text-foreground">
          {task?.title ?? "New task"}
        </h1>
        {task?.agent ? (
          <span className="hidden shrink-0 truncate text-ui-sm text-foreground-subtlest sm:block">
            {task.agent}
          </span>
        ) : null}
        {branch ? (
          <>
            <span className="h-3 w-px shrink-0 bg-border" />
            <span className="flex min-w-0 shrink items-center gap-1 truncate rounded-md px-1.5 py-0.5 text-ui-sm text-foreground-subtle">
              <GitBranch className="size-3.5 shrink-0 text-foreground-subtlest" />
              <span className="truncate font-mono">{branch}</span>
            </span>
          </>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-0.5 [app-region:no-drag]">
        <Tooltip content="Toggle terminal">
          <button
            type="button"
            aria-label="Toggle terminal"
            aria-pressed={terminalOpen}
            onClick={toggleTerminal}
            className={cn(iconButton, terminalOpen && "bg-selected text-foreground")}
          >
            <SquareTerminal className="size-4" />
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
            <PanelRight className="size-4" />
          </button>
        </Tooltip>
        <WindowControls className="ml-1" />
      </div>
    </header>
  )
}
