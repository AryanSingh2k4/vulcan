import { useCallback, useEffect, useRef, useState, type FormEvent } from "react"
import { Plus, RefreshCw } from "lucide-react"
import {
  getFeatureFlags,
  getLocation,
  listSecrets,
  removeSecret,
  setSecret,
  updateEngineConfig,
  type EngineFeatureFlags,
  type EngineSecretSummary,
} from "../../../lib/engine/extras"
import { useEngineEvents } from "../../../lib/engine/useEngineEvents"
import { getLiveClient, useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"
import { PasswordInput } from "../connections/PasswordInput"
import {
  buildSecretInput,
  errorMessage,
  mergeSecretLists,
  secretKey,
  secretScopeLabel,
  type SecretScope,
} from "../connectionsHelpers"
import { formatDateTime } from "../settingsHelpers"
import {
  SettingsActionNotices,
  SettingsBadge,
  SettingsButton,
  SettingsEmptyState,
  SettingsFormField,
  SettingsGroupCard,
  SettingsInput,
  SettingsNotice,
  SettingsResourceHeader,
  SettingsSelect,
} from "../SettingsControls"

const SCOPE_OPTIONS = [
  { value: "global", label: "Global" },
  { value: "project", label: "Project" },
] as const

export function SecretsSection() {
  const engineConnected = useVulcanStore((state) => state.engine.connected)
  const workspacePath = useVulcanStore((state) => state.workspacePath)
  const storeProjectId = useVulcanStore((state) => state.projectId)

  const [flags, setFlags] = useState<EngineFeatureFlags | null>(null)
  const [secrets, setSecrets] = useState<EngineSecretSummary[]>([])
  const [resolvedProjectId, setResolvedProjectId] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [name, setName] = useState("")
  const [value, setValue] = useState("")
  const [scope, setScope] = useState<SecretScope>("global")
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null)
  const loadSeqRef = useRef(0)
  const reloadTimerRef = useRef<number | null>(null)

  const activeProjectId = storeProjectId ?? resolvedProjectId ?? null

  const load = useCallback(async (options?: { quiet?: boolean }): Promise<boolean> => {
    const client = getLiveClient()
    const seq = loadSeqRef.current + 1
    loadSeqRef.current = seq
    if (!client) return false
    const quiet = Boolean(options?.quiet)
    if (!quiet) {
      setLoading(true)
      setError(null)
      setMessage(null)
    }

    const state = useVulcanStore.getState()
    let resolvedDirectory = state.workspacePath || undefined
    let projectID = state.projectId ?? null
    if (!resolvedDirectory || !projectID) {
      const location = await getLocation(client).catch(() => null)
      if (!resolvedDirectory) resolvedDirectory = location?.directory || undefined
      if (!projectID) projectID = location?.project?.id ?? null
    }

    const errors: string[] = []
    let nextFlags: EngineFeatureFlags | null = null
    try {
      nextFlags = await getFeatureFlags(client, resolvedDirectory)
    } catch (loadError) {
      errors.push(errorMessage(loadError))
    }

    let nextSecrets: EngineSecretSummary[] = []
    if (nextFlags?.env_secrets) {
      const [globalResult, projectResult] = await Promise.allSettled([
        listSecrets(client, { scope: "global" }),
        projectID
          ? listSecrets(client, { scope: "project", projectID })
          : Promise.resolve([] as EngineSecretSummary[]),
      ])
      if (globalResult.status === "rejected") errors.push(errorMessage(globalResult.reason))
      if (projectResult.status === "rejected") errors.push(errorMessage(projectResult.reason))
      nextSecrets = mergeSecretLists(
        globalResult.status === "fulfilled" ? (globalResult.value ?? []) : [],
        projectResult.status === "fulfilled" ? (projectResult.value ?? []) : [],
      )
    }

    if (loadSeqRef.current === seq) {
      setResolvedProjectId(projectID)
      if (nextFlags) {
        setFlags(nextFlags)
        setSecrets(nextFlags.env_secrets ? nextSecrets : [])
      }
      setLoaded(true)
      setLoading(false)
      setError(errors.length > 0 ? errors.join(" · ") : null)
    }
    return errors.length === 0
  }, [])

  useEffect(() => {
    if (!engineConnected) return
    const timer = window.setTimeout(() => {
      void load()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [engineConnected, workspacePath, load])

  useEffect(
    () => () => {
      loadSeqRef.current += 1
      if (reloadTimerRef.current !== null) {
        window.clearTimeout(reloadTimerRef.current)
        reloadTimerRef.current = null
      }
    },
    [],
  )

  useEngineEvents(
    () => {
      if (reloadTimerRef.current !== null) window.clearTimeout(reloadTimerRef.current)
      reloadTimerRef.current = window.setTimeout(() => {
        reloadTimerRef.current = null
        void load({ quiet: true })
      }, 150)
    },
    ["env_secret.updated", "config.updated"],
  )

  const clearNotice = useCallback(() => {
    setError(null)
    setMessage(null)
  }, [])

  async function handleEnable() {
    clearNotice()
    const client = getLiveClient()
    if (!client) {
      setError("The local engine is not connected.")
      return
    }
    setBusy(true)
    try {
      await updateEngineConfig(client, { experimental: { env_secrets: true } })
      const ok = await load({ quiet: true })
      if (ok) setMessage("Environment secrets enabled.")
    } catch (enableError) {
      setError(errorMessage(enableError))
    } finally {
      setBusy(false)
    }
  }

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    clearNotice()
    const result = buildSecretInput({ name, value, scope, projectID: activeProjectId })
    if (!result.input) {
      setError(
        [result.errors.name, result.errors.value, result.errors.scope]
          .filter(Boolean)
          .join(" · ") || "Check the secret details.",
      )
      return
    }
    const client = getLiveClient()
    if (!client) {
      setError("The local engine is not connected.")
      return
    }
    setBusy(true)
    try {
      await setSecret(client, result.input)
      setName("")
      setValue("")
      const ok = await load({ quiet: true })
      if (ok) {
        setMessage(
          `Saved ${result.input.name} in ${secretScopeLabel(result.input.scope).toLowerCase()} scope.`,
        )
      }
    } catch (addError) {
      setError(errorMessage(addError))
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove(secret: EngineSecretSummary) {
    clearNotice()
    setConfirmRemove(null)
    const client = getLiveClient()
    if (!client) {
      setError("The local engine is not connected.")
      return
    }
    const projectID = secret.projectID ?? activeProjectId
    if (secret.scope === "project" && !projectID) {
      setError("Project scope requires an active project.")
      return
    }
    setBusy(true)
    try {
      await removeSecret(client, {
        name: secret.name,
        scope: secret.scope,
        ...(secret.scope === "project" && projectID ? { projectID } : {}),
      })
      const ok = await load({ quiet: true })
      if (ok) {
        setMessage(
          `Removed ${secret.name} from ${secretScopeLabel(secret.scope).toLowerCase()} scope.`,
        )
      }
    } catch (removeError) {
      setError(errorMessage(removeError))
    } finally {
      setBusy(false)
    }
  }

  const controlsDisabled = busy || !engineConnected

  return (
    <div className="space-y-4">
      <SettingsActionNotices error={error} message={message} onDismiss={clearNotice} />

      {!engineConnected ? (
        <SettingsNotice>
          The local engine is not connected. Environment secret settings and stored secrets will
          load when it connects.
        </SettingsNotice>
      ) : null}

      {!loaded && engineConnected ? (
        <SettingsEmptyState
          title="Loading secrets"
          description="Reading environment secret settings from the local engine."
        />
      ) : null}

      {loaded ? (
        <div className="space-y-4">
          <div className="space-y-2">
            <SettingsResourceHeader
              title="Environment secrets"
              count={flags?.env_secrets ? secrets.length : 0}
              actions={
                <SettingsButton
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={loading || !engineConnected}
                  onClick={() => void load()}
                  aria-label="Refresh environment secrets"
                >
                  <RefreshCw
                    className={cn("size-3.5", loading && "animate-spin")}
                    aria-hidden="true"
                  />
                  Refresh
                </SettingsButton>
              }
            />

            {!flags ? (
              <SettingsEmptyState
                title="Secret settings unavailable"
                description="The engine did not report feature flags for this workspace. Refresh to try again."
              />
            ) : !flags.env_secrets ? (
              <SettingsEmptyState
                title="Environment secrets are disabled"
                description="Enable environment secrets to let the engine store named values for tools and shell commands. Values are write-only and are never shown again."
                actions={
                  <SettingsButton
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={controlsDisabled}
                    onClick={() => void handleEnable()}
                    aria-label="Enable environment secrets"
                  >
                    {busy ? "Enabling…" : "Enable environment secrets"}
                  </SettingsButton>
                }
              />
            ) : secrets.length === 0 ? (
              <SettingsEmptyState
                title="No environment secrets stored"
                description="The engine reported no environment secrets. Add a secret below to make it available to tools and shell commands."
              />
            ) : (
              <SettingsGroupCard>
                {secrets.map((secret) => {
                  const key = secret.id || secretKey(secret)
                  const confirming = confirmRemove === key
                  return (
                    <div
                      key={key}
                      className="border-t border-border px-4 py-3 first:border-t-0"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate font-mono text-ui-base font-medium text-foreground">
                              {secret.name}
                            </span>
                            <SettingsBadge
                              variant={secret.scope === "project" ? "accent" : "neutral"}
                            >
                              {secretScopeLabel(secret.scope)}
                            </SettingsBadge>
                          </div>
                          <dl className="grid gap-x-6 gap-y-1 text-ui-sm text-foreground-subtle sm:grid-cols-2">
                            <div className="min-w-0">
                              <dt className="inline font-medium">Created: </dt>
                              <dd className="inline">{formatDateTime(secret.timeCreated)}</dd>
                            </div>
                            <div className="min-w-0">
                              <dt className="inline font-medium">Updated: </dt>
                              <dd className="inline">{formatDateTime(secret.timeUpdated)}</dd>
                            </div>
                            {secret.scope === "project" && secret.projectID ? (
                              <div className="min-w-0">
                                <dt className="inline font-medium">Project: </dt>
                                <dd className="inline break-all font-mono">{secret.projectID}</dd>
                              </div>
                            ) : null}
                          </dl>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {confirming ? (
                            <>
                              <SettingsButton
                                type="button"
                                variant="danger"
                                size="sm"
                                disabled={controlsDisabled}
                                onClick={() => void handleRemove(secret)}
                                aria-label={`Confirm remove ${secret.name}`}
                              >
                                Confirm remove
                              </SettingsButton>
                              <SettingsButton
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={controlsDisabled}
                                onClick={() => setConfirmRemove(null)}
                              >
                                Cancel
                              </SettingsButton>
                            </>
                          ) : (
                            <SettingsButton
                              type="button"
                              variant="danger-ghost"
                              size="sm"
                              disabled={controlsDisabled}
                              onClick={() => {
                                clearNotice()
                                setConfirmRemove(key)
                              }}
                              aria-label={`Remove ${secret.name}`}
                            >
                              Remove
                            </SettingsButton>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </SettingsGroupCard>
            )}
          </div>

          {flags?.env_secrets ? (
            <form
              onSubmit={(event) => void handleAdd(event)}
              className="space-y-4 rounded-xl border border-border bg-card p-4"
              aria-label="Add environment secret"
            >
              <div className="min-w-0 space-y-1">
                <h3 className="text-ui-base font-medium text-foreground">Add secret</h3>
                <p className="text-ui-sm leading-5 text-foreground-subtle">
                  Values are write-only: the engine stores them for tools and shell commands and
                  never returns them.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <SettingsFormField
                  label="Name"
                  htmlFor="secret-name"
                  description="Uppercase letters, digits, and underscores."
                >
                  <SettingsInput
                    id="secret-name"
                    value={name}
                    onChange={setName}
                    placeholder="ELEVENLABS_API_KEY"
                    ariaLabel="Secret name"
                    disabled={controlsDisabled}
                    autoComplete="off"
                    spellCheck={false}
                    className="font-mono"
                  />
                </SettingsFormField>
                <SettingsFormField
                  label="Scope"
                  htmlFor="secret-scope"
                  description={
                    activeProjectId
                      ? `Project scope applies to ${activeProjectId}.`
                      : "Project scope requires an active project."
                  }
                >
                  <SettingsSelect
                    ariaLabel="Secret scope"
                    value={scope}
                    options={SCOPE_OPTIONS}
                    onChange={(next) => setScope(next === "project" ? "project" : "global")}
                    disabled={controlsDisabled}
                  />
                </SettingsFormField>
              </div>

              <SettingsFormField label="Value" htmlFor="secret-value">
                <PasswordInput
                  id="secret-value"
                  value={value}
                  onChange={setValue}
                  placeholder="Secret value"
                  ariaLabel="Secret value"
                  disabled={controlsDisabled}
                  autoComplete="off"
                />
              </SettingsFormField>

              <div className="flex justify-end">
                <SettingsButton
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={controlsDisabled}
                  aria-label="Save environment secret"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  Save secret
                </SettingsButton>
              </div>
            </form>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
