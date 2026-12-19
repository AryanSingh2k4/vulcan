import { useEffect, useId, useRef, useState, type FormEvent } from "react"
import { ExternalLink, Play } from "lucide-react"
import {
  cancelIntegrationCommand,
  cancelIntegrationOauth,
  completeIntegrationOauth,
  connectIntegrationExternal,
  connectIntegrationKey,
  getIntegrationCommandStatus,
  getIntegrationOauthStatus,
  startIntegrationCommand,
  startIntegrationOauth,
  type EngineConnectionInfo,
  type EngineIntegrationInfo,
  type EngineIntegrationMethod,
} from "../../../lib/engine/extras"
import { getLiveClient } from "../../../lib/store/useVulcanStore"
import {
  SettingsBadge,
  SettingsButton,
  SettingsEmptyState,
  SettingsFormField,
  SettingsGroupCard,
  SettingsInput,
  SettingsNotice,
  SettingsResourceHeader,
} from "../SettingsControls"
import {
  analyzeMethodForm,
  attemptStatusBadge,
  attemptStatusLabel,
  connectionIdentity,
  connectionMethodLabel,
  connectionStatusInfo,
  connectionTitle,
  connectionTypeLabel,
  errorMessage,
  formatAttemptTimestamp,
  formatCommandPreview,
  integrationMethodKey,
  integrationMethodLabel,
  integrationMethodTypeLabel,
  normalizeAttemptStatus,
  type NormalizedAttemptStatus,
} from "../connectionsHelpers"
import { integrationDisplayName, providerDisplayId } from "../displayHelpers"
import { openExternalUrl } from "./openExternalUrl"
import { PasswordInput } from "./PasswordInput"

export interface IntegrationsPanelProps {
  integrations: EngineIntegrationInfo[]
  directory?: string
  disabled: boolean
  onRefresh: () => Promise<boolean>
  onError: (message: string) => void
  onMessage: (message: string) => void
  onClearNotice: () => void
}

interface MethodControlProps {
  integration: EngineIntegrationInfo
  method: EngineIntegrationMethod
  directory?: string
  disabled: boolean
  onRefresh: () => Promise<boolean>
  onError: (message: string) => void
  onMessage: (message: string) => void
  onClearNotice: () => void
}

function MethodHeader({ method }: { method: EngineIntegrationMethod }) {
  const label = integrationMethodLabel(method)
  const typeLabel = integrationMethodTypeLabel(method.type)
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-ui-base font-medium text-foreground">{label}</span>
      {label !== typeLabel ? <SettingsBadge variant="outline">{typeLabel}</SettingsBadge> : null}
    </div>
  )
}

function FormExpectation({ method }: { method: EngineIntegrationMethod }) {
  const summary = analyzeMethodForm(method.form)
  if (!summary.hasFields) return null
  return (
    <SettingsNotice tone="warning">
      <div className="space-y-1">
        <p className="font-medium">
          This method needs extra details that Vulcan does not collect here. The engine expects:
        </p>
        {summary.fields.length > 0 ? (
          <ul className="list-disc space-y-0.5 pl-5">
            {summary.fields.map((field) => (
              <li key={field.key}>
                <span className="font-medium">{field.title}</span>{" "}
                <span className="font-mono text-ui-sm">({field.key})</span>
                {" · "}
                {field.type}
                {" · "}
                {field.required ? "required" : "optional"}
                {field.hidden ? " · hidden" : ""}
                {field.options.length > 0 ? ` · options: ${field.options.join(", ")}` : ""}
                {field.description ? ` — ${field.description}` : ""}
              </li>
            ))}
          </ul>
        ) : (
          <p>The engine did not describe the expected fields.</p>
        )}
      </div>
    </SettingsNotice>
  )
}

