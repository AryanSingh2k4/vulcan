import { Bot } from "lucide-react"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import {
  SettingsEmptyState,
  SettingsGroupCard,
  SettingsNotice,
  SettingsResourceHeader,
} from "../SettingsControls"

export function SubagentsSection() {
  const agents = useVulcanStore((state) => state.agents)

  return (
    <div className="space-y-4">
      <SettingsResourceHeader title="Available subagents" count={agents.length} />
      {agents.length > 0 ? (
        <SettingsGroupCard>
          {agents.map((agent) => (
            <div
              key={agent.id}
              className="flex items-start gap-3 border-t border-border px-4 py-3 first:border-t-0"
            >
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface text-foreground-subtle">
                <Bot className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="truncate text-ui-base font-medium text-foreground">
                    {agent.name}
                  </span>
                  <span className="rounded-md bg-surface px-2 py-0.5 text-ui-sm font-medium text-foreground-subtle">
                    {agent.mode}
                  </span>
                </div>
                <p className="mt-1 text-ui-base leading-6 text-foreground-subtle">
                  {agent.description || "No description provided by the engine."}
                </p>
                <p className="mt-1 truncate font-mono text-ui-sm text-foreground-subtle">
                  {agent.id}
                </p>
              </div>
            </div>
          ))}
        </SettingsGroupCard>
      ) : (
        <SettingsEmptyState
          title="No subagents yet"
          description="Agents reported by the local engine will appear here with their name and description."
        />
      )}
      <SettingsNotice>
        Subagents are defined by the engine profile and any workspace agent files. Editing them
        from this page is not available yet.
      </SettingsNotice>
    </div>
  )
}
