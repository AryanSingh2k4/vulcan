import { useCallback, useEffect, useState } from "react"
import { RefreshCw } from "lucide-react"
import { Button } from "../../../components/ui/button"
import {
  getFeatureFlags,
  getLocation,
  getMigrationStatus,
  getServerInfo,
  type EngineFeatureFlags,
  type EngineServerInfo,
} from "../../../lib/engine/extras"
import { inTauri } from "../../../lib/tauri"
import { getLiveClient, useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"
import { baseName } from "../settingsHelpers"
import {
  directoriesDiffer,
  featureFlagEntries,
  summarizeMigrationStatus,
} from "../settingsEngineHelpers"
import {
  SettingsActionNotices,
  SettingsBadge,
  SettingsButton,
  SettingsGroupCard,
  SettingsNotice,
  SettingsResourceHeader,
  SettingsRow,
  SettingsSelect,
} from "../SettingsControls"

type EngineLocation = {
  directory: string
  project?: { id: string; directory: string; canonical: string }
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

function readInterfaceZoom(): number {
  const scale = window.visualViewport?.scale ?? 1
  return Math.round(scale * 100)
}

export function GeneralSection() {
  const [dataDirectory, setDataDirectory] = useState<string | null>(null)
  const [openError, setOpenError] = useState<string | null>(null)
  const desktop = inTauri()
  const zoom = readInterfaceZoom()

  const configShells = useVulcanStore((state) => state.configShells)
  const configState = useVulcanStore((state) => state.configState)
  const settingsBusy = useVulcanStore((state) => state.settingsBusy)
  const settingsLoading = useVulcanStore((state) => state.settingsLoading)
  const settingsError = useVulcanStore((state) => state.settingsError)
  const settingsMessage = useVulcanStore((state) => state.settingsMessage)
  const engine = useVulcanStore((state) => state.engine)
  const workspacePath = useVulcanStore((state) => state.workspacePath)
  const setEngineShell = useVulcanStore((state) => state.setEngineShell)
  const refreshSettings = useVulcanStore((state) => state.refreshSettings)

  const [serverInfo, setServerInfo] = useState<EngineServerInfo | null>(null)
  const [featureFlags, setFeatureFlags] = useState<EngineFeatureFlags | null>(null)
  const [migrationStatus, setMigrationStatus] = useState<unknown>(null)
  const [locationInfo, setLocationInfo] = useState<EngineLocation | null>(null)
  const [serverLoaded, setServerLoaded] = useState(false)
  const [serverLoading, setServerLoading] = useState(false)
  const [serverErrors, setServerErrors] = useState<string[]>([])

  const loadEngineInfo = useCallback(async () => {
    const client = getLiveClient()
    if (!client) {
      setServerErrors([])
      return
    }
    setServerLoading(true)
    try {
      const directory = useVulcanStore.getState().workspacePath || undefined
      const [serverResult, flagsResult, migrationResult, locationResult] =
        await Promise.allSettled([
          getServerInfo(client),
          getFeatureFlags(client, directory),
          getMigrationStatus(client),
          getLocation(client),
        ])
      const errors: string[] = []
      if (serverResult.status === "fulfilled") {
        setServerInfo(serverResult.value)
      } else {
        setServerInfo(null)
        errors.push(`Server info failed: ${messageOf(serverResult.reason)}`)
      }
      if (flagsResult.status === "fulfilled") {
        setFeatureFlags(flagsResult.value)
      } else {
        setFeatureFlags(null)
        errors.push(`Feature flags failed: ${messageOf(flagsResult.reason)}`)
      }
      if (migrationResult.status === "fulfilled") {
        setMigrationStatus(migrationResult.value)
      } else {
        setMigrationStatus(null)
        errors.push(`Migration status failed: ${messageOf(migrationResult.reason)}`)
      }
      if (locationResult.status === "fulfilled") {
        setLocationInfo(locationResult.value)
      } else {
        setLocationInfo(null)
        errors.push(`Location failed: ${messageOf(locationResult.reason)}`)
      }
      setServerErrors(errors)
    } finally {
      setServerLoading(false)
      setServerLoaded(true)
    }
  }, [])

  useEffect(() => {
    if (!desktop) return
    let cancelled = false
    void import("@tauri-apps/api/path")
      .then((path) => path.appDataDir())
      .then((directory) => {
        if (!cancelled) setDataDirectory(directory)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [desktop])

  useEffect(() => {
    if (!engine.connected) return
    void loadEngineInfo()
  }, [engine.connected, engine.baseUrl, workspacePath, loadEngineInfo])

  async function openDataDirectory() {
    if (!dataDirectory) return
    setOpenError(null)
    try {
      const { revealItemInDir } = await import("@tauri-apps/plugin-opener")
      await revealItemInDir(dataDirectory)
    } catch (error) {
      setOpenError(error instanceof Error ? error.message : String(error))
    }
  }

  async function refreshEngineDetails() {
    await Promise.all([refreshSettings(), loadEngineInfo()])
  }

  const currentShell = configState.shell ?? ""
  const shellOptions = configShells.map((path) => ({
    value: path,
    label: baseName(path),
  }))
  if (currentShell && !shellOptions.some((option) => option.value === currentShell)) {
    shellOptions.unshift({ value: currentShell, label: baseName(currentShell) })
  }
  if (!currentShell) {
    shellOptions.unshift({ value: "", label: "Engine default" })
  }
  const shellAvailable = configShells.length > 0

  const flagEntries = featureFlagEntries(featureFlags)
  const migrationSummary = summarizeMigrationStatus(migrationStatus)
  const configuredDirectory = workspacePath || engine.workspace || ""
  const showLocationRow =
    Boolean(locationInfo?.directory) &&
    directoriesDiffer(configuredDirectory, locationInfo?.directory)
  const flagsFailed = serverErrors.some((message) => message.startsWith("Feature flags failed:"))
  const serverFailed = serverErrors.some((message) => message.startsWith("Server info failed:"))
  const refreshingDetails = serverLoading || settingsLoading

  return (
    <div className="space-y-4">
      <SettingsActionNotices error={settingsError} message={settingsMessage} />
      <SettingsGroupCard>
        <SettingsRow
          label="Language"
          description="Vulcan ships with English only for now. More languages will appear here when translations land."
          control={
            <SettingsSelect
              ariaLabel="Language"
              value="English"
              disabled
              options={[{ value: "English", label: "English" }]}
            />
          }
        />
        <SettingsRow
          label="Interface zoom"
          description="Read-only. Zoom follows the display scale configured in your operating system."
          control={
            <span className="text-ui-base font-medium tabular-nums text-foreground">{zoom}%</span>
          }
        />
        <SettingsRow
          label="Terminal shell"
          description={
            shellAvailable
              ? "Shell used by the local engine for terminal and shell commands."
              : "Shell availability is reported by the local engine. No shells were reported, so the setting cannot be changed here."
          }
          control={
            shellAvailable ? (
              <SettingsSelect
                ariaLabel="Terminal shell"
                value={currentShell}
                disabled={settingsBusy || settingsLoading}
                options={shellOptions}
                onChange={(value) => void setEngineShell(value)}
              />
            ) : (
              <span className="min-w-0 break-words text-right font-mono text-ui-sm text-foreground-subtle">
                {currentShell ? baseName(currentShell) : "Not reported"}
              </span>
            )
          }
        />
        <SettingsRow
          label="Open data directory"
          description={
            desktop ? (
              dataDirectory ? (
                openError ? (
                  <span className="text-destructive">{openError}</span>
                ) : (
                  <>
                    Sessions, engine config and logs live in{" "}
                    <span className="break-all font-mono text-ui-sm">{dataDirectory}</span>.
                  </>
                )
              ) : (
                "Resolving the data directory…"
              )
            ) : (
              "Only available in the desktop app."
            )
          }
          control={
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={!desktop || !dataDirectory}
              onClick={() => void openDataDirectory()}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
            >
              Open data directory
            </Button>
          }
        />
      </SettingsGroupCard>

      {!shellAvailable ? (
        <SettingsNotice>
          The engine has not reported any available shells for this machine. Start the desktop app
          with the local engine to choose a terminal shell.{" "}
          <button
            type="button"
            onClick={() => void refreshSettings()}
            disabled={settingsLoading}
            className="font-medium underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused disabled:opacity-60"
          >
            Refresh engine data
          </button>
        </SettingsNotice>
      ) : null}

      <div className="space-y-2">
        <h3 className="text-ui-base font-medium text-foreground">Engine</h3>
        {engine.connected ? (
          <SettingsGroupCard>
            <SettingsRow
              label="Status"
              description="The local engine is connected and serving this workspace."
              control={<SettingsBadge variant="success">Connected</SettingsBadge>}
            />
            <SettingsRow
              label="Version"
              description="OpenCode engine version reported at startup."
              control={
                <span className="truncate font-mono text-ui-sm text-foreground">
                  {engine.version ?? "Unknown"}
                </span>
              }
            />
            <SettingsRow
              label="Workspace"
              description="Project folder served by the engine."
              control={
                <span className="min-w-0 break-all text-right font-mono text-ui-sm text-foreground-subtle">
                  {workspacePath || engine.workspace || "Not reported"}
                </span>
              }
            />
            <SettingsRow
              label="Base URL"
              description="Local HTTP endpoint for the engine."
              control={
                <span className="min-w-0 break-all text-right font-mono text-ui-sm text-foreground-subtle">
                  {engine.baseUrl ?? "Not reported"}
                </span>
              }
            />
          </SettingsGroupCard>
        ) : (
          <SettingsNotice>
            The local engine is not connected. Version, workspace path, and base URL will appear
            here once the desktop app connects to the engine.
          </SettingsNotice>
        )}
      </div>

      <div className="space-y-2">
        <SettingsResourceHeader
          title="Engine server"
          actions={
            <SettingsButton
              type="button"
              variant="outline"
              size="sm"
              disabled={refreshingDetails || !engine.connected}
              onClick={() => void refreshEngineDetails()}
              aria-label="Refresh engine server details"
            >
              <RefreshCw
                className={cn("size-3.5", refreshingDetails && "animate-spin")}
                aria-hidden="true"
              />
              Refresh
            </SettingsButton>
          }
        />
        {!engine.connected ? (
          <SettingsNotice>
            The local engine is not connected. Server process details, feature flags, and migration
            status will appear here once it connects.
          </SettingsNotice>
        ) : (
          <>
            {serverLoading && !serverLoaded ? (
              <SettingsNotice>Loading engine server details…</SettingsNotice>
            ) : null}
            {serverErrors.length > 0 ? (
              <SettingsNotice tone="error">{serverErrors.join(" ")}</SettingsNotice>
            ) : null}
            {serverLoaded ? (
              <>
                <SettingsGroupCard>
                  <SettingsRow
                    label="Process ID"
                    description="Operating system process id of the engine server."
                    control={
                      <span className="truncate font-mono text-ui-sm text-foreground-subtle">
                        {!serverFailed && typeof serverInfo?.pid === "number"
                          ? String(serverInfo.pid)
                          : "Not reported"}
                      </span>
                    }
                  />
                  <SettingsRow
                    label="Hostname"
                    description="Machine hostname reported by the engine server."
                    control={
                      <span className="min-w-0 break-all text-right font-mono text-ui-sm text-foreground-subtle">
                        {!serverFailed && serverInfo?.hostname
                          ? serverInfo.hostname
                          : "Not reported"}
                      </span>
                    }
                  />
                  <SettingsRow
                    label="Server URLs"
                    description="Network addresses the engine server is listening on."
                    control={
                      <span className="min-w-0 break-all text-right font-mono text-ui-sm text-foreground-subtle">
                        {!serverFailed && serverInfo?.urls?.length
                          ? serverInfo.urls.join(", ")
                          : "Not reported"}
                      </span>
                    }
                  />
                  <SettingsRow
                    label="Temporary path"
                    description="Scratch directory the engine server uses for temporary files."
                    control={
                      <span className="min-w-0 break-all text-right font-mono text-ui-sm text-foreground-subtle">
                        {!serverFailed && serverInfo?.paths?.tmp
                          ? serverInfo.paths.tmp
                          : "Not reported"}
                      </span>
                    }
                  />
                  <SettingsRow
                    label="Persistent PTY"
                    description="Whether the engine supports persistent pseudo-terminals."
                    control={
                      !serverFailed &&
                      typeof serverInfo?.capabilities?.persistentPty === "boolean" ? (
                        <SettingsBadge
                          variant={
                            serverInfo.capabilities.persistentPty ? "success" : "outline"
                          }
                        >
                          {serverInfo.capabilities.persistentPty ? "Supported" : "Not supported"}
                        </SettingsBadge>
                      ) : (
                        <span className="text-ui-sm text-foreground-subtle">Not reported</span>
                      )
                    }
                  />
                  <SettingsRow
                    label="Migration status"
                    description={
                      migrationSummary.detail ??
                      "Workspace migration status reported by the engine."
                    }
                    control={
                      <SettingsBadge variant={migrationSummary.tone}>
                        {migrationSummary.label}
                      </SettingsBadge>
                    }
                  />
                  {showLocationRow && locationInfo?.directory ? (
                    <SettingsRow
                      label="Engine location"
                      description="Directory reported by the engine location endpoint, which differs from the workspace path."
                      control={
                        <span className="min-w-0 break-all text-right font-mono text-ui-sm text-foreground-subtle">
                          {locationInfo.directory}
                        </span>
                      }
                    />
                  ) : null}
                </SettingsGroupCard>

                <div className="space-y-2 pt-1">
                  <h4 className="text-ui-base font-medium text-foreground">Feature flags</h4>
                  {flagEntries.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {flagEntries.map((flag) => (
                        <SettingsBadge
                          key={flag.key}
                          variant={flag.enabled ? "success" : "outline"}
                        >
                          <span className="font-mono">{flag.key}</span>
                          {flag.enabled ? ": enabled" : ": disabled"}
                        </SettingsBadge>
                      ))}
                    </div>
                  ) : (
                    <SettingsNotice>
                      {flagsFailed
                        ? "Feature flags could not be loaded from the engine."
                        : "The engine reported no feature flags for this workspace."}
                    </SettingsNotice>
                  )}
                </div>
              </>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}
