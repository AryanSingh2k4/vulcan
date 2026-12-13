import { Inbox } from "lucide-react"
import { useState } from "react"
import { StatusDot, type DotTone } from "../../components/ui/status-dot"
import type { Need, Urgency } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { NeedCard } from "./NeedCard"

type FilterId = "all" | "approval" | "review" | "failed" | "question"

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

  const taskById = new Map(tasks.map((task) => [task.id, task]))
  const workspaceById = new Map(workspaces.map((workspace) => [workspace.id, workspace]))

  const counts: Record<FilterId, number> = {
    all: 0,
    approval: 0,
    review: 0,
    failed: 0,
    question: 0,
  }
  for (const need of needs) {
    counts.all += 1
    if (need.kind !== "stalled") counts[need.kind] += 1
  }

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
          "flex h-12 shrink-0 items-center gap-2.5 border-b border-border/50 px-4",
          // Clear the floating top overlay when the sidebar is collapsed.
          !sidebarOpen && "pl-[152px]",
        )}
      >
        <Inbox className="size-4 text-foreground-subtle" />
        <h1 className="text-ui-base font-medium text-foreground">Needs you</h1>
        <span className="font-mono text-ui-xs tabular-nums text-foreground-subtlest">
          {needs.length}
        </span>

        <div className="ml-auto flex items-center gap-1">
          {FILTERS.map((item) => {
            const active = filter === item.id
            return (
              <button
                key={item.id}
                onClick={() => setFilter(item.id)}
                className={cn(
                  "flex h-7 items-center gap-1.5 rounded-full px-2.5 text-ui-base transition-colors",
                  active
                    ? "bg-selected text-foreground"
                    : "text-foreground-subtle hover:bg-hover hover:text-foreground",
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
          {needs.length === 0 ? (
            <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
              <Inbox className="size-5 text-foreground-subtlest" />
              <h2 className="mt-3 text-ui-base font-medium text-foreground">You’re all caught up</h2>
              <p className="mt-1 max-w-xs text-ui-sm text-foreground-subtle">
                Approvals, reviews, and questions will land here when an agent needs you.
              </p>
              <button
                onClick={() => setView("task")}
                className="mt-4 text-ui-sm text-info hover:underline"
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
                onClick={() => setFilter("all")}
                className="mt-4 text-ui-sm text-info hover:underline"
              >
                Show all
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {groups.map((group) => (
                <section key={group.urgency}>
                  <div className="mb-1 flex items-center gap-2 px-2">
                    <StatusDot tone={group.tone} />
                    <h2 className="text-ui-2xs font-medium uppercase tracking-[0.1em] text-foreground-subtlest">
                      {group.label}
                    </h2>
                    <span className="font-mono text-ui-2xs tabular-nums text-foreground-subtlest">
                      {group.needs.length}
                    </span>
                    <span className="h-px flex-1 bg-border-subtle" />
                  </div>

                  <ul>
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
