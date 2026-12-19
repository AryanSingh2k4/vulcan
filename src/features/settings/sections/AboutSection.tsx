import { useEffect, useState } from "react"
import { ExternalLink } from "lucide-react"
import { VulcanMark } from "../../../components/brand/VulcanMark"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import { inTauri, invoke } from "../../../lib/tauri"
import { openExternalUrl } from "../connections/openExternalUrl"
import {
  SettingsActionNotices,
  SettingsBadge,
  SettingsButton,
  SettingsGroupCard,
  SettingsRow,
} from "../SettingsControls"

const FALLBACK_APP_VERSION = "0.6.0"

const OPENCODE_LINKS = [
  { label: "opencode.ai", url: "https://opencode.ai" },
  { label: "github.com/sst/opencode", url: "https://github.com/sst/opencode" },
] as const

const CREDITS = [
  { name: "OpenCode", detail: "Open-source coding agent engine that powers Vulcan." },
  { name: "Tauri", detail: "Native desktop shell." },
  { name: "React", detail: "User interface library." },
  { name: "Vite", detail: "Build tooling and development server." },
  { name: "Tailwind CSS", detail: "Styling system." },
  { name: "lucide-react", detail: "Interface icons." },
  { name: "Inter & JetBrains Mono", detail: "Interface fonts via Fontsource." },
] as const

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function AboutSection() {
  const engine = useVulcanStore((state) => state.engine)
  const [appVersion, setAppVersion] = useState(FALLBACK_APP_VERSION)
  const [linkError, setLinkError] = useState<string | null>(null)

  useEffect(() => {
    if (!inTauri()) return
    let cancelled = false
    void invoke<string>("app_version")
      .then((value) => {
        if (cancelled) return
        if (typeof value === "string" && value.trim()) setAppVersion(value.trim())
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [])

  async function handleOpenLink(url: string) {
    setLinkError(null)
    try {
      await openExternalUrl(url)
    } catch (error) {
      setLinkError(messageOf(error))
    }
  }

  return (
    <div className="space-y-4">
      <SettingsActionNotices error={linkError} onDismiss={() => setLinkError(null)} />

      <SettingsGroupCard>
        <div className="flex items-center gap-3 px-4 py-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-border bg-surface">
            <VulcanMark size="lg" />
          </span>
          <div className="min-w-0">
            <div className="text-ui-base font-semibold text-foreground">Vulcan</div>
            <div className="text-ui-sm text-foreground-subtle">Version {appVersion}</div>
          </div>
        </div>
      </SettingsGroupCard>

      <div className="space-y-2">
        <h3 className="text-ui-base font-medium text-foreground">Engine</h3>
        <SettingsGroupCard>
          <SettingsRow
            label="Status"
            description="Whether the local engine is connected for this workspace."
            control={
              <SettingsBadge variant={engine.connected ? "success" : "neutral"}>
                {engine.connected ? "Connected" : "Not connected"}
              </SettingsBadge>
            }
          />
          {engine.connected ? (
            <SettingsRow
              label="Version"
              description="Engine version reported by the local engine."
              control={
                <span className="truncate font-mono text-ui-sm text-foreground">
                  {engine.version ?? "Unknown"}
                </span>
              }
            />
          ) : null}
        </SettingsGroupCard>
      </div>

      <div className="space-y-2">
        <h3 className="text-ui-base font-medium text-foreground">Built on OpenCode</h3>
        <SettingsGroupCard>
          <div className="space-y-3 px-4 py-4 text-ui-base leading-6 text-foreground-subtle">
            <p>
              Vulcan is built on{" "}
              <strong className="font-medium text-foreground">OpenCode</strong>. OpenCode is used
              as an isolated local engine running on Vulcan&apos;s private port with its own
              config, data, state, cache, database, and password.
            </p>
            <p>
              Your own OpenCode installation, configuration, and data are untouched. Vulcan never
              connects to or modifies them.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {OPENCODE_LINKS.map((link) => (
                <SettingsButton
                  key={link.url}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleOpenLink(link.url)}
                  aria-label={`Open ${link.label}`}
                >
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                  {link.label}
                </SettingsButton>
              ))}
            </div>
          </div>
        </SettingsGroupCard>
      </div>

      <div className="space-y-2">
        <h3 className="text-ui-base font-medium text-foreground">Privacy</h3>
        <SettingsGroupCard>
          <div className="px-4 py-4 text-ui-base leading-6 text-foreground-subtle">
            Vulcan is local-first. Sessions, diffs, worktrees, secrets, and permission rules stay
            on this machine and are owned by the local engine. Vulcan has no accounts and collects
            no telemetry.
          </div>
        </SettingsGroupCard>
      </div>

      <div className="space-y-2">
        <h3 className="text-ui-base font-medium text-foreground">Credits</h3>
        <SettingsGroupCard>
          {CREDITS.map((credit) => (
            <div
              key={credit.name}
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-border px-4 py-3 first:border-t-0"
            >
              <span className="text-ui-base font-medium text-foreground">{credit.name}</span>
              <span className="text-ui-sm text-foreground-subtle">{credit.detail}</span>
            </div>
          ))}
        </SettingsGroupCard>
      </div>
    </div>
  )
}
