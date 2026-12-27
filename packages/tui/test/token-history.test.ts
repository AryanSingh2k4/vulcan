import { expect, test } from "bun:test"
import { history, buckets, plot } from "../src/feature-plugins/system/token-history"
import { cacheWindow, cpuPercent, meter } from "../src/component/prompt/telemetry"

test("history keeps leap day and conserves usage across column widths", () => {
  const days = history(new Date(2025, 1, 27), 365, [
    { date: "2024-02-29", tokens: 50 },
    { date: "2025-02-27", tokens: 34 },
    { date: "2024-02-28", tokens: 100 },
  ])
  expect(days[0].date).toBe("2024-02-29")
  for (const width of [12, 80, 110]) {
    const groups = buckets(days, width)
    expect(groups.length).toBeLessThanOrEqual(width)
    expect(groups.reduce((sum, item) => sum + item.tokens, 0)).toBe(84)
  }
  expect(plot([0, 2, 4], 2, true)).toEqual(["  █", " ██"])
  expect(plot([0, 0], 2, false)).toEqual(["  ", "●●"])
})
test("cache estimates expire and respect model overrides", () => {
  expect(cacheWindow("anthropic", undefined, 1000)?.label).toBe("~warm 4:59")
  expect(cacheWindow("anthropic", "1h", 300000)?.label).toBe("~warm 55:00")
  expect(cacheWindow("custom", "5m", 300001)?.label).toBe("~expired")
  expect(cacheWindow("custom", undefined, 0)).toBeUndefined()
  expect(cacheWindow("custom", "1h", -1)).toBeUndefined()
})
test("CPU uses deltas and waits for a sample", () => {
  const start = { idle: 100, total: 200, ram: 50 }
  expect(cpuPercent(start, start)).toBeUndefined()
  expect(cpuPercent(start, { ...start, idle: 175, total: 300 })).toBe(25)
  expect(meter(undefined, false)).toBe("—")
})
