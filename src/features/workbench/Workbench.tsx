import type { KeyboardEvent } from "react"
import { GitCompareArrows, ListChecks, PanelRightClose, SquareTerminal, Workflow } from "lucide-react"
import { Button } from "../../components/ui/button"
import type { WorkbenchTab } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { ChangesPanel } from "./ChangesPanel"
import { PlanPanel } from "./PlanPanel"
import { TasksPanel } from "./TasksPanel"
import { TerminalPanel } from "./TerminalPanel"

const TABS = [
  { id: "plan", label: "Plan", icon: Workflow },
  { id: "tasks", label: "Tasks", icon: ListChecks },
  { id: "changes", label: "Diff", icon: GitCompareArrows },
  { id: "terminal", label: "Terminal", icon: SquareTerminal },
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
  const terminals = useVulcanStore((state) => state.terminals)

  const steps = plans[activeTaskId] ?? []
  const files = diffs[activeTaskId] ?? []
  const lines = terminals[activeTaskId] ?? []
  const remaining = steps.filter((step) => step.status !== "done").length

  const counts: Partial<Record<WorkbenchTab, number>> = {
    plan: steps.length || undefined,
    tasks: remaining || undefined,
    changes: files.length || undefined,
  }

  const cwd = task ? `~/src/${task.workspaceId}` : "~"

  function handleTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return
    event.preventDefault()

    const currentIndex = TABS.findIndex((tab) => tab.id === workbenchTab)
    let nextIndex = currentIndex

    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % TABS.length
    if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + TABS.length) % TABS.length
    if (event.key === "Home") nextIndex = 0
    if (event.key === "End") nextIndex = TABS.length - 1

    setWorkbenchTab(TABS[nextIndex].id)
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[nextIndex]?.focus()
  }

  if (!workbenchOpen) return null

  return (
    <aside
      className="flex h-full w-full min-w-0 flex-col border-l border-border bg-panel"
      aria-label="Workbench"
    >
      <div className="flex h-12 shrink-0 items-stretch border-b border-border">
        <div
          role="tablist"
          aria-label="Workbench sections"
          className="flex min-w-0 flex-1 items-stretch px-1"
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
                  "relative flex min-w-0 flex-1 items-center justify-center gap-1.5 text-ui-sm transition-colors",
                  active
                    ? "bg-surface/70 text-foreground"
                    : "text-foreground-subtle hover:bg-surface/40 hover:text-foreground",
                )}
              >
                <Icon
                  aria-hidden="true"
                  strokeWidth={1.8}
                  className={cn(
                    "size-3.5 shrink-0",
                    active ? "text-brand" : "text-foreground-subtlest",
                  )}
                />
                <span className="truncate">{tab.label}</span>
                {count ? (
                  <span
                    className={cn(
                      "ml-0.5 rounded px-1 py-px font-mono text-ui-2xs leading-none tabular-nums",
                      active
                        ? "bg-brand-soft text-accent"
                        : "bg-tag text-foreground-subtlest",
                    )}
                  >
                    {count}
                  </span>
                ) : null}
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2.5 bottom-0 h-0.5 rounded-t-full bg-brand"
                  />
                ) : null}
              </button>
            )
          })}
        </div>

        <div className="flex items-center pl-1 pr-2">
          <span aria-hidden="true" className="mr-1.5 h-5 w-px bg-border" />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Close workbench"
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
        aria-labelledby={`workbench-tab-${workbenchTab}`}
        className="min-h-0 flex-1"
      >
        {workbenchTab === "plan" ? (
          <PlanPanel goal={task?.goal} progress={task?.progress ?? 0} steps={steps} />
        ) : null}
        {workbenchTab === "tasks" ? (
          <TasksPanel key={activeTaskId} steps={steps} />
        ) : null}
        {workbenchTab === "changes" ? (
          <ChangesPanel key={activeTaskId} files={files} />
        ) : null}
        {workbenchTab === "terminal" ? (
          <TerminalPanel lines={lines} cwd={cwd} />
        ) : null}
      </div>
    </aside>
  )
}
