import { useEffect, useState } from "react"
import { Button } from "../../../components/ui/button"
import { inTauri } from "../../../lib/tauri"
import {
  SettingsGroupCard,
  SettingsRow,
  SettingsSelect,
} from "../SettingsControls"

function detectTerminalShell(): string {
  const userAgent = navigator.userAgent
  if (/Windows/i.test(userAgent)) return "PowerShell"
  if (/Macintosh|Mac OS X/i.test(userAgent)) return "zsh"
  return "bash"
}

function readInterfaceZoom(): number {
  const scale = window.visualViewport?.scale ?? 1
  return Math.round(scale * 100)
}

export function GeneralSection() {
  const [dataDirectory, setDataDirectory] = useState<string | null>(null)
  const [openError, setOpenError] = useState<string | null>(null)
  const desktop = inTauri()
  const shell = detectTerminalShell()
  const zoom = readInterfaceZoom()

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

  return (
    <div className="space-y-4">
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
            >
              Open data directory
            </Button>
          }
        />
        <SettingsRow
          label="Terminal shell"
          description="Detected from your platform. Vulcan uses the shell provided by the local engine."
          control={
            <SettingsSelect
              ariaLabel="Terminal shell"
              value={shell}
              disabled
              options={[{ value: shell, label: shell }]}
            />
          }
        />
      </SettingsGroupCard>
    </div>
  )
}
