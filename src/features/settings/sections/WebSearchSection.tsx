import { useCallback, useEffect, useRef, useState, type FormEvent } from "react"
import { RefreshCw, Search } from "lucide-react"
import {
  getLocation,
  listWebSearchProviders,
  runWebSearch,
  type EngineWebSearchProvider,
  type EngineWebSearchResult,
} from "../../../lib/engine/extras"
import { useEngineEvents } from "../../../lib/engine/useEngineEvents"
import { getLiveClient, useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"
import {
  errorMessage,
  validateWebSearchQuery,
  webSearchProviderLabel,
} from "../connectionsHelpers"
import { openExternalUrl } from "../connections/openExternalUrl"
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

interface WebSearchResponseView {
  providerID: string
  results: EngineWebSearchResult[]
}

export function WebSearchSection() {
  const engineConnected = useVulcanStore((state) => state.engine.connected)
  const workspacePath = useVulcanStore((state) => state.workspacePath)

  const [providers, setProviders] = useState<EngineWebSearchProvider[]>([])
  const [providerID, setProviderID] = useState("")
  const [query, setQuery] = useState("")
  const [result, setResult] = useState<WebSearchResponseView | null>(null)
  const [directory, setDirectory] = useState<string | undefined>(undefined)
  const [loaded, setLoaded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const loadSeqRef = useRef(0)
  const reloadTimerRef = useRef<number | null>(null)

  const loadProviders = useCallback(async (options?: { quiet?: boolean }): Promise<boolean> => {
    const client = getLiveClient()
    const seq = loadSeqRef.current + 1
    loadSeqRef.current = seq
    if (!client) return false
    const quiet = Boolean(options?.quiet)
    if (!quiet) {
      setLoading(true)
      setError(null)
    }

    const state = useVulcanStore.getState()
    let resolvedDirectory = state.workspacePath || undefined
    if (!resolvedDirectory) {
      const location = await getLocation(client).catch(() => null)
      resolvedDirectory = location?.directory || undefined
    }

    try {
      const nextProviders = (await listWebSearchProviders(client, resolvedDirectory)) ?? []
      if (loadSeqRef.current === seq) {
        setDirectory(resolvedDirectory)
        setProviders(nextProviders)
        setProviderID((current) => {
          if (current && nextProviders.some((provider) => provider.id === current)) return current
          return nextProviders[0]?.id ?? ""
        })
        setLoaded(true)
        setLoading(false)
        setError(null)
      }
      return true
    } catch (loadError) {
      if (loadSeqRef.current === seq) {
        setDirectory(resolvedDirectory)
        setLoaded(true)
        setLoading(false)
        setError(errorMessage(loadError))
      }
      return false
    }
  }, [])

  useEffect(() => {
    if (!engineConnected) return
    const timer = window.setTimeout(() => {
      void loadProviders()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [engineConnected, workspacePath, loadProviders])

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
        void loadProviders({ quiet: true })
      }, 150)
    },
    ["websearch.updated"],
  )

  const clearNotice = useCallback(() => {
    setError(null)
  }, [])

  async function handleOpenUrl(url: string) {
    clearNotice()
    try {
      await openExternalUrl(url)
    } catch (openError) {
      setError(errorMessage(openError))
    }
  }

  const selectedProviderID =
    providerID && providers.some((provider) => provider.id === providerID)
      ? providerID
      : (providers[0]?.id ?? "")
  const selectedProvider = providers.find((provider) => provider.id === selectedProviderID)
  const providerOptions = providers.map((provider) => ({
    value: provider.id,
    label: webSearchProviderLabel(provider),
  }))

  async function handleRun(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    clearNotice()
    const queryError = validateWebSearchQuery(query)
    if (queryError) {
      setError(queryError)
      return
    }
    const client = getLiveClient()
    if (!client) {
      setError("The local engine is not connected.")
      return
    }
    setRunning(true)
    setResult(null)
    try {
      const response = await runWebSearch(
        client,
        directory,
        query.trim(),
        selectedProviderID || undefined,
      )
      setResult({
        providerID: response?.providerID || selectedProviderID || "Unknown",
        results: response?.results ?? [],
      })
    } catch (runError) {
      setError(errorMessage(runError))
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="space-y-4">
      <SettingsActionNotices error={error} onDismiss={clearNotice} />

      {!engineConnected ? (
        <SettingsNotice>
          The local engine is not connected. Web search providers will load when it connects.
        </SettingsNotice>
      ) : null}

      {!loaded && engineConnected ? (
        <SettingsEmptyState
          title="Loading web search"
          description="Reading web search providers from the local engine."
        />
      ) : null}

      {loaded ? (
        <>
          <div className="space-y-2">
            <SettingsResourceHeader
              title="Configured providers"
              count={providers.length}
              actions={
                <SettingsButton
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={loading || !engineConnected}
                  onClick={() => void loadProviders()}
                  aria-label="Refresh web search providers"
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
                title="No web search providers reported"
                description="The engine reported no web search providers for this workspace. Configure one in the engine, then refresh."
              />
            ) : (
              <SettingsNotice>
                Providers are reported by the local engine. Choose one to run a live test query.
              </SettingsNotice>
            )}
          </div>

          {providers.length > 0 ? (
            <form
              onSubmit={(event) => void handleRun(event)}
              className="space-y-4 rounded-xl border border-border bg-card p-4"
              aria-label="Run web search"
            >
              <div className="min-w-0 space-y-1">
                <h3 className="text-ui-base font-medium text-foreground">Test search</h3>
                <p className="text-ui-sm leading-5 text-foreground-subtle">
                  Runs a live query through the selected provider.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-[220px_minmax(0,1fr)]">
                <SettingsFormField label="Provider" htmlFor="websearch-provider">
                  <SettingsSelect
                    ariaLabel="Web search provider"
                    value={selectedProviderID}
                    options={providerOptions}
                    onChange={setProviderID}
                    disabled={!engineConnected || running}
                  />
                </SettingsFormField>
                <SettingsFormField label="Query" htmlFor="websearch-query">
                  <SettingsInput
                    id="websearch-query"
                    value={query}
                    onChange={setQuery}
                    placeholder="Search the web"
                    ariaLabel="Web search query"
                    disabled={!engineConnected || running}
                    autoComplete="off"
                  />
                </SettingsFormField>
              </div>

              <div className="flex justify-end">
                <SettingsButton
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={!engineConnected || running}
                  aria-label="Run web search"
                >
                  <Search className="size-3.5" aria-hidden="true" />
                  {running ? "Searching…" : "Run search"}
                </SettingsButton>
              </div>
            </form>
          ) : null}

          {running ? (
            <SettingsNotice role="status">
              Searching with{" "}
              {selectedProvider ? webSearchProviderLabel(selectedProvider) : "the selected provider"}
              …
            </SettingsNotice>
          ) : null}

          {result ? (
            <div className="space-y-2">
              <SettingsResourceHeader title="Results" count={result.results.length} />
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-ui-sm text-foreground-subtle">Provider used:</span>
                <SettingsBadge variant="outline">{result.providerID}</SettingsBadge>
              </div>
              {result.results.length === 0 ? (
                <SettingsEmptyState
                  title="No results"
                  description={`The provider returned no results for "${query.trim()}".`}
                />
              ) : (
                <SettingsGroupCard>
                  {result.results.map((item, index) => {
                    const title = typeof item.title === "string" ? item.title.trim() : ""
                    const published =
                      typeof item.time?.published === "number"
                        ? formatDateTime(item.time.published)
                        : null
                    return (
                      <div
                        key={`${item.url}:${index}`}
                        className="space-y-1 border-t border-border px-4 py-3 first:border-t-0"
                      >
                        <div className="min-w-0 space-y-0.5">
                          {title ? (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(event) => {
                                event.preventDefault()
                                void handleOpenUrl(item.url)
                              }}
                              className="break-words text-ui-base font-medium text-accent underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
                            >
                              {title}
                            </a>
                          ) : null}
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(event) => {
                              event.preventDefault()
                              void handleOpenUrl(item.url)
                            }}
                            className={cn(
                              "break-all underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
                              title
                                ? "block font-mono text-ui-sm text-foreground-subtle"
                                : "text-ui-base font-medium text-accent",
                            )}
                          >
                            {item.url}
                          </a>
                        </div>
                        {item.content ? (
                          <p className="whitespace-pre-wrap break-words text-ui-base leading-6 text-foreground-subtle">
                            {item.content}
                          </p>
                        ) : null}
                        {published ? (
                          <p className="text-ui-sm text-foreground-subtle">Published {published}</p>
                        ) : null}
                      </div>
                    )
                  })}
                </SettingsGroupCard>
              )}
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
