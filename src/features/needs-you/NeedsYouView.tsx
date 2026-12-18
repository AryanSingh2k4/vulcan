import { AlertTriangle, Inbox, X } from "lucide-react"
import { useState } from "react"
import { Badge } from "../../components/ui/badge"
import { StatusDot, type DotTone } from "../../components/ui/status-dot"
import type { Need, Urgency } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { NeedCard } from "./NeedCard"

type FilterId = "all" | "approval" | "review" | "failed" | "question" | "stalled"

const FILTERS: Array<{ id: FilterId; label: string }> = [
  { id: "all", label: "All" },
  { id: "approval", label: "Approvals" },
  { id: "review", label: "Reviews" },
  { id: "failed", label: "Failed" },
  { id: "question", label: "Questions" },
]

const URGENCY_ORDER: Urgency[] = ["high", "normal", "low"]

const URGENCY_GROUPS: Record<Urgency, { label: string; tone: DotTone }> = {
  high: { label: "Urgent", tone: "warning" },
  normal: { label: "Waiting on you", tone: "neutral" },
  low: { label: "Low priority", tone: "neutral" },
}

const focusRing = "focus-visible:ring-2 focus-visible:ring-input-border-focused"

function matchesFilter(need: Need, filter: FilterId) {
  return filter === "all" || need.kind === filter
}

export function NeedsYouView() {
  const [filter, setFilter] = useState<FilterId>("all")
  const needs = useVulcanStore((state) => state.needs)
  const tasks = useVulcanStore((state) => state.tasks)
  const workspaces = useVulcanStore((state) => state.workspaces)
  const sidebarOpen = useVulcanStore((state) => state.sidebarOpen)
  const setView = useVulcanStore((state) => state.setView)
  const actionError = useVulcanStore((state) => state.actionError)
  const clearActionStatus = useVulcanStore((state) => state.clearActionStatus)

  const taskById = new Map(tasks.map((task) => [task.id, task]))
  const workspaceById = new Map(workspaces.map((workspace) => [workspace.id, workspace]))

  const counts: Record<FilterId, number> = {
    all: needs.length,
    approval: 0,
    review: 0,
    failed: 0,
    question: 0,
    stalled: 0,
  }
  for (const need of needs) {
    counts[need.kind] += 1
  }

  const filters: Array<{ id: FilterId; label: string }> =
    counts.stalled > 0 ? [...FILTERS, { id: "stalled", label: "Stalled" }] : FILTERS

  const visibleNeeds = needs
    .filter((need) => matchesFilter(need, filter))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))

  const groups = URGENCY_ORDER.map((urgency) => ({
    urgency,
    ...URGENCY_GROUPS[urgency],
    needs: visibleNeeds.filter((need) => need.urgency === urgency),
  })).filter((group) => group.needs.length > 0)

  return (
    <section className="flex h-full min-h-0 flex-col bg-background">
      <header
        className={cn(
          "flex min-h-12 shrink-0 flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-border/50 px-4 py-1.5",
          // Clear the floating top overlay when the sidebar is collapsed.
          !sidebarOpen && "pl-[152px]",
        )}
      >
        <div className="flex items-center gap-2">
          <Inbox className="size-4 text-foreground-subtle" aria-hidden="true" />
          <h1 className="text-ui-base font-medium text-foreground">Needs you</h1>
          <Badge variant="neutral" size="sm" className="font-mono tabular-nums">
            {needs.length}
          </Badge>
        </div>

        <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
          {filters.map((item) => {
            const active = filter === item.id
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(item.id)}
                className={cn(
                  "flex h-7 items-center gap-1.5 rounded-full px-2.5 text-ui-base transition-colors",
                  active
                    ? "bg-selected text-foreground"
                    : "text-foreground-subtle hover:bg-hover hover:text-foreground",
                  focusRing,
                )}
              >
                {item.label}
                <span className="font-mono text-ui-xs tabular-nums text-foreground-subtlest">
                  {counts[item.id]}
                </span>
              </button>
            )
          })}
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl px-4 py-3">
          {actionError ? (
            <div
              role="alert"
              className="mb-3 flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive-soft px-3 py-2 text-ui-sm leading-5 text-destructive"
            >
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <p className="min-w-0 flex-1 whitespace-pre-wrap break-words">{actionError}</p>
              <button
                type="button"
                aria-label="Dismiss error"
                onClick={clearActionStatus}
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-md transition-colors hover:bg-destructive/10",
                  focusRing,
                )}
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {needs.length === 0 ? (
            <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
              <Inbox className="size-5 text-foreground-subtlest" aria-hidden="true" />
              <h2 className="mt-3 text-ui-base font-medium text-foreground">You’re all caught up</h2>
              <p className="mt-1 max-w-xs text-ui-sm text-foreground-subtle">
                Approvals, reviews, and questions will land here when an agent needs you.
              </p>
              <button
                type="button"
                onClick={() => setView("task")}
                className={cn(
                  "mt-4 rounded-md text-ui-sm text-info hover:underline",
                  focusRing,
                )}
              >
                Return to tasks
              </button>
            </div>
          ) : visibleNeeds.length === 0 ? (
            <div className="flex min-h-[280px] flex-col items-center justify-center text-center">
              <h2 className="text-ui-base font-medium text-foreground">Nothing in this filter</h2>
              <p className="mt-1 text-ui-sm text-foreground-subtle">
                The rest of the queue may still need you.
              </p>
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={cn("mt-4 rounded-md text-ui-sm text-info hover:underline", focusRing)}
              >
                Show all
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {groups.map((group) => (
                <section key={group.urgency}>
                  <div className="mb-1.5 flex items-center gap-2 px-1">
                    <StatusDot tone={group.tone} />
                    <h2 className="text-ui-2xs font-medium uppercase tracking-[0.1em] text-foreground-subtlest">
                      {group.label}
                    </h2>
                    <span className="font-mono text-ui-2xs tabular-nums text-foreground-subtlest">
                      {group.needs.length}
                    </span>
                    <span className="h-px flex-1 bg-border-subtle" />
                  </div>

                  <ul className="space-y-2">
                    {group.needs.map((need) => {
                      const task = taskById.get(need.taskId)
                      const workspace = task ? workspaceById.get(task.workspaceId) : undefined
                      return (
                        <li key={need.id}>
                          <NeedCard need={need} task={task} workspace={workspace} />
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