function KeyMethodControl({
  integration,
  method,
  directory,
  disabled,
  onRefresh,
  onError,
  onMessage,
  onClearNotice,
}: MethodControlProps) {
  const baseId = useId()
  const [keyValue, setKeyValue] = useState("")
  const [label, setLabel] = useState("")
  const [busy, setBusy] = useState(false)
  const formSummary = analyzeMethodForm(method.form)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onClearNotice()
    const trimmedKey = keyValue.trim()
    if (!trimmedKey) {
      onError("Enter the API key.")
      return
    }
    const client = getLiveClient()
    if (!client) {
      onError("The local engine is not connected.")
      return
    }
    setBusy(true)
    try {
      const trimmedLabel = label.trim()
      await connectIntegrationKey(client, {
        integrationID: integration.id,
        key: trimmedKey,
        ...(trimmedLabel ? { label: trimmedLabel } : {}),
        directory,
      })
      setKeyValue("")
      setLabel("")
      const ok = await onRefresh()
      if (ok) onMessage(`Connected ${integrationDisplayName(integration)}.`)
    } catch (error) {
      onError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  if (formSummary.hasFields) {
    return (
      <div className="space-y-3 rounded-lg border border-border bg-surface p-3">
        <MethodHeader method={method} />
        <FormExpectation method={method} />
      </div>
    )
  }

  const controlsDisabled = disabled || busy
  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="space-y-3 rounded-lg border border-border bg-surface p-3"
      aria-label={`${integrationMethodLabel(method)} for ${integrationDisplayName(integration)}`}
    >
      <MethodHeader method={method} />
      <div className="grid gap-3 sm:grid-cols-2">
        <SettingsFormField label="API key" htmlFor={`${baseId}-key`}>
          <PasswordInput
            id={`${baseId}-key`}
            value={keyValue}
            onChange={setKeyValue}
            placeholder="Paste API key"
            ariaLabel={`API key for ${integrationDisplayName(integration)}`}
            disabled={controlsDisabled}
            autoComplete="off"
          />
        </SettingsFormField>
        <SettingsFormField label="Label (optional)" htmlFor={`${baseId}-label`}>
          <SettingsInput
            id={`${baseId}-label`}
            value={label}
            onChange={setLabel}
            placeholder="Work key"
            ariaLabel={`Label for ${integrationDisplayName(integration)} key`}
            disabled={controlsDisabled}
            autoComplete="off"
          />
        </SettingsFormField>
      </div>
      <div className="flex justify-end">
        <SettingsButton
          type="submit"
          variant="primary"
          size="sm"
          disabled={controlsDisabled}
          aria-label={`Connect API key for ${integrationDisplayName(integration)}`}
        >
          {busy ? "Connecting…" : "Connect"}
        </SettingsButton>
      </div>
    </form>
  )
}

