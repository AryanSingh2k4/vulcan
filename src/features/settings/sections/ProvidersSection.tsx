import { useCallback, useEffect, useRef, useState } from "react"
import { RefreshCw } from "lucide-react"
import {
  getDefaultModel,
  getLocation,
  listCredentials,
  listIntegrations,
  listProviders,
  type EngineCredentialInfo,
  type EngineIntegrationInfo,
  type EngineProviderInfo,
} from "../../../lib/engine/extras"
import { useEngineEvents } from "../../../lib/engine/useEngineEvents"
import { getLiveClient, useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"
import { CredentialsPanel } from "../connections/CredentialsPanel"
import {
  mentionsEngineBrand,
  providerDisplayId,
  providerDisplayName,
  providerDisplayPackage,
  scrubEngineBrand,
} from "../displayHelpers"
import { IntegrationsPanel } from "../connections/IntegrationsPanel"
import {
  errorMessage,
  providerActivationBadge,
  providerActivationLabel,
} from "../connectionsHelpers"
import {
  SettingsActionNotices,
  SettingsBadge,
  SettingsButton,
  SettingsEmptyState,
  SettingsGroupCard,
  SettingsNotice,
  SettingsResourceHeader,
} from "../SettingsControls"

interface DefaultModelSummary {
  id?: string
  name?: string
  providerID?: string
}

export function ProvidersSection() {
  const engineConnected = useVulcanStore((state) => state.engine.connected)
  const workspacePath = useVulcanStore((state) => state.workspacePath)

  const [providers, setProviders] = useState<EngineProviderInfo[]>([])
  const [credentials, setCredentials] = useState<EngineCredentialInfo[]>([])
  const [integrations, setIntegrations] = useState<EngineIntegrationInfo[]>([])
  const [defaultModel, setDefaultModel] = useState<DefaultModelSummary | null>(null)
  const [directory, setDirectory] = useState<string | undefined>(undefined)
  const [loaded, setLoaded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const loadSeqRef = useRef(0)
  const reloadTimerRef = useRef<number | null>(null)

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
    if (!resolvedDirectory) {
      const location = await getLocation(client).catch(() => null)
      resolvedDirectory = location?.directory || undefined
    }

    const [providersResult, credentialsResult, integrationsResult, defaultModelResult] =
      await Promise.allSettled([
        listProviders(client, resolvedDirectory),
        listCredentials(client),
        listIntegrations(client, resolvedDirectory),
        getDefaultModel(client, resolvedDirectory),
      ])

    const errors: string[] = []
    if (providersResult.status === "rejected") errors.push(errorMessage(providersResult.reason))
    if (credentialsResult.status === "rejected") {
      errors.push(errorMessage(credentialsResult.reason))
    }
    if (integrationsResult.status === "rejected") {
      errors.push(errorMessage(integrationsResult.reason))
    }
    if (defaultModelResult.status === "rejected") {
      errors.push(errorMessage(defaultModelResult.reason))
    }

    if (loadSeqRef.current === seq) {
      if (providersResult.status === "fulfilled") setProviders(providersResult.value ?? [])
      if (credentialsResult.status === "fulfilled") {
        setCredentials(credentialsResult.value ?? [])
      }
      if (integrationsResult.status === "fulfilled") {
        setIntegrations(
          (integrationsResult.value ?? []).filter(
            (integration) =>
              !mentionsEngineBrand(integration.id) && !mentionsEngineBrand(integration.name),
          ),
        )
      }
      if (defaultModelResult.status === "fulfilled") {
        setDefaultModel((defaultModelResult.value ?? null) as DefaultModelSummary | null)
      }
      setDirectory(resolvedDirectory)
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
    [
      "provider.updated",
      "model.updated",
      "credential.updated",
      "credential.switched",
      "integration.updated",
    ],
  )

  const clearNotice = useCallback(() => {
    setError(null)
    setMessage(null)
  }, [])

  const reportError = useCallback((next: string) => {
    setError(next)
    setMessage(null)
  }, [])

  const reportMessage = useCallback((next: string) => {
    setMessage(next)
    setError(null)
  }, [])

  const refresh = useCallback(() => load({ quiet: true }), [load])

  const defaultModelName = scrubEngineBrand(
    typeof defaultModel?.name === "string" && defaultModel.name.trim()
      ? defaultModel.name.trim()
      : typeof defaultModel?.id === "string" && defaultModel.id.trim()
        ? defaultModel.id.trim()
        : "Default model",
  )
  const defaultProviderLabel = defaultModel?.providerID
    ? providerDisplayName({ providerID: defaultModel.providerID })
    : null

  return (
    <div className="space-y-4">
      <SettingsActionNotices error={error} message={message} onDismiss={clearNotice} />

      {!engineConnected ? (
        <SettingsNotice>
          The local engine is not connected. Providers, credentials, and integrations will load
          when it connects.
        </SettingsNotice>
      ) : null}

      {!loaded && engineConnected ? (
        <SettingsEmptyState
          title="Loading connections"
          description="Reading providers, default model, credentials, and integrations from the local engine."
        />
      ) : null}

      {loaded ? (
        <>
          <div className="space-y-2">
            <SettingsResourceHeader
              title="Providers"
              count={providers.length}
              actions={
                <SettingsButton
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={loading || !engineConnected}
                  onClick={() => void load()}
                  aria-label="Refresh providers, credentials, and integrations"
                >
                  <RefreshCw
                    className={cn("size-3.5", loading && "animate-spin")}
                    aria-hidden="true"
                  />
                  Refresh
                </SettingsButton>
              }
            />
            {providers.length === 0 ? (
              <SettingsEmptyState
                title="No providers reported"
                description="The engine reported no model providers for this workspace."
              />
            ) : (
              <SettingsGroupCard>
                {providers.map((provider, index) => {
                  const providerName = providerDisplayName(provider)
                  const providerIdLabel = providerDisplayId(provider.id)
                  const integrationLabel = provider.integrationID
                    ? providerDisplayId(provider.integrationID)
                    : null
                  const packageLabel = providerDisplayPackage(provider.package)
                  const canonicalLabel = provider.canonical
                    ? providerDisplayId(provider.canonical)
                    : null
                  return (
                    <div
                      key={provider.id || String(index)}
                      className="border-t border-border px-4 py-3 first:border-t-0"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-ui-base font-medium text-foreground">
                          {providerName}
                        </span>
                        <SettingsBadge
                          variant={providerActivationBadge(provider.activation)}
                        >
                          {providerActivationLabel(provider.activation)}
                        </SettingsBadge>
                      </div>
                      <dl className="mt-2 grid gap-x-6 gap-y-1 text-ui-sm text-foreground-subtle sm:grid-cols-2">
                        <div className="min-w-0">
                          <dt className="inline font-medium">ID: </dt>
                          <dd className="inline break-all font-mono">{providerIdLabel}</dd>
                        </div>
                        {integrationLabel ? (
                          <div className="min-w-0">
                            <dt className="inline font-medium">Integration: </dt>
                            <dd className="inline break-all font-mono">{integrationLabel}</dd>
                          </div>
                        ) : null}
                        {packageLabel ? (
                          <div className="min-w-0">
                            <dt className="inline font-medium">Package: </dt>
                            <dd className="inline break-all font-mono">{packageLabel}</dd>
                          </div>
                        ) : null}
                        {canonicalLabel && canonicalLabel !== providerIdLabel ? (
                          <div className="min-w-0">
                            <dt className="inline font-medium">Canonical: </dt>
                            <dd className="inline break-all font-mono">{canonicalLabel}</dd>
                          </div>
                        ) : null}
                      </dl>
                    </div>
                  )
                })}
              </SettingsGroupCard>
            )}
          </div>

          <div className="space-y-2">
            <SettingsResourceHeader title="Default model" />
            {defaultModel ? (
              <SettingsGroupCard>
                <div className="space-y-1 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-ui-base font-medium text-foreground">
                      {defaultModelName}
                    </span>
                    {defaultProviderLabel ? (
                      <SettingsBadge variant="outline">{defaultProviderLabel}</SettingsBadge>
                    ) : null}
                  </div>
                  <dl className="grid gap-x-6 gap-y-1 text-ui-sm text-foreground-subtle sm:grid-cols-2">
                    {defaultModel.id ? (
                      <div className="min-w-0">
                        <dt className="inline font-medium">Model ID: </dt>
                        <dd className="inline break-all font-mono">
                          {scrubEngineBrand(defaultModel.id)}
                        </dd>
                      </div>
                    ) : null}
                    {defaultProviderLabel ? (
                      <div className="min-w-0">
                        <dt className="inline font-medium">Provider: </dt>
                        <dd className="inline break-all font-mono">{defaultProviderLabel}</dd>
                      </div>
                    ) : null}
                  </dl>
                </div>
              </SettingsGroupCard>
            ) : (
              <SettingsNotice>The engine reports no default model.</SettingsNotice>
            )}
          </div>

          <CredentialsPanel
            credentials={credentials}
            disabled={!engineConnected}
            onRefresh={refresh}
            onError={reportError}
            onMessage={reportMessage}
            onClearNotice={clearNotice}
          />

          <IntegrationsPanel
            integrations={integrations}
            directory={directory}
            disabled={!engineConnected}
            onRefresh={refresh}
            onError={reportError}
            onMessage={reportMessage}
            onClearNotice={clearNotice}
          />
        </>
      ) : null}
    </div>
  )
}
