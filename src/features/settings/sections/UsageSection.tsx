import { useCallback, useEffect, useState } from "react"
import { ExternalLink, RefreshCw } from "lucide-react"
import { getUsageLimits, type EngineUsageLimits } from "../../../lib/engine/extras"
import { getLiveClient, useVulcanStore } from "../../../lib/store/useVulcanStore"
import { inTauri } from "../../../lib/tauri"
import { cn } from "../../../lib/utils"
import { formatDateTime } from "../settingsHelpers"
import {
  budgetModelLabels,
  clampPercent,
  formatUsagePercent,
  formatUsd,
  usageBudgetScope,
  usageMeterEntries,
} from "../settingsEngineHelpers"
import {
  SettingsActionNotices,
  SettingsBadge,
  SettingsButton,
  SettingsEmptyState,
  SettingsGroupCard,
  SettingsNotice,
  SettingsResourceHeader,
} from "../SettingsControls"

function formatCompact(value: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value)
}

function formatCount(value: number): string {
  return new Intl.NumberFormat("en-US").format(value)
}

function formatCost(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value)
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

interface MetricCard {
  label: string
  value: string
  hint: string
}

export function UsageSection() {
  const engineStats = useVulcanStore((state) => state.engineStats)
  const engine = useVulcanStore((state) => state.engine)
  const workspacePath = useVulcanStore((state) => state.workspacePath)
  const settingsError = useVulcanStore((state) => state.settingsError)
  const settingsMessage = useVulcanStore((state) => state.settingsMessage)
  const refreshStats = useVulcanStore((state) => state.refreshStats)
  const [refreshing, setRefreshing] = useState(false)
  const [usageLimits, setUsageLimits] = useState<EngineUsageLimits | null>(null)
  const [limitsLoaded, setLimitsLoaded] = useState(false)
  const [limitsLoading, setLimitsLoading] = useState(false)
  const [limitsError, setLimitsError] = useState<string | null>(null)
  const [openUrlError, setOpenUrlError] = useState<string | null>(null)

  const engineConnected = engine.connected

  const loadUsageLimits = useCallback(async () => {
    const client = getLiveClient()
    if (!client) return
    setLimitsLoading(true)
    setLimitsError(null)
    try {
      const directory = useVulcanStore.getState().workspacePath || undefined
      const limits = await getUsageLimits(client, directory)
      setUsageLimits(limits)
    } catch (error) {
      setLimitsError(messageOf(error))
    } finally {
      setLimitsLoading(false)
      setLimitsLoaded(true)
    }
  }, [])

  useEffect(() => {
    if (!engineConnected) return
    void loadUsageLimits()
  }, [engineConnected, engine.baseUrl, workspacePath, loadUsageLimits])

  async function handleRefresh() {
    if (refreshing) return
    setRefreshing(true)
    try {
      await Promise.all([refreshStats(), loadUsageLimits()])
    } finally {
      setRefreshing(false)
    }
  }

  async function openUsageUrl(url: string) {
    setOpenUrlError(null)
    try {
      if (inTauri()) {
        const { openUrl } = await import("@tauri-apps/plugin-opener")
        await openUrl(url)
      } else {
        window.open(url, "_blank", "noopener,noreferrer")
      }
    } catch (error) {
      setOpenUrlError(messageOf(error))
    }
  }

  const refreshButton = (
    <SettingsButton
      type="button"
      variant={engineStats ? "outline" : "primary"}
      size="sm"
      disabled={refreshing || !engineConnected}
      onClick={() => void handleRefresh()}
      aria-label="Refresh usage statistics and usage limits"
    >
      <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} aria-hidden="true" />
      Refresh
    </SettingsButton>
  )

  const meterEntries = usageLimits ? usageMeterEntries(usageLimits.go) : []
  const budgets = usageLimits?.budgets ?? []
  const usageWorkspace = usageLimits?.workspace

  const limitsSection = (
    <div className="space-y-2">
      <SettingsResourceHeader title="Usage limits" />
      {limitsError ? (
        <SettingsNotice tone="error">
          Could not load usage limits: {limitsError}
        </SettingsNotice>
      ) : null}
      {openUrlError ? (
        <SettingsNotice tone="error">
          Could not open the usage page: {openUrlError}
        </SettingsNotice>
      ) : null}
      {limitsLoading && !limitsLoaded ? (
        <SettingsNotice>Loading usage limits from the local engine…</SettingsNotice>
      ) : null}
      {limitsLoaded && !limitsLoading && !usageLimits && !limitsError ? (
        <SettingsEmptyState
          title="No usage limits"
          description="The engine reported no usage limits for this workspace."
        />
      ) : null}

      {usageLimits ? (
        <div className="space-y-3">
          <SettingsGroupCard>
            <div className="border-t border-border px-4 py-3 first:border-t-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-ui-base font-medium text-foreground">Workspace usage</div>
                  <p className="mt-1 text-ui-base leading-6 text-foreground-subtle">
                    {usageWorkspace?.name?.trim() ||
                      usageWorkspace?.id ||
                      "Limits reported by the engine for this workspace."}
                  </p>
                  {usageWorkspace?.usageURL ? (
                    <p className="mt-1 break-all font-mono text-ui-sm text-foreground-subtle">
                      {usageWorkspace.usageURL}
                    </p>
                  ) : null}
                </div>
                {usageWorkspace?.usageURL ? (
                  <SettingsButton
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void openUsageUrl(usageWorkspace.usageURL)}
                    aria-label="Open workspace usage page in browser"
                  >
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                    Open usage page
                  </SettingsButton>
                ) : null}
              </div>
            </div>

            {meterEntries.map((entry) => {
              const percent = clampPercent(entry.meter.percent)
              return (
                <div key={entry.key} className="border-t border-border px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-ui-base font-medium text-foreground">
                      {entry.label}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-ui-base font-medium tabular-nums text-foreground">
                        {formatUsagePercent(entry.meter.percent)}
                      </span>
                      {entry.meter.limited ? (
                        <SettingsBadge variant="danger">Limited</SettingsBadge>
                      ) : null}
                    </div>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${entry.label} usage`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(percent)}
                    className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface"
                  >
                    <div
                      className={cn(
                        "h-full rounded-full",
                        entry.meter.limited ? "bg-destructive" : "bg-brand",
                      )}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-ui-sm text-foreground-subtle">
                    Resets {formatDateTime(entry.meter.resetsAt)}
                  </p>
                </div>
              )
            })}
          </SettingsGroupCard>

          {meterEntries.length === 0 && budgets.length === 0 ? (
            <SettingsNotice>
              The engine reported workspace usage details but no Go meters or budgets.
            </SettingsNotice>
          ) : null}

          {budgets.length > 0 ? (
            <div className="space-y-2">
              <h4 className="flex items-center gap-1.5 text-ui-base font-medium text-foreground">
                Budgets
                <span className="text-ui-sm font-normal tabular-nums text-foreground-subtle">
                  {budgets.length}
                </span>
              </h4>
              <SettingsGroupCard>
                {budgets.map((budget, index) => {
                  const modelLabels = budgetModelLabels(budget)
                  const vendors = Array.isArray(budget.vendors) ? budget.vendors : []
                  const percent =
                    budget.limit > 0 ? clampPercent((budget.spent / budget.limit) * 100) : 0
                  return (
                    <div
                      key={budget.id || `budget-${index}`}
                      className="space-y-2 border-t border-border px-4 py-3 first:border-t-0"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-ui-base font-medium tabular-nums text-foreground">
                          {formatUsd(budget.spent)}{" "}
                          <span className="font-normal text-foreground-subtle">
                            of {formatUsd(budget.limit)}
                          </span>
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <SettingsBadge variant="outline">
                            {usageBudgetScope(budget)}
                          </SettingsBadge>
                          {budget.coverage === "models" ? (
                            <SettingsBadge variant="neutral">Selected models</SettingsBadge>
                          ) : null}
                          {budget.shared ? (
                            <SettingsBadge variant="info">Shared</SettingsBadge>
                          ) : null}
                        </div>
                      </div>
                      <div
                        role="progressbar"
                        aria-label="Budget spend"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(percent)}
                        className="h-1.5 w-full overflow-hidden rounded-full bg-surface"
                      >
                        <div
                          className="h-full rounded-full bg-brand"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <p className="text-ui-sm text-foreground-subtle">
                        Resets {formatDateTime(budget.resetsAt)}
                      </p>
                      {modelLabels.length > 0 ? (
                        <p className="break-words text-ui-sm text-foreground-subtle">
                          Models: {modelLabels.join(", ")}
                        </p>
                      ) : null}
                      {vendors.length > 0 ? (
                        <p className="break-words text-ui-sm text-foreground-subtle">
                          Vendors: {vendors.join(", ")}
                        </p>
                      ) : null}
                      {budget.id ? (
                        <p className="truncate font-mono text-ui-sm text-foreground-subtle">
                          Budget {budget.id}
                        </p>
                      ) : null}
                    </div>
                  )
                })}
              </SettingsGroupCard>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )

  if (!engineStats) {
    return (
      <div className="space-y-4">
        <SettingsActionNotices error={settingsError} message={settingsMessage} />
        {!engineConnected ? (
          <SettingsNotice>
            The local engine is not connected. Usage statistics and limits will load from the
            engine once it reconnects.
          </SettingsNotice>
        ) : null}
        <SettingsEmptyState
          title="No usage data yet"
          description="The local engine has not reported session, token, or cost statistics for this project yet. Refresh after the engine finishes starting."
          actions={refreshButton}
        />
        {limitsSection}
      </div>
    )
  }

  const metrics: MetricCard[] = [
    {
      label: "Sessions",
      value: formatCount(engineStats.sessions),
      hint: "Tasks tracked by the engine",
    },
    {
      label: "Subagents",
      value: formatCount(engineStats.subagents),
      hint: "Delegated agent sessions",
    },
    {
      label: "Prompts",
      value: formatCount(engineStats.prompts),
      hint: "Prompts sent to models",
    },
    {
      label: "Steps",
      value: formatCount(engineStats.steps),
      hint: "Model and tool steps",
    },
    {
      label: "Tokens",
      value: formatCompact(engineStats.tokens),
      hint: "Input, output, and reasoning",
    },
    {
      label: "Cost",
      value: formatCost(engineStats.cost),
      hint: "Total reported cost",
    },
    {
      label: "Active days",
      value: formatCount(engineStats.activeDays),
      hint: "Days with recorded activity",
    },
    {
      label: "Streak",
      value: formatCount(engineStats.streak),
      hint: "Consecutive active days",
    },
  ]

  return (
    <div className="space-y-4">
      <SettingsActionNotices error={settingsError} message={settingsMessage} />
      {!engineConnected ? (
        <SettingsNotice>
          The local engine is not connected. Showing the most recent statistics it reported.
        </SettingsNotice>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-ui-sm leading-5 text-foreground-subtle">
          Reported by the local engine for the current project.
        </p>
        {refreshButton}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-border bg-card px-4 py-4 shadow-none"
          >
            <div className="text-ui-sm text-foreground-subtle">{metric.label}</div>
            <div className="mt-1 text-ui-xl font-semibold tabular-nums text-foreground">
              {metric.value}
            </div>
            <div className="mt-1 text-ui-sm text-foreground-subtle">{metric.hint}</div>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <SettingsResourceHeader title="Model breakdown" count={engineStats.models.length} />
        {engineStats.models.length > 0 ? (
          <SettingsGroupCard>
            <div role="table" aria-label="Usage by model">
              <div
                role="row"
                className="hidden border-b border-border bg-surface px-4 py-2 text-ui-sm text-foreground-subtle sm:grid sm:grid-cols-[minmax(0,1fr)_140px_110px] sm:gap-3"
              >
                <span role="columnheader">Provider / model</span>
                <span role="columnheader" className="text-right">
                  Tokens
                </span>
                <span role="columnheader" className="text-right">
                  Cost
                </span>
              </div>
              {engineStats.models.map((entry, index) => (
                <div
                  key={`${entry.provider ?? "unknown"}:${entry.model}:${index}`}
                  role="row"
                  className="grid gap-1 border-t border-border px-4 py-2.5 first:border-t-0 sm:grid-cols-[minmax(0,1fr)_140px_110px] sm:items-center sm:gap-3"
                >
                  <span role="cell" className="min-w-0">
                    <span className="block truncate font-mono text-ui-sm text-foreground">
                      {entry.model}
                    </span>
                    <span className="block truncate text-ui-sm text-foreground-subtle">
                      {entry.provider || "Unknown provider"}
                    </span>
                  </span>
                  <span
                    role="cell"
                    className="text-ui-sm tabular-nums text-foreground-subtle sm:text-right"
                  >
                    {formatCompact(entry.tokens ?? 0)} tokens
                  </span>
                  <span
                    role="cell"
                    className="text-ui-sm tabular-nums text-foreground-subtle sm:text-right"
                  >
                    {formatCost(entry.cost ?? 0)}
                  </span>
                </div>
              ))}
            </div>
          </SettingsGroupCard>
        ) : (
          <SettingsNotice>
            The engine did not report a per-model breakdown for this project.
          </SettingsNotice>
        )}
      </div>

      {limitsSection}

      <SettingsNotice>
        These totals come from the local engine&apos;s statistics endpoint for this project. They
        include historical engine sessions and are not limited to the tasks loaded in this window.
      </SettingsNotice>
    </div>
  )
}
