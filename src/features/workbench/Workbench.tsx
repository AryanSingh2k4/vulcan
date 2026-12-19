import type { KeyboardEvent } from "react"
import {
  Activity,
  Folder,
  GitCompareArrows,
  Globe2,
  ListChecks,
  PanelRightClose,
  Plus,
  SquareTerminal,
  Workflow,
  X,
} from "lucide-react"
import { Button } from "../../components/ui/button"
import type { WorkbenchTab } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { ChangesPanel } from "./ChangesPanel"
import { BrowserPanel } from "./browser/BrowserPanel"
import { FilesPanel } from "./files"
import { JobsPanel } from "./JobsPanel"
import { LauncherPanel } from "./LauncherPanel"
import { PlanPanel } from "./PlanPanel"
import { TasksPanel } from "./TasksPanel"
import { TerminalView } from "./terminal/TerminalView"

const TABS = [
  { id: "plan", label: "Plan", icon: Workflow },
  { id: "tasks", label: "Tasks", icon: ListChecks },
  { id: "changes", label: "Diff", icon: GitCompareArrows },
  { id: "jobs", label: "Jobs", icon: Activity },
  { id: "terminal", label: "Terminal", icon: SquareTerminal },
  { id: "browser", label: "Browser", icon: Globe2 },
  { id: "files", label: "Files", icon: Folder },
] as const

export function Workbench() {
  const workbenchOpen = useVulcanStore((state) => state.workbenchOpen)
  const workbenchTab = useVulcanStore((state) => state.workbenchTab)
  const setWorkbenchTab = useVulcanStore((state) => state.setWorkbenchTab)
  const setWorkbenchOpen = useVulcanStore((state) => state.setWorkbenchOpen)
  const activeTaskId = useVulcanStore((state) => state.activeTaskId)
  const task = useVulcanStore((state) =>
    state.tasks.find((item) => item.id === state.activeTaskId),
  )
  const plans = useVulcanStore((state) => state.plans)
  const diffs = useVulcanStore((state) => state.diffs)
  const workspaces = useVulcanStore((state) => state.workspaces)
  const workspacePath = useVulcanStore((state) => state.workspacePath)

  const steps = plans[activeTaskId] ?? []
  const files = diffs[activeTaskId] ?? []
  const remaining = steps.filter((step) => step.status !== "done").length

  const counts: Partial<Record<WorkbenchTab, number>> = {
    plan: steps.length || undefined,
    tasks: remaining || undefined,
    changes: files.length || undefined,
  }

  const workspace = task
    ? workspaces.find((item) => item.id === task.workspaceId)
    : undefined
  const cwd =
    task?.directory?.trim() || workspace?.path || workspacePath || ""
  const isLauncher = workbenchTab === "launcher"

  function handleTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return
    event.preventDefault()

    const currentIndex = TABS.findIndex((tab) => tab.id === workbenchTab)
    let nextIndex = currentIndex < 0 ? 0 : currentIndex

    if (event.key === "ArrowRight") nextIndex = (nextIndex + 1) % TABS.length
    if (event.key === "ArrowLeft") nextIndex = (nextIndex - 1 + TABS.length) % TABS.length
    if (event.key === "Home") nextIndex = 0
    if (event.key === "End") nextIndex = TABS.length - 1

    setWorkbenchTab(TABS[nextIndex].id)
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[nextIndex]?.focus()
  }

  if (!workbenchOpen) return null

  return (
    <aside
      className="flex h-full w-full min-w-0 flex-col bg-background"
      aria-label="Workbench"
    >
      <div className="flex h-12 shrink-0 items-center gap-1 border-b border-border/50 px-2">
        {isLauncher ? (
          <div className="flex h-7 items-center gap-2 rounded-lg bg-selected px-2.5 text-ui-base font-medium text-foreground">
            <span>New tab</span>
            <button
              type="button"
              aria-label="Close side pane"
              onClick={() => setWorkbenchOpen(false)}
              className="grid size-4 place-items-center rounded text-foreground-subtle hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div
            role="tablist"
            aria-label="Workbench sections"
            className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto pr-1 scrollbar-none"
            onKeyDown={handleTabKeyDown}
          >
            {TABS.map((tab) => {
              const active = tab.id === workbenchTab
              const count = counts[tab.id]
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`workbench-tab-${tab.id}`}
                  aria-selected={active}
                  aria-controls="workbench-panel"
                  tabIndex={active ? 0 : -1}
                  onClick={() => setWorkbenchTab(tab.id)}
                  className={cn(
                    "inline-flex h-7 max-w-39 min-w-15 flex-none shrink-0 items-center justify-start gap-1 overflow-hidden whitespace-nowrap rounded-lg border border-transparent px-2 text-ui-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
                    active
                      ? "bg-selected text-foreground"
                      : "text-foreground-subtle hover:bg-hover hover:text-foreground",
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    strokeWidth={1.8}
                    className="size-4 shrink-0 text-foreground-subtle"
                  />
                  <span className="truncate">{tab.label}</span>
                  {count ? (
                    <span className="shrink-0 font-mono text-ui-xs tabular-nums text-foreground-subtlest">
                      {count}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
        )}

        <div className="ml-auto flex items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="New tab"
            onClick={() => setWorkbenchTab("launcher")}
            className="text-foreground-subtle hover:text-foreground"
          >
            <Plus aria-hidden="true" className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Close side pane"
            onClick={() => setWorkbenchOpen(false)}
            className="text-foreground-subtle hover:text-foreground"
          >
            <PanelRightClose aria-hidden="true" className="size-4" />
          </Button>
        </div>
      </div>

      <div
        role="tabpanel"
        id="workbench-panel"
        aria-labelledby={isLauncher ? undefined : `workbench-tab-${workbenchTab}`}
        className="min-h-0 flex-1"
      >
        {isLauncher ? <LauncherPanel /> : null}
        {workbenchTab === "plan" ? (
          <PlanPanel goal={task?.goal} progress={task?.progress ?? 0} steps={steps} />
        ) : null}
        {workbenchTab === "tasks" ? (
          <TasksPanel key={activeTaskId} steps={steps} />
        ) : null}
        {workbenchTab === "changes" ? (
          <ChangesPanel key={activeTaskId} files={files} />
        ) : null}
        {workbenchTab === "jobs" ? <JobsPanel key={activeTaskId} /> : null}
        {workbenchTab === "terminal" ? (
          <div className="h-full min-h-0">
            <TerminalView cwd={cwd} />
          </div>
        ) : null}
        {workbenchTab === "browser" ? <BrowserPanel /> : null}
        {workbenchTab === "files" ? <FilesPanel /> : null}
      </div>
    </aside>
  )
}
