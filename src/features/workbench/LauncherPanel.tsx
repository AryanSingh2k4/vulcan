import {
  Activity,
  AlarmClock,
  Blocks,
  Cable,
  ChevronRight,
  Folder,
  GitPullRequest,
  Globe2,
  KeyRound,
  ListChecks,
  Lock,
  Puzzle,
  Search,
  ShieldCheck,
  SquareTerminal,
  Workflow,
} from "lucide-react"
import { useMemo, useState } from "react"
import type { LucideIcon } from "lucide-react"
import { Button } from "../../components/ui/button"
import { StatusDot } from "../../components/ui/status-dot"
import type { WorkbenchTab } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { openSettingsSection } from "../layout/settingsLink"
import type { SettingsDeepLinkSection } from "../layout/settingsLink"
import { pluginDisplayId } from "../settings/displayHelpers"

interface LauncherRow {
  id: string
  title: string
  description: string
  icon: LucideIcon
  tab?: Exclude<WorkbenchTab, "launcher">
  settings?: SettingsDeepLinkSection
}

const rows: LauncherRow[] = [
  {
    id: "files",
    title: "Files",
    description: "Browse and open workspace files.",
    icon: Folder,
    tab: "files",
  },
  {
    id: "browser",
    title: "Browser",
    description: "Browse websites and preview apps.",
    icon: Globe2,
    tab: "browser",
  },
  {
    id: "jobs",
    title: "Jobs",
    description: "Monitor shell commands and background jobs run by the engine.",
    icon: Activity,
    tab: "jobs",
  },
  {
    id: "terminal",
    title: "Terminal",
    description: "Open the workspace terminal.",
    icon: SquareTerminal,
    tab: "terminal",
  },
  {
    id: "review",
    title: "Review",
    description: "Review code changes and diffs.",
    icon: GitPullRequest,
    tab: "changes",
  },
  {
    id: "plan",
    title: "Plan",
    description: "Follow the agent's execution plan.",
    icon: Workflow,
    tab: "plan",
  },
  {
    id: "tasks",
    title: "Tasks",
    description: "Track what the agent is doing.",
    icon: ListChecks,
    tab: "tasks",
  },
  {
    id: "providers",
    title: "Providers",
    description: "Manage model providers, credentials, and integrations.",
    icon: KeyRound,
    settings: "providers",
  },
  {
    id: "permissions",
    title: "Permissions",
    description: "Review saved permission rules and pending approvals.",
    icon: ShieldCheck,
    settings: "permissions",
  },
  {
    id: "websearch",
    title: "Web search",
    description: "Check search providers and test live queries.",
    icon: Search,
    settings: "websearch",
  },
  {
    id: "secrets",
    title: "Secrets",
    description: "Manage environment secrets stored by the engine.",
    icon: Lock,
    settings: "secrets",
  },
  {
    id: "automations",
    title: "Automations",
    description: "Manage scheduled prompts and recurring agent work.",
    icon: AlarmClock,
    settings: "automations",
  },
  {
    id: "mcp",
    title: "MCP servers",
    description: "Configure Model Context Protocol servers and tools.",
    icon: Cable,
    settings: "mcp",
  },
  {
    id: "plugins",
    title: "Plugins",
    description: "Inspect engine plugins and updates.",
    icon: Blocks,
    settings: "plugins",
  },
]

const pillClassName =
  "inline-flex h-6 shrink-0 items-center justify-center gap-1 rounded-full border border-transparent bg-secondary px-2 text-ui-base/relaxed font-medium text-foreground"

const rowClassName =
  "group flex w-full min-w-0 items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"

const chevronClassName =
  "size-3.5 shrink-0 text-foreground-subtlest opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"

