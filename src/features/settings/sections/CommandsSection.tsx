import { RefreshCw } from "lucide-react"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"
import {
  SettingsActionNotices,
  SettingsButton,
  SettingsEmptyState,
  SettingsGroupCard,
  SettingsNotice,
  SettingsResourceHeader,
} from "../SettingsControls"

export function CommandsSection() {
  const commands = useVulcanStore((state) => state.commands)
  const engine = useVulcanStore((state) => state.engine)
  const settingsLoading = useVulcanStore((state) => state.settingsLoading)
  const settingsError = useVulcanStore((state) => state.settingsError)
  const settingsMessage = useVulcanStore((state) => state.settingsMessage)
  const refreshSettings = useVulcanStore((state) => state.refreshSettings)

  const engineConnected = engine.connected

  return (
    <div className="space-y-4">
      <SettingsActionNotices error={settingsError} message={settingsMessage} />
      {!engineConnected ? (
        <SettingsNotice>
          The local engine is not connected. Commands exposed by the engine will appear here when it
          reconnects.
        </SettingsNotice>
      ) : null}

      <div className="space-y-2">
        <SettingsResourceHeader
          title="Available commands"
          count={commands.length}
          actions={
            <SettingsButton
              type="button"
              variant="outline"
              size="sm"
              disabled={settingsLoading || !engineConnected}
              onClick={() => void refreshSettings()}
              aria-label="Refresh commands"
            >
              <RefreshCw
                className={cn("size-3.5", settingsLoading && "animate-spin")}
                aria-hidden="true"
              />
              Refresh
            </SettingsButton>
          }
        />
        {commands.length === 0 ? (
          <SettingsEmptyState
            title="No commands found"
            description="Slash commands come from the engine and workspace command files. Add one there and refresh to see it here."
          />
        ) : (
          <SettingsGroupCard>
            {commands.map((command) => (
              <div
                key={command.name}
                className="flex flex-col gap-1 border-t border-border px-4 py-3 first:border-t-0 sm:flex-row sm:items-baseline sm:gap-4"
              >
                <span className="shrink-0 font-mono text-ui-base font-medium text-foreground">
                  /{command.name}
                </span>
                <p className="min-w-0 flex-1 text-ui-base leading-6 text-foreground-subtle">
                  {command.description || "No description provided by the engine."}
                </p>
              </div>
            ))}
          </SettingsGroupCard>
        )}
      </div>

      <SettingsNotice>
        Type <code className="font-mono text-foreground">/name</code> in the composer to run a
        command through the engine. Commands are read-only here; edit the command files in the
        workspace or engine profile to change them.
      </SettingsNotice>
    </div>
  )
}
