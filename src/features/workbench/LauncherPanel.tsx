import {
  Boxes,
  ChevronRight,
  Folder,
  GitPullRequest,
  Globe2,
  ListChecks,
  MessageSquare,
  Search,
  SquareTerminal,
  Workflow,
} from "lucide-react"
import { useMemo, useState } from "react"
import type { LucideIcon } from "lucide-react"
import type { WorkbenchTab } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"

interface LauncherRow {
  id: string
  title: string
  description: string
  icon: LucideIcon
  tab?: Exclude<WorkbenchTab, "launcher">
  available: boolean
}

const rows: LauncherRow[] = [
  {
    id: "files",
    title: "Files",
    description: "Browse and open workspace files.",
    icon: Folder,
    tab: "files",
    available: true,
  },
  {
    id: "browser",
    title: "Browser",
    description: "Browse websites and preview apps.",
    icon: Globe2,
    tab: "browser",
    available: true,
  },
  {
    id: "terminal",
    title: "Terminal",
    description: "Open the workspace terminal.",
    icon: SquareTerminal,
    tab: "terminal",
    available: true,
  },
  {
    id: "review",
    title: "Review",
    description: "Review code changes and diffs.",
    icon: GitPullRequest,
    tab: "changes",
    available: true,
  },
  {
    id: "plan",
    title: "Plan",
    description: "Follow the agent's execution plan.",
    icon: Workflow,
    tab: "plan",
    available: true,
  },
  {
    id: "tasks",
    title: "Tasks",
    description: "Track what the agent is doing.",
    icon: ListChecks,
    tab: "tasks",
    available: true,
  },
  {
    id: "sites",
    title: "Sites",
    description: "View sites, deployments, and usage.",
    icon: Boxes,
    available: false,
  },
  {
    id: "side-conversation",
    title: "Side conversation",
    description: "Continue a conversation in the side pane.",
    icon: MessageSquare,
    available: false,
  },
]

export function LauncherPanel() {
  const setWorkbenchTab = useVulcanStore((state) => state.setWorkbenchTab)
  const [query, setQuery] = useState("")

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return rows
    return rows.filter((row) =>
      `${row.title} ${row.description}`.toLowerCase().includes(needle),
    )
  }, [query])

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 px-3 pt-3">
        <div className="relative min-w-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search files or enter a URL"
            className="h-9 w-full rounded-xl border border-input-border bg-input pl-9 pr-3 text-ui-base text-foreground outline-none placeholder:text-foreground-subtlest hover:border-input-border-hover focus:border-input-border-focused"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-4">
        <section className="min-w-0">
          <div className="mb-2 flex items-center justify-between pl-2">
            <h2 className="text-ui-lg font-semibold text-foreground">Open</h2>
          </div>
          <div className="grid min-w-0 grid-cols-1 gap-x-8 gap-y-1">
            {filtered.map((row) => {
              const Icon = row.icon
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => row.tab && setWorkbenchTab(row.tab)}
                  disabled={!row.available}
                  className={cn(
                    "group flex w-full min-w-0 items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors",
                    row.available
                      ? "hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
                      : "cursor-default opacity-55",
                  )}
                >
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface">
                    <Icon className="size-6 text-foreground-subtle" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-ui-base font-semibold text-foreground">
                      {row.title}
                    </span>
                    <span className="mt-0.5 block truncate text-ui-sm text-foreground-subtle">
                      {row.description}
                    </span>
                  </span>
                  {row.available ? (
                    <span className="inline-flex h-6 shrink-0 items-center justify-center gap-1 rounded-full border border-transparent bg-secondary px-2 text-ui-base/relaxed font-medium text-foreground">
                      Open
                    </span>
                  ) : (
                    <span className="inline-flex h-4 shrink-0 items-center rounded-sm bg-tag px-1 text-ui-xs font-medium text-foreground-subtle">
                      Soon
                    </span>
                  )}
                  <ChevronRight className="size-3.5 shrink-0 text-foreground-subtlest opacity-0 transition-opacity group-hover:opacity-100" />
                </button>
              )
            })}
          </div>
        </section>

        <section className="mt-6 min-w-0 border-t border-border/50 pt-4">
          <div className="mb-2 flex items-center justify-between pl-2">
            <h2 className="text-ui-lg font-semibold text-foreground">App plugins</h2>
          </div>
          <div className="flex w-full min-w-0 items-center gap-3 rounded-xl px-2 py-2.5 opacity-55">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface text-ui-xs font-semibold text-foreground-subtle">
              PDF
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-ui-base font-semibold text-foreground">PDF</span>
              <span className="mt-0.5 block truncate text-ui-sm text-foreground-subtle">
                View PDF files in the side pane.
              </span>
            </span>
            <span className="inline-flex h-4 shrink-0 items-center rounded-sm bg-tag px-1 text-ui-xs font-medium text-foreground-subtle">
              Soon
            </span>
          </div>
        </section>
      </div>
    </div>
  )
}
