import { useCallback, useEffect, useMemo, useState } from "react"
import { Bot, ChevronDown, LoaderCircle, RefreshCw } from "lucide-react"
import { getAgent, updateEngineConfig } from "../../../lib/engine/extras"
import { listAgents } from "../../../lib/engine/opencode"
import { useEngineEvents } from "../../../lib/engine/useEngineEvents"
import { getLiveClient, useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"
import {
  modelRefDisplayLabel,
  providerDisplayName,
  scrubEngineBrand,
} from "../displayHelpers"
import {
  agentInstructionSections,
  agentModelString,
  permissionEffectBadgeVariant,
} from "../settingsEngineHelpers"
import {
  SettingsBadge,
  SettingsButton,
  SettingsEmptyState,
  SettingsGroupCard,
  SettingsNotice,
  SettingsResourceHeader,
  SettingsSelect,
  type SettingsSelectOption,
} from "../SettingsControls"

type AgentRule = { action: string; resource: string; effect: string }

type AgentSummary = {
  id: string
  name: string
  mode: string
  description?: string
  hidden?: boolean
  color?: string
  steps?: number
  model?: { id?: string; providerID?: string; variant?: string }
  system?: string
  instructions?: string | { selected?: string; unselected?: string }
  permissions?: AgentRule[]
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

export function SubagentsSection() {
  const storeAgents = useVulcanStore((state) => state.agents)
  const models = useVulcanStore((state) => state.models)
  const engine = useVulcanStore((state) => state.engine)
  const workspacePath = useVulcanStore((state) => state.workspacePath)

  const engineConnected = engine.connected
  const [loadedAgents, setLoadedAgents] = useState<AgentSummary[] | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [details, setDetails] = useState<Record<string, AgentSummary>>({})
  const [detailLoading, setDetailLoading] = useState<Record<string, boolean>>({})
  const [detailErrors, setDetailErrors] = useState<Record<string, string | null>>({})
  const [modelSavingId, setModelSavingId] = useState<string | null>(null)
  const [modelMessages, setModelMessages] = useState<Record<string, string | null>>({})
  const [modelErrors, setModelErrors] = useState<Record<string, string | null>>({})

  const agents: AgentSummary[] = loadedAgents ?? storeAgents

  const reloadAgents = useCallback(async () => {
    const client = getLiveClient()
    if (!client) {
      setLoaded(true)
      return
    }
    setLoading(true)
    setLoadError(null)
    try {
      const directory = useVulcanStore.getState().workspacePath || undefined
      const list = await listAgents(client, directory)
      setLoadedAgents((list?.data ?? []) as unknown as AgentSummary[])
    } catch (cause) {
      setLoadError(messageOf(cause))
    } finally {
      setLoading(false)
      setLoaded(true)
    }
  }, [])

  const fetchDetail = useCallback(async (agentId: string) => {
    const client = getLiveClient()
    if (!client) {
      setDetailErrors((previous) => ({
        ...previous,
        [agentId]: "The local engine is not connected.",
      }))
      return
    }
    setDetailLoading((previous) => ({ ...previous, [agentId]: true }))
    setDetailErrors((previous) => ({ ...previous, [agentId]: null }))
    try {
      const directory = useVulcanStore.getState().workspacePath || undefined
      const detail = (await getAgent(client, agentId, directory)) as AgentSummary | null
      if (!detail || typeof detail !== "object") {
        throw new Error("The engine did not return details for this agent.")
      }
      setDetails((previous) => ({ ...previous, [agentId]: detail }))
    } catch (cause) {
      setDetailErrors((previous) => ({ ...previous, [agentId]: messageOf(cause) }))
    } finally {
      setDetailLoading((previous) => ({ ...previous, [agentId]: false }))
    }
  }, [])

  useEffect(() => {
    if (!engineConnected) return
    void reloadAgents()
  }, [engineConnected, workspacePath, reloadAgents])

  useEngineEvents(() => {
    void reloadAgents()
    if (expandedId) void fetchDetail(expandedId)
  }, ["agent.updated"])

  const baseModelOptions: SettingsSelectOption[] = useMemo(() => {
    const options: SettingsSelectOption[] = [{ value: "", label: "Engine default" }]
    for (const model of models) {
      const providerLabel = providerDisplayName({
        providerID: model.providerID,
        name: model.provider,
      })
      options.push({
        value: `${model.providerID}/${model.id}`,
        label: `${providerLabel} / ${scrubEngineBrand(model.label)}`,
      })
    }
    return options
  }, [models])

  function optionsForModel(current: string | null): SettingsSelectOption[] {
    if (!current || baseModelOptions.some((option) => option.value === current)) {
      return baseModelOptions
    }
    return [
      baseModelOptions[0],
      { value: current, label: modelRefDisplayLabel(current) },
      ...baseModelOptions.slice(1),
    ]
  }

  function toggleExpand(agentId: string) {
    if (expandedId === agentId) {
      setExpandedId(null)
      return
    }
    setExpandedId(agentId)
    if (!details[agentId] && !detailLoading[agentId]) {
      void fetchDetail(agentId)
    }
  }

  async function handleRefresh() {
    setDetails({})
    setDetailErrors({})
    setModelMessages({})
    setModelErrors({})
    await reloadAgents()
    if (expandedId) void fetchDetail(expandedId)
  }

  async function handleModelChange(agentId: string, value: string) {
    const client = getLiveClient()
    if (!client) {
      setModelErrors((previous) => ({
        ...previous,
        [agentId]: "The local engine is not connected.",
      }))
      return
    }
    setModelSavingId(agentId)
    setModelErrors((previous) => ({ ...previous, [agentId]: null }))
    setModelMessages((previous) => ({ ...previous, [agentId]: null }))
    try {
      const model = value.trim() || null
      await updateEngineConfig(client, { agents: { [agentId]: { model } } })
      setModelMessages((previous) => ({
        ...previous,
        [agentId]: model
          ? `Model override saved as ${modelRefDisplayLabel(model)}.`
          : "Model override reset to the engine default.",
      }))
      await reloadAgents()
      await fetchDetail(agentId)
    } catch (cause) {
      setModelErrors((previous) => ({ ...previous, [agentId]: messageOf(cause) }))
    } finally {
      setModelSavingId(null)
    }
  }

  const controlsDisabled = loading || !engineConnected

  return (
    <div className="space-y-4">
      {loadError ? <SettingsNotice tone="error">{loadError}</SettingsNotice> : null}
      {!engineConnected ? (
        <SettingsNotice>
          The local engine is not connected. Agents reported by the engine will appear here when it
          reconnects.
        </SettingsNotice>
      ) : null}
      {!loaded && loading ? (
        <SettingsNotice>Loading agents from the local engine…</SettingsNotice>
      ) : null}

      <div className="space-y-2">
        <SettingsResourceHeader
          title="Available agents"
          count={agents.length}
          actions={
            <SettingsButton
              type="button"
              variant="outline"
              size="sm"
              disabled={controlsDisabled}
              onClick={() => void handleRefresh()}
              aria-label="Refresh agents"
            >
              <RefreshCw
                className={cn("size-3.5", loading && "animate-spin")}
                aria-hidden="true"
              />
              Refresh
            </SettingsButton>
          }
        />

        {agents.length === 0 ? (
          <SettingsEmptyState
            title="No agents reported"
            description="Agents and subagents defined by the engine profile or workspace agent files will appear here."
          />
        ) : (
          <SettingsGroupCard>
            {agents.map((agent) => {
              const expanded = expandedId === agent.id
              const detail = details[agent.id]
              const summaryModel = agentModelString(agent.model)
              const summaryModelDisplay = modelRefDisplayLabel(summaryModel)
              const detailModel = detail ? agentModelString(detail.model) : null
              const currentModel = detailModel ?? summaryModel
              const currentModelDisplay = modelRefDisplayLabel(currentModel)
              const rules = detail?.permissions ?? []
              const instructionSections = detail ? agentInstructionSections(detail) : []
              const detailError = detailErrors[agent.id]
              const savingModel = modelSavingId === agent.id
              return (
                <div
                  key={agent.id}
                  className="border-t border-border first:border-t-0"
                >
                  <button
                    type="button"
                    onClick={() => toggleExpand(agent.id)}
                    aria-expanded={expanded}
                    aria-controls={`agent-detail-${agent.id}`}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-input-border-focused"
                  >
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface text-foreground-subtle">
                      <Bot className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="truncate text-ui-base font-medium text-foreground">
                          {agent.name}
                        </span>
                        <SettingsBadge variant="neutral">{agent.mode}</SettingsBadge>
                        {agent.hidden ? (
                          <SettingsBadge variant="outline">Hidden</SettingsBadge>
                        ) : null}
                        <span className="truncate font-mono text-ui-sm text-foreground-subtle">
                          {summaryModelDisplay || "Engine default model"}
                        </span>
                      </div>
                      <p className="mt-1 text-ui-base leading-6 text-foreground-subtle">
                        {agent.description || "No description provided by the engine."}
                      </p>
                      <p className="mt-1 truncate font-mono text-ui-sm text-foreground-subtle">
                        {agent.id}
                      </p>
                    </div>
                    <ChevronDown
                      className={cn(
                        "mt-1 size-4 shrink-0 text-foreground-subtle transition-transform",
                        expanded && "rotate-180",
                      )}
                      aria-hidden="true"
                    />
                  </button>

                  {expanded ? (
                    <div
                      id={`agent-detail-${agent.id}`}
                      className="space-y-4 border-t border-border bg-surface px-4 py-4"
                    >
                      {detailError && !detail ? (
                        <div className="space-y-2">
                          <SettingsNotice tone="error">{detailError}</SettingsNotice>
                          <SettingsButton
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void fetchDetail(agent.id)}
                            aria-label={`Retry loading details for ${agent.name}`}
                          >
                            Retry
                          </SettingsButton>
                        </div>
                      ) : null}

                      {detailLoading[agent.id] && !detail ? (
                        <SettingsNotice>Loading agent details…</SettingsNotice>
                      ) : null}

                      {detail ? (
                        <>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                              <div className="text-ui-base font-medium text-foreground">Model</div>
                              {models.length > 0 ? (
                                <div className="flex items-center gap-2">
                                  <SettingsSelect
                                    ariaLabel={`Model override for ${agent.name}`}
                                    value={currentModel ?? ""}
                                    options={optionsForModel(currentModel)}
                                    disabled={savingModel || !engineConnected}
                                    onChange={(value) =>
                                      void handleModelChange(agent.id, value)
                                    }
                                  />
                                  {savingModel ? (
                                    <LoaderCircle
                                      className="size-4 shrink-0 animate-spin text-foreground-subtle"
                                      aria-hidden="true"
                                    />
                                  ) : null}
                                </div>
                              ) : (
                                <div className="break-all font-mono text-ui-sm text-foreground-subtle">
                                  {currentModelDisplay || "Engine default model"}
                                </div>
                              )}
                              <p className="text-ui-sm leading-5 text-foreground-subtle">
                                {models.length > 0
                                  ? "Saved to the engine configuration using provider/model format."
                                  : "No models were reported by the engine, so the model is read-only."}
                              </p>
                              {modelErrors[agent.id] ? (
                                <p role="alert" className="text-ui-sm text-destructive">
                                  {modelErrors[agent.id]}
                                </p>
                              ) : null}
                              {modelMessages[agent.id] ? (
                                <p className="text-ui-sm text-success">{modelMessages[agent.id]}</p>
                              ) : null}
                            </div>
                            <div className="space-y-1 text-ui-base text-foreground-subtle">
                              <div>
                                <span className="font-medium text-foreground">Mode:</span>{" "}
                                {detail.mode || agent.mode}
                              </div>
                              <div>
                                <span className="font-medium text-foreground">Steps:</span>{" "}
                                {typeof detail.steps === "number"
                                  ? String(detail.steps)
                                  : "Not set"}
                              </div>
                              <div className="break-words">
                                <span className="font-medium text-foreground">ID:</span>{" "}
                                <span className="font-mono text-ui-sm">{detail.id}</span>
                              </div>
                            </div>
                          </div>

                          {instructionSections.length > 0 ? (
                            <div className="space-y-2">
                              <h4 className="text-ui-base font-medium text-foreground">
                                Prompt and instructions
                              </h4>
                              {instructionSections.map((section) => (
                                <details
                                  key={section.label}
                                  className="overflow-hidden rounded-lg border border-border bg-card"
                                >
                                  <summary className="cursor-pointer select-none px-3 py-2 text-ui-base font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused">
                                    {section.label}
                                  </summary>
                                  <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-words border-t border-border px-3 py-2 font-mono text-ui-sm leading-5 text-foreground-subtle">
                                    {section.content}
                                  </pre>
                                </details>
                              ))}
                            </div>
                          ) : (
                            <SettingsNotice>
                              The engine reported no system prompt or instructions for this agent.
                            </SettingsNotice>
                          )}

                          <div className="space-y-2">
                            <h4 className="flex items-center gap-1.5 text-ui-base font-medium text-foreground">
                              Permission ruleset
                              <span className="text-ui-sm font-normal tabular-nums text-foreground-subtle">
                                {rules.length}
                              </span>
                            </h4>
                            {rules.length > 0 ? (
                              <div className="overflow-hidden rounded-lg border border-border bg-card">
                                {rules.map((rule, index) => (
                                  <div
                                    key={`${agent.id}-rule-${index}`}
                                    className="flex flex-wrap items-center gap-2 border-t border-border px-3 py-2 first:border-t-0"
                                  >
                                    <SettingsBadge variant={permissionEffectBadgeVariant(rule.effect)}>
                                      {rule.effect}
                                    </SettingsBadge>
                                    <span className="break-all font-mono text-ui-sm text-foreground">
                                      {rule.action}
                                    </span>
                                    <span className="min-w-0 break-all font-mono text-ui-sm text-foreground-subtle">
                                      {rule.resource}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <SettingsNotice>
                                The engine reported no permission rules for this agent.
                              </SettingsNotice>
                            )}
                          </div>

                          {detailError ? (
                            <SettingsNotice tone="error">{detailError}</SettingsNotice>
                          ) : null}
                        </>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              )
            })}
          </SettingsGroupCard>
        )}
      </div>

      <SettingsNotice>
        Agents and subagents are defined by the engine profile and workspace agent files. Model
        overrides are written to engine configuration; the other fields are read-only.
      </SettingsNotice>
    </div>
  )
}