export function LauncherPanel() {
  const setWorkbenchTab = useVulcanStore((state) => state.setWorkbenchTab)
  const plugins = useVulcanStore((state) => state.plugins)
  const [query, setQuery] = useState("")

  const needle = query.trim().toLowerCase()

  const filtered = useMemo(() => {
    if (!needle) return rows
    return rows.filter((row) =>
      `${row.title} ${row.description}`.toLowerCase().includes(needle),
    )
  }, [needle])

  const filteredPlugins = useMemo(() => {
    if (!needle) return plugins
    return plugins.filter((plugin) =>
      `${pluginDisplayId(plugin.id)} ${plugin.target ?? ""} ${plugin.sourceLabel} ${plugin.version ?? ""} ${plugin.status} plugin`
        .toLowerCase()
        .includes(needle),
    )
  }, [needle, plugins])

  const managePluginsVisible =
    !needle || "manage plugins settings engine".toLowerCase().includes(needle)
  const emptyPluginsVisible =
    !needle ||
    "no engine plugins loaded manage plugins".toLowerCase().includes(needle)
  const showPluginsSection =
    plugins.length === 0
      ? emptyPluginsVisible
      : filteredPlugins.length > 0 || managePluginsVisible

  function openRow(row: LauncherRow) {
    if (row.tab) {
      setWorkbenchTab(row.tab)
      return
    }
    if (row.settings) openSettingsSection(row.settings)
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 px-3 pt-3">
        <div className="relative min-w-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tools"
            aria-label="Search tools"
            spellCheck={false}
            className="h-9 w-full rounded-xl border border-input-border bg-input pl-9 pr-3 text-ui-base text-foreground outline-none placeholder:text-foreground-subtlest hover:border-input-border-hover focus:border-input-border-focused focus-visible:ring-2 focus-visible:ring-input-border-focused"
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
                  onClick={() => openRow(row)}
                  className={rowClassName}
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
                  <span className={pillClassName}>Open</span>
                  <ChevronRight className={chevronClassName} aria-hidden="true" />
                </button>
              )
            })}
            {filtered.length === 0 ? (
              <div className="px-2 py-2 text-ui-sm text-foreground-subtle">
                No matching tools
              </div>
            ) : null}
          </div>
        </section>

        {showPluginsSection ? (
          <section className="mt-6 min-w-0 border-t border-border/50 pt-4">
            <div className="mb-2 flex items-center justify-between pl-2">
              <h2 className="text-ui-lg font-semibold text-foreground">Engine plugins</h2>
            </div>

            {plugins.length === 0 ? (
              <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-border/60 bg-surface px-3 py-2.5">
                <span className="flex min-w-0 items-center gap-2 text-ui-sm text-foreground-subtle">
                  <Puzzle className="size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">No engine plugins loaded</span>
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => openSettingsSection("plugins")}
                  className="shrink-0 focus-visible:ring-2 focus-visible:ring-input-border-focused"
                >
                  Manage plugins
                </Button>
              </div>
            ) : (
              <div className="grid min-w-0 grid-cols-1 gap-x-8 gap-y-1">
                {filteredPlugins.map((plugin) => {
                  const title = pluginDisplayId(plugin.id) || plugin.target || "Plugin"
                  const description = [
                    plugin.sourceLabel,
                    plugin.version,
                    plugin.status === "failed" ? "Failed" : "Active",
                  ]
                    .filter(Boolean)
                    .join(" · ")
                  return (
                    <button
                      key={plugin.id}
                      type="button"
                      onClick={() => openSettingsSection("plugins")}
                      className={rowClassName}
                    >
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface">
                        <Puzzle className="size-6 text-foreground-subtle" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="truncate text-ui-base font-semibold text-foreground">
                            {title}
                          </span>
                          <span aria-hidden="true" className="flex shrink-0 items-center">
                            <StatusDot
                              tone={plugin.status === "failed" ? "danger" : "success"}
                            />
                          </span>
                        </span>
                        <span className="mt-0.5 block truncate text-ui-sm text-foreground-subtle">
                          {description}
                        </span>
                      </span>
                      <span className={pillClassName}>Open</span>
                      <ChevronRight className={chevronClassName} aria-hidden="true" />
                    </button>
                  )
                })}

                {managePluginsVisible ? (
                  <button
                    type="button"
                    onClick={() => openSettingsSection("plugins")}
                    className={rowClassName}
                  >
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface">
                      <Blocks className="size-6 text-foreground-subtle" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-ui-base font-semibold text-foreground">
                        Manage plugins
                      </span>
                      <span className="mt-0.5 block truncate text-ui-sm text-foreground-subtle">
                        Inspect engine plugins, updates, and status.
                      </span>
                    </span>
                    <span className={pillClassName}>Manage</span>
                    <ChevronRight className={chevronClassName} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            )}
          </section>
        ) : null}
      </div>
    </div>
  )
}
