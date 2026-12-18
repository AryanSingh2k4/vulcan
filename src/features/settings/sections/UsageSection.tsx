import { useState } from "react"
import { RefreshCw } from "lucide-react"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"
import {
  SettingsActionNotices,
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

interface MetricCard {
  label: string
  value: string
  hint: string
}

export function UsageSection() {
  const engineStats = useVulcanStore((state) => state.engineStats)
  const engine = useVulcanStore((state) => state.engine)
  const settingsError = useVulcanStore((state) => state.settingsError)
  const settingsMessage = useVulcanStore((state) => state.settingsMessage)
  const refreshStats = useVulcanStore((state) => state.refreshStats)
  const [refreshing, setRefreshing] = useState(false)

  const engineConnected = engine.connected

  async function handleRefresh() {
    if (refreshing) return
    setRefreshing(true)
    try {
      await refreshStats()
    } finally {
      setRefreshing(false)
    }
  }

  const refreshButton = (
    <SettingsButton
      type="button"
      variant={engineStats ? "outline" : "primary"}
      size="sm"
      disabled={refreshing || !engineConnected}
      onClick={() => void handleRefresh()}
      aria-label="Refresh usage statistics"
    >
      <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} aria-hidden="true" />
      Refresh
    </SettingsButton>
  )

  if (!engineStats) {
    return (
      <div className="space-y-4">
        <SettingsActionNotices error={settingsError} message={settingsMessage} />
        {!engineConnected ? (
          <SettingsNotice>
            The local engine is not connected. Usage statistics will load from the engine once it
            reconnects.
          </SettingsNotice>
        ) : null}
        <SettingsEmptyState
          title="No usage data yet"
          description="The local engine has not reported session, token, or cost statistics for this project yet. Refresh after the engine finishes starting."
          actions={refreshButton}
        />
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

      <SettingsNotice>
        These totals come from the local engine&apos;s statistics endpoint for this project. They
        include historical engine sessions and are not limited to the tasks loaded in this window.
      </SettingsNotice>
    </div>
  )
}
