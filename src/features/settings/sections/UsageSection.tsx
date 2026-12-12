import { useVulcanStore } from "../../../lib/store/useVulcanStore"

function formatCompact(value: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value)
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
  const tasks = useVulcanStore((state) => state.tasks)
  const totalTokens = tasks.reduce((sum, task) => sum + task.tokens, 0)
  const totalCost = tasks.reduce((sum, task) => sum + task.cost, 0)

  const metrics: MetricCard[] = [
    {
      label: "Sessions",
      value: String(tasks.length),
      hint: "Tasks in this workspace",
    },
    {
      label: "Tokens",
      value: formatCompact(totalTokens),
      hint: totalTokens === 0 ? "No tokens used" : "Prompt and completion",
    },
    {
      label: "Cost",
      value: formatCost(totalCost),
      hint: "All tracked sessions",
    },
  ]

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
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
      <p className="text-ui-sm leading-6 text-foreground-subtle">
        Totals are computed from the {tasks.length === 1 ? "session" : "sessions"} currently loaded
        in Vulcan. Usage historically stored by the engine is not included.
      </p>
    </div>
  )
}
