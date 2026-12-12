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
    description: "Select a file from the navigation",
    icon: Folder,
    available: false,
  },
  {
    id: "browser",
    title: "Browser",
    description: "Browse websites and preview apps.",
    icon: Globe2,
    available: false,
  },
  {
    id: "terminal",
    title: "Terminal",
    description: "Run commands and view output.",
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
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-foreground-subtlest" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search files or enter a URL"
            className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-ui-base text-foreground outline-none placeholder:text-foreground-subtlest focus:border-border-strong"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        <div className="mb-1.5 flex items-center justify-between px-1">
          <span className="text-ui-sm font-medium text-foreground">Open</span>
        </div>

        <div className="space-y-0.5">
          {filtered.map((row) => {
            const Icon = row.icon
            return (
              <button
                key={row.id}
                onClick={() => row.tab && setWorkbenchTab(row.tab)}
                disabled={!row.available}
                className={cn(
                  "group flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors",
                  row.available
                    ? "hover:bg-surface/60"
                    : "cursor-default opacity-55",
                )}
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-border bg-surface text-foreground-subtle">
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-ui-base font-medium text-foreground">
                    {row.title}
                  </span>
                  <span className="block truncate text-ui-sm text-foreground-subtle">
                    {row.description}
                  </span>
                </span>
                {row.available ? (
                  <span className="shrink-0 rounded-full border border-border bg-surface px-2.5 py-0.5 text-ui-xs text-foreground-subtle transition-colors group-hover:bg-surface-hover group-hover:text-foreground">
                    Open
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-tag px-2 py-0.5 text-ui-2xs text-foreground-subtlest">
                    Soon
                  </span>
                )}
                <ChevronRight className="size-3.5 shrink-0 text-foreground-subtlest opacity-0 transition-opacity group-hover:opacity-100" />
              </button>
            )
          })}
        </div>

        <div className="mt-5 border-t border-border-subtle pt-3">
          <div className="mb-1.5 flex items-center justify-between px-1">
            <span className="text-ui-sm font-medium text-foreground">App plugins</span>
            <span className="text-ui-2xs text-foreground-subtlest">1 installed</span>
          </div>
          <div className="flex items-center gap-3 rounded-lg px-2 py-2 opacity-55">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface text-ui-2xs font-medium text-foreground-subtle">
              PDF
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-ui-base font-medium text-foreground">PDF</span>
              <span className="block text-ui-sm text-foreground-subtle">View PDF files in the side pane.</span>
            </span>
            <span className="rounded-full bg-tag px-2 py-0.5 text-ui-2xs text-foreground-subtlest">
              Soon
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
