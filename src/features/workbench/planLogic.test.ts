import { describe, expect, it } from "vitest"
import type { PlanStep } from "../../lib/data/types"
import { planProgress } from "./planLogic"

function step(id: string, status: PlanStep["status"]): PlanStep {
  return { id, title: `Step ${id}`, status }
}

describe("planProgress", () => {
  it("falls back to the stored task progress when there are no steps", () => {
    expect(planProgress([], 0.5)).toEqual({
      completed: 0,
      total: 0,
      ratio: 0.5,
      percent: 50,
    })
    expect(planProgress([], 2).percent).toBe(100)
    expect(planProgress([], Number.NaN).percent).toBe(0)
  })

  it("derives progress from step statuses", () => {
    const steps = [step("1", "done"), step("2", "running"), step("3", "pending")]
    expect(planProgress(steps, 0.9)).toEqual({
      completed: 1,
      total: 3,
      ratio: 1 / 3,
      percent: 33,
    })
    expect(planProgress([step("1", "done"), step("2", "done")], 0)).toEqual({
      completed: 2,
      total: 2,
      ratio: 1,
      percent: 100,
    })
  })
})
