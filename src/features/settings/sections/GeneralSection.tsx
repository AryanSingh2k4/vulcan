import { useEffect, useState } from "react"
import { Button } from "../../../components/ui/button"
import { inTauri } from "../../../lib/tauri"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import { baseName } from "../settingsHelpers"
import {
  SettingsActionNotices,
  SettingsBadge,
  SettingsGroupCard,
  SettingsNotice,
  SettingsRow,
  SettingsSelect,
} from "../SettingsControls"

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
    </div>
  )
}
