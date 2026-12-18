import type { PlanStep } from "../../lib/data/types"

export interface PlanProgress {
  completed: number
  total: number
  ratio: number
  percent: number
}

function clampRatio(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(1, value))
}

/**
 * Progress derived from real plan steps. Falls back to the task's stored
 * progress only when no plan steps are available yet.
 */
export function planProgress(steps: PlanStep[], fallback = 0): PlanProgress {
  const total = steps.length
  if (total === 0) {
    const ratio = clampRatio(fallback)
    return { completed: 0, total: 0, ratio, percent: Math.round(ratio * 100) }
  }
  const completed = steps.filter((step) => step.status === "done").length
  const ratio = completed / total
  return { completed, total, ratio, percent: Math.round(ratio * 100) }
}
