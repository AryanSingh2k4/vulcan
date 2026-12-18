import { useState } from "react"
import { ChevronRight, RefreshCw } from "lucide-react"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"
import {
  SettingsActionNotices,
  SettingsBadge,
  SettingsButton,
  SettingsEmptyState,
  SettingsGroupCard,
  SettingsNotice,
  SettingsResourceHeader,
} from "../SettingsControls"

export function SkillsSection() {
  const skills = useVulcanStore((state) => state.skills)
  const engine = useVulcanStore((state) => state.engine)
  const settingsLoading = useVulcanStore((state) => state.settingsLoading)
  const settingsError = useVulcanStore((state) => state.settingsError)
  const settingsMessage = useVulcanStore((state) => state.settingsMessage)
  const refreshSettings = useVulcanStore((state) => state.refreshSettings)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const engineConnected = engine.connected

  return (
    <div className="space-y-4">
      <SettingsActionNotices error={settingsError} message={settingsMessage} />
      {!engineConnected ? (
        <SettingsNotice>
          The local engine is not connected. Skills reported by the engine and workspace skill
          files will appear here when it reconnects.
        </SettingsNotice>
      ) : null}

      <div className="space-y-2">
        <SettingsResourceHeader
          title="Available skills"
          count={skills.length}
          actions={
            <SettingsButton
              type="button"
              variant="outline"
              size="sm"
              disabled={settingsLoading || !engineConnected}
              onClick={() => void refreshSettings()}
              aria-label="Refresh skills"
            >
              <RefreshCw
                className={cn("size-3.5", settingsLoading && "animate-spin")}
                aria-hidden="true"
              />
              Refresh
            </SettingsButton>
          }
        />
        {skills.length === 0 ? (
          <SettingsEmptyState
            title="No skills found"
            description="Skills are discovered from the workspace and the engine profile. Add skill files there and refresh to see them here."
          />
        ) : (
          <SettingsGroupCard>
            {skills.map((skill) => {
              const hasContent = Boolean(skill.content)
              const expanded = hasContent && expandedId === skill.id
              const rowBody = (
                <>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="truncate text-ui-base font-medium text-foreground">
                        {skill.name}
                      </span>
                      {skill.autoinvoke ? (
                        <SettingsBadge variant="accent">Auto-invoke</SettingsBadge>
                      ) : null}
                    </span>
                    {skill.description ? (
                      <span className="block text-ui-base leading-6 text-foreground-subtle">
                        {skill.description}
                      </span>
                    ) : null}
                    {skill.path ? (
                      <span className="block break-all font-mono text-ui-sm text-foreground-subtle">
                        {skill.path}
                      </span>
                    ) : null}
                  </span>
                </>
              )
              return (
                <div key={skill.id} className="border-t border-border first:border-t-0">
                  {hasContent ? (
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-label={`${expanded ? "Hide" : "Show"} content for ${skill.name}`}
                      onClick={() => setExpandedId(expanded ? null : skill.id)}
                      className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-hover focus-visible:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-input-border-focused"
                    >
                      <ChevronRight
                        className={cn(
                          "mt-1 size-4 shrink-0 text-foreground-subtle transition-transform",
                          expanded && "rotate-90",
                        )}
                        aria-hidden="true"
                      />
                      {rowBody}
                    </button>
                  ) : (
                    <div className="flex items-start gap-3 px-4 py-3">
                      <span className="mt-1 size-4 shrink-0" aria-hidden="true" />
                      {rowBody}
                    </div>
                  )}
                  {expanded && skill.content ? (
                    <div className="border-t border-border bg-surface px-4 py-3">
                      <div className="mb-1.5 text-ui-sm font-medium text-foreground-subtle">
                        Content preview
                      </div>
                      <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-background p-3 font-mono text-ui-sm leading-5 text-foreground">
                        {skill.content}
                      </pre>
                    </div>
                  ) : null}
                </div>
              )
            })}
          </SettingsGroupCard>
        )}
      </div>

      <SettingsNotice>
        Skills are read-only in this build. They are discovered from the engine profile and
        workspace skill files; content previews are shown inline when the engine provides them.
      </SettingsNotice>
    </div>
  )
}