function ExternalMethodControl({
  integration,
  method,
  directory,
  disabled,
  onRefresh,
  onError,
  onMessage,
  onClearNotice,
}: MethodControlProps) {
  const [busy, setBusy] = useState(false)
  const formSummary = analyzeMethodForm(method.form)

  async function handleConnect() {
    onClearNotice()
    const client = getLiveClient()
    if (!client) {
      onError("The local engine is not connected.")
      return
    }
    const methodID = typeof method.id === "string" ? method.id : ""
    if (!methodID) {
      onError("This integration method does not have an ID.")
      return
    }
    setBusy(true)
    try {
      await connectIntegrationExternal(client, {
        integrationID: integration.id,
        methodID,
        directory,
      })
      const ok = await onRefresh()
      if (ok) onMessage(`Connected ${integrationDisplayName(integration)}.`)
    } catch (error) {
      onError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  if (formSummary.hasFields) {
    return (
      <div className="space-y-3 rounded-lg border border-border bg-surface p-3">
        <MethodHeader method={method} />
        <FormExpectation method={method} />
      </div>
    )
  }

  return (
    <div className="space-y-3 rounded-lg border border-border bg-surface p-3">
      <MethodHeader method={method} />
      <div className="flex justify-end">
        <SettingsButton
          type="button"
          variant="primary"
          size="sm"
          disabled={disabled || busy}
          onClick={() => void handleConnect()}
          aria-label={`Connect ${integrationDisplayName(integration)} externally`}
        >
          {busy ? "Connecting…" : "Connect externally"}
        </SettingsButton>
      </div>
    </div>
  )
}

function EnvMethodControl({ method }: { method: EngineIntegrationMethod }) {
  const names = Array.isArray(method.names)
    ? method.names.filter((name): name is string => typeof name === "string" && name.length > 0)
    : []
  return (
    <div className="space-y-2 rounded-lg border border-border bg-surface p-3">
      <MethodHeader method={method} />
      {names.length > 0 ? (
        <>
          <p className="text-ui-sm leading-5 text-foreground-subtle">
            The engine reads this integration from environment variables:
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {names.map((name) => (
              <li
                key={name}
                className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-ui-sm text-foreground"
              >
                {name}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-ui-sm leading-5 text-foreground-subtle">
          The engine reported no environment variable names for this method.
        </p>
      )}
    </div>
  )
}

interface CommandAttemptView {
  attemptID: string
  status: NormalizedAttemptStatus
  pollError?: string
}

function CommandMethodControl({
  integration,
  method,
  directory,
  disabled,
  onRefresh,
  onError,
  onMessage,
  onClearNotice,
}: MethodControlProps) {
  const [attempt, setAttempt] = useState<CommandAttemptView | null>(null)
  const [busy, setBusy] = useState(false)
  const handledRef = useRef<string | null>(null)
  const methodID = typeof method.id === "string" ? method.id : ""
  const commandPreview = formatCommandPreview(method.command)
  const attemptID = attempt?.attemptID ?? ""
  const pending = attempt?.status.status === "pending"
  const integrationLabel = integrationDisplayName(integration)

  useEffect(() => {
    if (!attemptID || !pending) return
    let cancelled = false
    let inFlight = false

    const poll = async () => {
      if (cancelled || inFlight) return
      const client = getLiveClient()
      if (!client) return
      inFlight = true
      try {
        const raw = await getIntegrationCommandStatus(client, {
          integrationID: integration.id,
          attemptID,
          directory,
        })
        if (cancelled) return
        const status = normalizeAttemptStatus(raw)
        if (status.status === "pending" && handledRef.current === attemptID) return
        setAttempt((previous) =>
          previous && previous.attemptID === attemptID
            ? { ...previous, status, pollError: undefined }
            : previous,
        )
        if (!status.terminal) return
        if (handledRef.current === attemptID) return
        handledRef.current = attemptID
        if (status.status === "complete") {
          const ok = await onRefresh()
          if (ok && !cancelled) onMessage(`Connected ${integrationLabel}.`)
        } else if (status.status === "failed") {
          onError(status.message || `Connecting ${integrationLabel} failed.`)
        } else if (status.status === "expired") {
          onError(`The connection command for ${integrationLabel} expired.`)
        }
      } catch (error) {
        if (cancelled) return
        setAttempt((previous) =>
          previous && previous.attemptID === attemptID
            ? { ...previous, pollError: errorMessage(error) }
            : previous,
        )
      } finally {
        inFlight = false
      }
    }

    void poll()
    const timer = window.setInterval(() => {
      void poll()
    }, 2000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [
    attemptID,
    pending,
    directory,
    integration.id,
    integrationLabel,
    onRefresh,
    onError,
    onMessage,
  ])

  async function handleStart() {
    onClearNotice()
    const client = getLiveClient()
    if (!client) {
      onError("The local engine is not connected.")
      return
    }
    if (!methodID) {
      onError("This integration method does not have an ID.")
      return
    }
    setBusy(true)
    try {
      const result = await startIntegrationCommand(client, {
        integrationID: integration.id,
        methodID,
        directory,
      })
      handledRef.current = null
      setAttempt({
        attemptID: result.attemptID,
        status: normalizeAttemptStatus({ status: "pending", time: result.time }),
      })
    } catch (error) {
      onError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function handleCancel() {
    if (!attempt) return
    onClearNotice()
    const client = getLiveClient()
    if (!client) {
      onError("The local engine is not connected.")
      return
    }
    setBusy(true)
    try {
      await cancelIntegrationCommand(client, {
        integrationID: integration.id,
        attemptID: attempt.attemptID,
        directory,
      })
      handledRef.current = attempt.attemptID
      setAttempt(null)
      onMessage(`Cancelled connecting ${integrationDisplayName(integration)}.`)
    } catch (error) {
      onError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3 rounded-lg border border-border bg-surface p-3">
      <MethodHeader method={method} />
      {commandPreview ? (
        <div className="space-y-1">
          <div className="text-ui-sm font-medium text-foreground-subtle">Command</div>
          <code className="block whitespace-pre-wrap break-all rounded-md border border-border bg-background px-2.5 py-1.5 font-mono text-ui-sm text-foreground">
            {commandPreview}
          </code>
        </div>
      ) : null}
      {attempt ? (
        <div className="space-y-2 rounded-md border border-border bg-background px-3 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <SettingsBadge variant={attemptStatusBadge(attempt.status.status)}>
              {attemptStatusLabel(attempt.status.status)}
            </SettingsBadge>
            {attempt.status.time ? (
              <span className="text-ui-sm text-foreground-subtle">
                Started {formatAttemptTimestamp(attempt.status.time.created)} · Expires{" "}
                {formatAttemptTimestamp(attempt.status.time.expires)}
              </span>
            ) : null}
          </div>
          {attempt.status.message ? (
            <p className="whitespace-pre-wrap break-words text-ui-base leading-6 text-foreground">
              {attempt.status.message}
            </p>
          ) : null}
          {attempt.pollError ? (
            <p role="alert" className="break-words text-ui-sm text-destructive">
              {attempt.pollError}
            </p>
          ) : null}
          {pending ? (
            <div className="flex flex-wrap items-center gap-2">
              <SettingsButton
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled || busy}
                onClick={() => void handleCancel()}
                aria-label={`Cancel connecting ${integrationDisplayName(integration)}`}
              >
                Cancel
              </SettingsButton>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <SettingsButton
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => {
                  handledRef.current = null
                  setAttempt(null)
                }}
              >
                Dismiss
              </SettingsButton>
            </div>
          )}
        </div>
      ) : null}
      {!pending ? (
        <div className="flex justify-end">
          <SettingsButton
            type="button"
            variant="primary"
            size="sm"
            disabled={disabled || busy}
            onClick={() => void handleStart()}
            aria-label={`${attempt ? "Start again connecting" : "Start connection command for"} ${integrationDisplayName(integration)}`}
          >
            <Play className="size-3.5" aria-hidden="true" />
            {busy ? "Starting…" : attempt ? "Start again" : "Start command"}
          </SettingsButton>
        </div>
      ) : null}
    </div>
  )
}

interface OAuthAttemptView {
  attemptID: string
  url: string
  instructions: string
  mode?: string
  paste?: boolean
  status: NormalizedAttemptStatus
  pollError?: string
}

function OAuthMethodControl({
  integration,
  method,
  directory,
  disabled,
  onRefresh,
  onError,
  onMessage,
  onClearNotice,
}: MethodControlProps) {
  const baseId = useId()
  const [attempt, setAttempt] = useState<OAuthAttemptView | null>(null)
  const [code, setCode] = useState("")
  const [busy, setBusy] = useState(false)
  const handledRef = useRef<string | null>(null)
  const formSummary = analyzeMethodForm(method.form)
  const attemptID = attempt?.attemptID ?? ""
  const pending = attempt?.status.status === "pending"
  const integrationLabel = integrationDisplayName(integration)

  useEffect(() => {
    if (!attemptID || !pending) return
    let cancelled = false
    let inFlight = false

    const poll = async () => {
      if (cancelled || inFlight) return
      const client = getLiveClient()
      if (!client) return
      inFlight = true
      try {
        const raw = await getIntegrationOauthStatus(client, {
          integrationID: integration.id,
          attemptID,
          directory,
        })
        if (cancelled) return
        const status = normalizeAttemptStatus(raw)
        if (status.status === "pending" && handledRef.current === attemptID) return
        setAttempt((previous) =>
          previous && previous.attemptID === attemptID
            ? { ...previous, status, pollError: undefined }
            : previous,
        )
        if (!status.terminal) return
        if (handledRef.current === attemptID) return
        handledRef.current = attemptID
        if (status.status === "complete") {
          const ok = await onRefresh()
          if (ok && !cancelled) onMessage(`Connected ${integrationLabel}.`)
        } else if (status.status === "failed") {
          onError(status.message || `Connecting ${integrationLabel} failed.`)
        } else if (status.status === "expired") {
          onError(`The OAuth attempt for ${integrationLabel} expired.`)
        }
      } catch (error) {
        if (cancelled) return
        setAttempt((previous) =>
          previous && previous.attemptID === attemptID
            ? { ...previous, pollError: errorMessage(error) }
            : previous,
        )
      } finally {
        inFlight = false
      }
    }

    void poll()
    const timer = window.setInterval(() => {
      void poll()
    }, 2000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [
    attemptID,
    pending,
    directory,
    integration.id,
    integrationLabel,
    onRefresh,
    onError,
    onMessage,
  ])

  async function handleStart() {
    onClearNotice()
    const client = getLiveClient()
    if (!client) {
      onError("The local engine is not connected.")
      return
    }
    const methodID = typeof method.id === "string" ? method.id : ""
    if (!methodID) {
      onError("This integration method does not have an ID.")
      return
    }
    setBusy(true)
    try {
      const result = await startIntegrationOauth(client, {
        integrationID: integration.id,
        methodID,
        directory,
      })
      handledRef.current = null
      setCode("")
      setAttempt({
        attemptID: result.attemptID,
        url: result.url,
        instructions: result.instructions,
        mode: result.mode,
        paste: Boolean((result as { paste?: unknown }).paste),
        status: normalizeAttemptStatus({ status: "pending", time: result.time }),
      })
      if (result.url) {
        try {
          await openExternalUrl(result.url)
        } catch (error) {
          onError(errorMessage(error))
        }
      }
    } catch (error) {
      onError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function handleCancel() {
    if (!attempt) return
    onClearNotice()
    const client = getLiveClient()
    if (!client) {
      onError("The local engine is not connected.")
      return
    }
    setBusy(true)
    try {
      await cancelIntegrationOauth(client, {
        integrationID: integration.id,
        attemptID: attempt.attemptID,
        directory,
      })
      handledRef.current = attempt.attemptID
      setAttempt(null)
      setCode("")
      onMessage(`Cancelled OAuth connection for ${integrationDisplayName(integration)}.`)
    } catch (error) {
      onError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function handleComplete() {
    if (!attempt) return
    onClearNotice()
    const client = getLiveClient()
    if (!client) {
      onError("The local engine is not connected.")
      return
    }
    setBusy(true)
    try {
      const trimmedCode = code.trim()
      await completeIntegrationOauth(client, {
        integrationID: integration.id,
        attemptID: attempt.attemptID,
        ...(trimmedCode ? { code: trimmedCode } : {}),
        directory,
      })
      handledRef.current = attempt.attemptID
      setCode("")
      setAttempt((previous) =>
        previous && previous.attemptID === attempt.attemptID
          ? {
              ...previous,
              status: {
                status: "complete",
                terminal: true,
                ...(previous.status.time ? { time: previous.status.time } : {}),
              },
            }
          : previous,
      )
      const ok = await onRefresh()
      if (ok) onMessage(`Connected ${integrationDisplayName(integration)}.`)
    } catch (error) {
      onError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function handleOpen() {
    if (!attempt?.url) return
    onClearNotice()
    try {
      await openExternalUrl(attempt.url)
    } catch (error) {
      onError(errorMessage(error))
    }
  }

  if (formSummary.hasFields) {
    return (
      <div className="space-y-3 rounded-lg border border-border bg-surface p-3">
        <MethodHeader method={method} />
        <FormExpectation method={method} />
      </div>
    )
  }

  const controlsDisabled = disabled || busy
  return (
    <div className="space-y-3 rounded-lg border border-border bg-surface p-3">
      <MethodHeader method={method} />
      {attempt ? (
        <div className="space-y-2 rounded-md border border-border bg-background px-3 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <SettingsBadge variant={attemptStatusBadge(attempt.status.status)}>
              {attemptStatusLabel(attempt.status.status)}
            </SettingsBadge>
            {attempt.mode ? (
              <SettingsBadge variant="outline">
                {attempt.mode === "code" ? "Code" : "Auto"}
              </SettingsBadge>
            ) : null}
            {attempt.status.time ? (
              <span className="text-ui-sm text-foreground-subtle">
                Started {formatAttemptTimestamp(attempt.status.time.created)} · Expires{" "}
                {formatAttemptTimestamp(attempt.status.time.expires)}
              </span>
            ) : null}
          </div>
          {attempt.instructions ? (
            <p className="whitespace-pre-wrap break-words text-ui-base leading-6 text-foreground">
              {attempt.instructions}
            </p>
          ) : null}
          {attempt.status.message ? (
            <p className="whitespace-pre-wrap break-words text-ui-base leading-6 text-destructive">
              {attempt.status.message}
            </p>
          ) : null}
          {attempt.pollError ? (
            <p role="alert" className="break-words text-ui-sm text-destructive">
              {attempt.pollError}
            </p>
          ) : null}
          {attempt.url ? (
            <div className="flex flex-wrap items-center gap-2">
              <SettingsButton
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => void handleOpen()}
                aria-label={`Open authorization page for ${integrationDisplayName(integration)}`}
              >
                <ExternalLink className="size-3.5" aria-hidden="true" />
                Open authorization page
              </SettingsButton>
              <span className="min-w-0 break-all font-mono text-ui-sm text-foreground-subtle">
                {attempt.url}
              </span>
            </div>
          ) : null}
          {pending ? (
            <div className="space-y-2 border-t border-border pt-2">
              <SettingsFormField
                label="Authorization code"
                htmlFor={`${baseId}-code`}
                description={
                  attempt.paste
                    ? "Paste the code or redirect URL from your browser if the engine did not finish automatically."
                    : "Paste the code from the provider if it shows one."
                }
              >
                <SettingsInput
                  id={`${baseId}-code`}
                  value={code}
                  onChange={setCode}
                  placeholder="Authorization code or redirect URL"
                  ariaLabel={`Authorization code for ${integrationDisplayName(integration)}`}
                  disabled={controlsDisabled}
                  autoComplete="off"
                  spellCheck={false}
                />
              </SettingsFormField>
              <div className="flex flex-wrap items-center gap-2">
                <SettingsButton
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={controlsDisabled}
                  onClick={() => void handleComplete()}
                  aria-label={`Complete OAuth connection for ${integrationDisplayName(integration)}`}
                >
                  {busy ? "Completing…" : "Complete connection"}
                </SettingsButton>
                <SettingsButton
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={controlsDisabled}
                  onClick={() => void handleCancel()}
                  aria-label={`Cancel OAuth connection for ${integrationDisplayName(integration)}`}
                >
                  Cancel
                </SettingsButton>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <SettingsButton
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => {
                  handledRef.current = null
                  setAttempt(null)
                  setCode("")
                }}
              >
                Dismiss
              </SettingsButton>
            </div>
          )}
        </div>
      ) : null}
      {!pending ? (
        <div className="flex justify-end">
          <SettingsButton
            type="button"
            variant="primary"
            size="sm"
            disabled={controlsDisabled}
            onClick={() => void handleStart()}
            aria-label={`${attempt ? "Start again signing in to" : "Sign in to"} ${integrationDisplayName(integration)}`}
          >
            {busy ? "Starting…" : attempt ? "Start again" : "Connect with OAuth"}
          </SettingsButton>
        </div>
      ) : null}
    </div>
  )
}

function MethodControl(props: MethodControlProps) {
  const { method } = props
  switch (method.type) {
    case "key":
      return <KeyMethodControl {...props} />
    case "external":
      return <ExternalMethodControl {...props} />
    case "command":
      return <CommandMethodControl {...props} />
    case "oauth":
      return <OAuthMethodControl {...props} />
    case "env":
      return <EnvMethodControl method={method} />
    default:
      return (
        <div className="space-y-3 rounded-lg border border-border bg-surface p-3">
          <MethodHeader method={method} />
          <SettingsNotice>
            This engine reported an unsupported connection method type{" "}
            <span className="font-mono">{method.type || "unknown"}</span> for this integration.
          </SettingsNotice>
        </div>
      )
  }
}

function ConnectionRow({
  connection,
  disabled,
  onOpenUrl,
}: {
  connection: EngineConnectionInfo
  disabled: boolean
  onOpenUrl: (url: string) => void
}) {
  const status = connectionStatusInfo(connection)
  const identity = connectionIdentity(connection)
  const url = status.url
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-ui-base font-medium text-foreground">
              {connectionTitle(connection)}
            </span>
            <SettingsBadge variant="outline">{connectionTypeLabel(connection)}</SettingsBadge>
            <SettingsBadge variant={status.variant}>{status.label}</SettingsBadge>
            {connection.type !== "env" ? (
              <span className="text-ui-sm text-foreground-subtle">
                {connectionMethodLabel(connection)}
              </span>
            ) : null}
          </div>
          {identity ? (
            <p className="break-all text-ui-sm text-foreground-subtle">
              Identity <span className="font-mono text-foreground">{identity}</span>
            </p>
          ) : null}
          {status.message ? (
            <p className="break-words text-ui-sm leading-5 text-foreground-subtle">
              {status.message}
            </p>
          ) : null}
        </div>
        {url ? (
          <SettingsButton
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => onOpenUrl(url)}
            aria-label={`Open authentication link for ${connectionTitle(connection)}`}
          >
            <ExternalLink className="size-3.5" aria-hidden="true" />
            Open link
          </SettingsButton>
        ) : null}
      </div>
    </div>
  )
}

export function IntegrationsPanel({
  integrations,
  directory,
  disabled,
  onRefresh,
  onError,
  onMessage,
  onClearNotice,
}: IntegrationsPanelProps) {
  async function handleOpenUrl(url: string) {
    onClearNotice()
    try {
      await openExternalUrl(url)
    } catch (error) {
      onError(errorMessage(error))
    }
  }

  return (
    <div className="space-y-2">
      <SettingsResourceHeader title="Integrations" count={integrations.length} />
      {integrations.length === 0 ? (
        <SettingsEmptyState
          title="No integrations reported"
          description="The engine reported no integrations for this workspace. Integrations appear here when the engine makes them available."
        />
      ) : (
        <SettingsGroupCard>
          {integrations.map((integration) => (
            <div
              key={integration.id}
              className="space-y-3 border-t border-border px-4 py-3 first:border-t-0"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-ui-base font-medium text-foreground">
                    {integrationDisplayName(integration)}
                  </span>
                  <SettingsBadge variant="outline">
                    {providerDisplayId(integration.id) || integration.id}
                  </SettingsBadge>
                  <SettingsBadge variant="neutral">
                    {integration.connections.length}{" "}
                    {integration.connections.length === 1 ? "connection" : "connections"}
                  </SettingsBadge>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-ui-sm font-medium text-foreground-subtle">
                  Existing connections
                </div>
                {integration.connections.length === 0 ? (
                  <p className="text-ui-sm leading-5 text-foreground-subtle">
                    The engine reported no connections for this integration.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {integration.connections.map((connection, index) => (
                      <ConnectionRow
                        key={`${connection.type}:${connection.id ?? connection.name ?? index}`}
                        connection={connection}
                        disabled={disabled}
                        onOpenUrl={(url) => void handleOpenUrl(url)}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="text-ui-sm font-medium text-foreground-subtle">
                  Connection methods
                </div>
                {integration.methods.length === 0 ? (
                  <p className="text-ui-sm leading-5 text-foreground-subtle">
                    The engine reported no connection methods for this integration.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {integration.methods.map((method, index) => (
                      <MethodControl
                        key={integrationMethodKey(integration.id, method, index)}
                        integration={integration}
                        method={method}
                        directory={directory}
                        disabled={disabled}
                        onRefresh={onRefresh}
                        onError={onError}
                        onMessage={onMessage}
                        onClearNotice={onClearNotice}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </SettingsGroupCard>
      )}
    </div>
  )
}
