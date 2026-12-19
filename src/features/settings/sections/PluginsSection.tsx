import { LoaderCircle, RefreshCw } from "lucide-react"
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
import { pluginDisplayId } from "../displayHelpers"

export function PluginsSection() {
  const plugins = useVulcanStore((state) => state.plugins)
  const engine = useVulcanStore((state) => state.engine)
  const settingsLoading = useVulcanStore((state) => state.settingsLoading)
  const settingsBusy = useVulcanStore((state) => state.settingsBusy)
  const settingsError = useVulcanStore((state) => state.settingsError)
  const settingsMessage = useVulcanStore((state) => state.settingsMessage)
  const refreshSettings = useVulcanStore((state) => state.refreshSettings)
  const checkPluginUpdates = useVulcanStore((state) => state.checkPluginUpdates)
  const updatePlugin = useVulcanStore((state) => state.updatePlugin)

  const engineConnected = engine.connected
  const controlsDisabled = settingsBusy || !engineConnected

  return (
    <div className="space-y-4">
      <SettingsActionNotices error={settingsError} message={settingsMessage} />
      {!engineConnected ? (
        <SettingsNotice>
          The local engine is not connected. Plugins loaded from the engine configuration will
          appear here when it reconnects.
        </SettingsNotice>
      ) : null}

      <div className="space-y-2">
        <SettingsResourceHeader
          title="Installed plugins"
          count={plugins.length}
          actions={
            <>
              <SettingsButton
                type="button"
                variant="secondary"
                size="sm"
                disabled={controlsDisabled || settingsLoading}
                onClick={() => void checkPluginUpdates()}
                aria-label="Check plugins for updates"
              >
                <LoaderCircle
                  className={cn("size-3.5", settingsBusy && "animate-spin")}
                  aria-hidden="true"
                />
                Check for updates
              </SettingsButton>
              <SettingsButton
                type="button"
                variant="outline"
                size="sm"
                disabled={settingsLoading || !engineConnected}
                onClick={() => void refreshSettings()}
                aria-label="Refresh plugins"
              >
                <RefreshCw
                  className={cn("size-3.5", settingsLoading && "animate-spin")}
                  aria-hidden="true"
                />
                Refresh
              </SettingsButton>
            </>
          }
        />

        {plugins.length === 0 ? (
          <SettingsEmptyState
            title="No plugins loaded"
            description="Plugins are installed and reported by the engine's configuration for this workspace. Nothing is installed yet."
          />
        ) : (
          <SettingsGroupCard>
            {plugins.map((plugin) => (
              <div key={plugin.id} className="border-t border-border px-4 py-3 first:border-t-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="break-all font-mono text-ui-base font-medium text-foreground">
                        {pluginDisplayId(plugin.id)}
                      </span>
                      <SettingsBadge variant="neutral">{plugin.sourceLabel}</SettingsBadge>
                      {plugin.version ? (
                        <SettingsBadge variant="outline">v{plugin.version}</SettingsBadge>
                      ) : null}
                      <SettingsBadge
                        variant={plugin.status === "failed" ? "danger" : "success"}
                      >
                        {plugin.status === "failed" ? "Failed" : "Active"}
                      </SettingsBadge>
                      {plugin.outdated ? (
                        <SettingsBadge variant="warning">Update available</SettingsBadge>
                      ) : null}
                    </div>
                    {plugin.target ? (
                      <p className="break-all font-mono text-ui-sm text-foreground-subtle">
                        {plugin.target}
                      </p>
                    ) : null}
                    {plugin.features.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-ui-sm text-foreground-subtle">Features:</span>
                        {plugin.features.map((feature) => (
                          <SettingsBadge key={feature} variant="outline">
                            {feature}
                          </SettingsBadge>
                        ))}
                      </div>
                    ) : null}
                    {plugin.error ? (
                      <p className="break-words text-ui-sm text-destructive">{plugin.error}</p>
                    ) : null}
                  </div>
                  {plugin.outdated ? (
                    <SettingsButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={controlsDisabled || plugin.updating}
                      onClick={() => void updatePlugin(plugin.id)}
                      aria-label={`Update ${pluginDisplayId(plugin.id)}`}
                    >
                      {plugin.updating ? (
                        <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                      ) : null}
                      {plugin.updating ? "Updating…" : "Update"}
                    </SettingsButton>
                  ) : null}
                </div>
              </div>
            ))}
          </SettingsGroupCard>
        )}
      </div>

      <SettingsNotice>
        Plugins come from the engine configuration and installed packages. Use “Check for updates”
        to refresh version information from their sources.
      </SettingsNotice>
    </div>
  )
}
