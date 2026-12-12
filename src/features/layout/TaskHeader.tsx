import { CircleHelp, FolderOpen, MoreHorizontal, PanelRight, Share2 } from "lucide-react"
import { StatusDot } from "../../components/ui/status-dot"
import { Tooltip } from "../../components/ui/tooltip"
import type { Task, TaskStatus } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { ModelPicker } from "./ModelPicker"

function tone(status: TaskStatus) {
  if (status === "running") return "running" as const
  if (status === "needs_approval" || status === "needs_input") return "warning" as const
  if (status === "done") return "success" as const
  if (status === "failed") return "danger" as const
  if (status === "ready_for_review") return "brand" as const
  return "neutral" as const
}

export function TaskHeader({ task }: { task: Task }) {
  const workbenchOpen = useVulcanStore((state) => state.workbenchOpen)
  const toggleWorkbench = useVulcanStore((state) => state.toggleWorkbench)

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
      <button
        aria-label="Open workspace"
        className="grid size-7 shrink-0 place-items-center rounded-md text-foreground-subtlest transition-colors hover:bg-surface hover:text-foreground-subtle"
      >
        <FolderOpen className="size-4" />
      </button>

      <div className="flex min-w-0 flex-1 items-center gap-2">
        <StatusDot tone={tone(task.status)} pulse={task.status === "running"} />
        <h1 className="truncate text-ui-base font-medium text-foreground">{task.title}</h1>
      </div>

      <button
        aria-label="Task actions"
        className="grid size-7 place-items-center rounded-md text-foreground-subtlest transition-colors hover:bg-surface hover:text-foreground-subtle"
      >
        <MoreHorizontal className="size-4" />
      </button>

      <ModelPicker compact />

      <div className="flex items-center gap-0.5 border-l border-border pl-1">
        <Tooltip content="Share task">
          <button
            aria-label="Share task"
            className="grid size-7 place-items-center rounded-md text-foreground-subtlest transition-colors hover:bg-surface hover:text-foreground-subtle"
          >
            <Share2 className="size-3.5" />
          </button>
        </Tooltip>
        <Tooltip content="Help">
          <button
            aria-label="Help"
            className="grid size-7 place-items-center rounded-md text-foreground-subtlest transition-colors hover:bg-surface hover:text-foreground-subtle"
          >
            <CircleHelp className="size-3.5" />
          </button>
        </Tooltip>
        <Tooltip content={workbenchOpen ? "Hide workbench" : "Show workbench"}>
          <button
            aria-label="Toggle workbench"
            onClick={toggleWorkbench}
            className={cn(
              "grid size-7 place-items-center rounded-md transition-colors",
              workbenchOpen
                ? "bg-surface text-foreground"
                : "text-foreground-subtlest hover:bg-surface hover:text-foreground-subtle",
            )}
          >
            <PanelRight className="size-3.5" />
          </button>
        </Tooltip>
      </div>
    </header>
  )
}
