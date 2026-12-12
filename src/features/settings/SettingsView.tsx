import type { ReactNode } from "react"
import { useEffect, useId, useState } from "react"
import type { LucideIcon } from "lucide-react"
import {
  ChevronDown,
  Cpu,
  Info,
  KeyRound,
  Palette,
  RotateCcw,
  ShieldCheck,
} from "lucide-react"
import { Badge } from "../../components/ui/badge"
import { Button } from "../../components/ui/button"
import { StatusDot } from "../../components/ui/status-dot"
import { modelOptions } from "../../lib/data/mock"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"

type Theme = "dark" | "light" | "system"
type Density = "compact" | "comfortable" | "spacious"
type ApprovalMode = "ask" | "low-risk" | "edits" | "full"

const VULCAN_VERSION = "0.1.0"
const FALLBACK_OPENCODE_VERSION = "0.9.4"
const FALLBACK_BASE_URL = "http://127.0.0.1:4096"

const themeOptions: Array<{ value: Theme; label: string }> = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
  { value: "system", label: "System" },
]

const densityOptions: Array<{ value: Density; label: string }> = [
  { value: "compact", label: "Compact" },
  { value: "comfortable", label: "Comfortable" },
  { value: "spacious", label: "Spacious" },
]

const approvalOptions: Array<{ value: ApprovalMode; label: string }> = [
  { value: "ask", label: "Ask every time" },
  { value: "low-risk", label: "Auto-approve low risk" },
  { value: "edits", label: "Auto-approve file edits" },
  { value: "full", label: "Full autonomy" },
]

const providerConfig = [
  { name: "Anthropic", env: "ANTHROPIC_API_KEY", connected: true },
  { name: "OpenAI", env: "OPENAI_API_KEY", connected: true },
  { name: "Google", env: "GOOGLE_API_KEY", connected: false },
  { name: "Z.ai", env: "ZAI_API_KEY", connected: false },
]

function Section({
  id,
  icon: Icon,
  title,
  description,
  children,
}: {
  id: string
  icon: LucideIcon
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section aria-labelledby={`${id}-heading`} className="border-t border-border pt-5">
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 size-3.5 shrink-0 text-foreground-subtlest" aria-hidden="true" />
        <div className="min-w-0">
          <h2 id={`${id}-heading`} className="text-ui-base font-medium text-foreground">
            {title}
          </h2>
          <p className="mt-0.5 text-ui-xs leading-relaxed text-foreground-subtle">{description}</p>
        </div>
      </div>
      <div className="mt-2 divide-y divide-border-subtle">{children}</div>
    </section>
  )
}

function SettingRow({
  title,
  description,
  htmlFor,
  children,
}: {
  title: string
  description?: string
  htmlFor?: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-0.5">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="block text-ui-sm font-medium text-foreground">
            {title}
          </label>
        ) : (
          <p className="text-ui-sm font-medium text-foreground">{title}</p>
        )}
        {description ? (
          <p className="max-w-[46ch] text-ui-xs leading-relaxed text-foreground-subtle">
            {description}
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  const titleId = useId()

  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0 space-y-0.5">
        <p id={titleId} className="text-ui-sm font-medium text-foreground">
          {title}
        </p>
        <p className="max-w-[46ch] text-ui-xs leading-relaxed text-foreground-subtle">
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={titleId}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors",
          checked ? "border-brand/40 bg-brand" : "border-border-strong bg-surface-active",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "inline-block size-3.5 rounded-full transition-transform",
            checked
              ? "translate-x-[17px] bg-foreground-inverse"
              : "translate-x-[3px] bg-foreground-subtle",
          )}
        />
      </button>
    </div>
  )
}

function SettingSelect<T extends string>({
  id,
  value,
  onChange,
  options,
  className,
}: {
  id: string
  value: T
  onChange: (value: T) => void
  options: Array<{ value: T; label: string }>
  className?: string
}) {
  return (
    <div className={cn("relative", className)}>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="h-8 w-full appearance-none rounded-lg border border-border bg-surface pl-3 pr-8 text-ui-sm text-foreground transition-colors hover:border-border-strong"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} className="bg-surface text-foreground">
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-foreground-subtlest"
        aria-hidden="true"
      />
    </div>
  )
}

export function SettingsView() {
  const engine = useVulcanStore((state) => state.engine)

  const [theme, setTheme] = useState<Theme>(() => {
    const stored = window.localStorage.getItem("vulcan.theme")
    return stored === "light" || stored === "system" || stored === "dark" ? stored : "dark"
  })
  const [density, setDensity] = useState<Density>("comfortable")
  const [approvalMode, setApprovalMode] = useState<ApprovalMode>("low-risk")
  const [autoApprove, setAutoApprove] = useState({
    edits: true,
    commands: false,
    network: false,
  })

  useEffect(() => {
    const root = document.documentElement
    window.localStorage.setItem("vulcan.theme", theme)
    if (theme === "system") {
      const dark = window.matchMedia("(prefers-color-scheme: dark)").matches
      root.dataset.theme = dark ? "dark" : "light"
    } else {
      root.dataset.theme = theme
    }
  }, [theme])

  const opencodeVersion = engine.version ?? FALLBACK_OPENCODE_VERSION
  const baseUrl = engine.baseUrl ?? FALLBACK_BASE_URL
  const isMock = engine.mode === "mock"

  const providers = providerConfig.map((provider) => ({
    ...provider,
    models: modelOptions
      .filter((option) => option.provider === provider.name)
      .map((option) => option.label),
  }))

  const resetPermissions = () => {
    setApprovalMode("ask")
    setAutoApprove({ edits: false, commands: false, network: false })
  }

  return (
    <div className="h-full overflow-y-auto bg-background">
      <div className="mx-auto w-full max-w-[760px] px-6 py-10 pb-16">
        <header className="mb-8">
          <p className="text-ui-2xs font-medium uppercase tracking-[0.16em] text-foreground-subtlest">
            Preferences
          </p>
          <h1 className="mt-1 text-ui-2xl font-semibold text-foreground">Settings</h1>
          <p className="mt-1 max-w-[52ch] text-ui-sm leading-relaxed text-foreground-subtle">
            Tune the workspace appearance, engine connection, model providers, and approval
            guardrails.
          </p>
        </header>

        <div className="space-y-5">
          <Section
            id="appearance"
            icon={Palette}
            title="Appearance"
            description="How Vulcan looks and how dense the workspace feels."
          >
            <SettingRow
              title="Theme"
              description="Choose a fixed theme or follow the operating system."
              htmlFor="settings-theme"
            >
              <SettingSelect
                id="settings-theme"
                value={theme}
                onChange={setTheme}
                options={themeOptions}
                className="w-44"
              />
            </SettingRow>
            <SettingRow
              title="Density"
              description="Compact fits more rows; spacious adds breathing room."
            >
              <div
                role="group"
                aria-label="Density"
                className="flex items-center gap-0.5 rounded-lg border border-border bg-background-alt p-0.5"
              >
                {densityOptions.map((option) => {
                  const active = density === option.value
                  return (
                    <Button
                      key={option.value}
                      type="button"
                      variant="ghost"
                      size="xs"
                      aria-pressed={active}
                      onClick={() => setDensity(option.value)}
                      className={cn(
                        "h-6 rounded-md px-2",
                        active && "bg-surface text-foreground shadow-soft hover:bg-surface",
                      )}
                    >
                      {option.label}
                    </Button>
                  )
                })}
              </div>
            </SettingRow>
          </Section>

          <Section
            id="engine"
            icon={Cpu}
            title="Engine"
            description="The local OpenCode runtime that executes tasks."
          >
            <SettingRow
              title="Status"
              description="Connection to the local engine process."
            >
              <span className="inline-flex items-center gap-2 text-ui-sm text-foreground">
                <StatusDot
                  tone={engine.connected ? "success" : "warning"}
                  pulse={engine.connected}
                />
                {engine.connected ? "Connected" : "Offline"}
              </span>
              <Badge variant={isMock ? "warning" : "info"} size="sm">
                {isMock ? "Mock engine" : "OpenCode"}
              </Badge>
            </SettingRow>
            <SettingRow title="Version" description="Reported OpenCode build.">
              <span className="font-mono text-ui-xs text-foreground-subtle">{opencodeVersion}</span>
            </SettingRow>
            <SettingRow title="Base URL" description="Local HTTP endpoint used for requests.">
              <span className="max-w-[34ch] truncate font-mono text-ui-xs text-foreground-subtle">
                {baseUrl}
              </span>
            </SettingRow>
          </Section>

          <Section
            id="providers"
            icon={KeyRound}
            title="Providers"
            description="Model providers available to the agent. Keys stay on this machine."
          >
            {providers.map((provider) => (
              <div
                key={provider.name}
                className="flex items-center justify-between gap-4 py-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-surface font-mono text-ui-xs font-semibold text-foreground-subtle">
                    {provider.name.slice(0, 1)}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <h3 className="text-ui-sm font-medium text-foreground">{provider.name}</h3>
                      <span className="truncate font-mono text-ui-2xs text-foreground-subtlest">
                        {provider.env}
                      </span>
                    </div>
                    <p className="truncate text-ui-xs text-foreground-subtle">
                      {provider.models.length > 0 ? provider.models.join(" · ") : "No models"}
                    </p>
                  </div>
                </div>
                <Badge
                  variant={provider.connected ? "success" : "outline"}
                  size="sm"
                  className="shrink-0"
                >
                  {provider.connected ? "Connected" : "Not configured"}
                </Badge>
              </div>
            ))}
          </Section>

          <Section
            id="permissions"
            icon={ShieldCheck}
            title="Permissions"
            description="Control when the agent must stop and ask before acting."
          >
            <SettingRow
              title="Approval mode"
              description="Baseline policy applied to every task in this workspace."
              htmlFor="settings-approval-mode"
            >
              <SettingSelect
                id="settings-approval-mode"
                value={approvalMode}
                onChange={setApprovalMode}
                options={approvalOptions}
                className="w-52"
              />
            </SettingRow>
            <ToggleRow
              title="Auto-approve file edits"
              description="Apply patches inside the workspace without a review prompt."
              checked={autoApprove.edits}
              onChange={(checked) => setAutoApprove((current) => ({ ...current, edits: checked }))}
            />
            <ToggleRow
              title="Auto-approve shell commands"
              description="Run local commands without confirmation. Off by default."
              checked={autoApprove.commands}
              onChange={(checked) =>
                setAutoApprove((current) => ({ ...current, commands: checked }))
              }
            />
            <ToggleRow
              title="Auto-approve network access"
              description="Allow outbound fetches and package installs without prompting."
              checked={autoApprove.network}
              onChange={(checked) =>
                setAutoApprove((current) => ({ ...current, network: checked }))
              }
            />
            <div className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-ui-xs leading-relaxed text-foreground-subtle">
                Resets the approval policy and disables every auto-approve toggle.
              </p>
              <Button type="button" variant="secondary" size="sm" onClick={resetPermissions}>
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset policy
              </Button>
            </div>
          </Section>

          <Section
            id="about"
            icon={Info}
            title="About"
            description="Build details for this desktop installation."
          >
            <SettingRow title="Vulcan">
              <span className="font-mono text-ui-xs text-foreground-subtle">{VULCAN_VERSION}</span>
            </SettingRow>
            <SettingRow title="OpenCode">
              <span className="font-mono text-ui-xs text-foreground-subtle">{opencodeVersion}</span>
            </SettingRow>
            <SettingRow title="License">
              <span className="font-mono text-ui-xs text-foreground-subtle">MIT</span>
            </SettingRow>
          </Section>
        </div>

        <p className="mt-8 text-center text-ui-2xs text-foreground-subtlest">
          Settings are stored locally for this workspace.
        </p>
      </div>
    </div>
  )
}
