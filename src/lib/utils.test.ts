import { afterEach, describe, expect, it, vi } from "vitest"
import {
  formatCost,
  formatElapsed,
  formatTokens,
  initials,
  timeAgo,
} from "./utils"

afterEach(() => {
  vi.useRealTimers()
})

describe("formatElapsed", () => {
  it("formats sub-minute durations in seconds", () => {
    expect(formatElapsed(0)).toBe("0s")
    expect(formatElapsed(9)).toBe("9s")
    expect(formatElapsed(59)).toBe("59s")
  })

  it("formats minutes with zero-padded seconds", () => {
    expect(formatElapsed(60)).toBe("1m 00s")
    expect(formatElapsed(65)).toBe("1m 05s")
    expect(formatElapsed(125)).toBe("2m 05s")
  })
})

describe("formatCost", () => {
  it("always shows two decimal places with a dollar sign", () => {
    expect(formatCost(0)).toBe("$0.00")
    expect(formatCost(1.5)).toBe("$1.50")
    expect(formatCost(12.345)).toBe("$12.35")
  })
})

describe("formatTokens", () => {
  it("prints raw counts below one thousand", () => {
    expect(formatTokens(0)).toBe("0")
    expect(formatTokens(999)).toBe("999")
  })

  it("abbreviates thousands and millions with one decimal", () => {
    expect(formatTokens(1_000)).toBe("1.0k")
    expect(formatTokens(1_500)).toBe("1.5k")
    expect(formatTokens(999_999)).toBe("1000.0k")
    expect(formatTokens(1_000_000)).toBe("1.0M")
    expect(formatTokens(2_500_000)).toBe("2.5M")
  })
})

describe("timeAgo", () => {
  function at(now: string): void {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(now))
  }

  it("reports seconds for very recent timestamps", () => {
    at("2026-01-01T00:00:00.000Z")
    expect(timeAgo("2026-01-01T00:00:00.000Z")).toBe("1s ago")
    expect(timeAgo("2025-12-31T23:59:30.000Z")).toBe("30s ago")
  })

  it("reports minutes, hours and days", () => {
    at("2026-01-01T00:00:00.000Z")
    expect(timeAgo("2025-12-31T23:58:00.000Z")).toBe("2m ago")
    expect(timeAgo("2025-12-31T21:00:00.000Z")).toBe("3h ago")
    expect(timeAgo("2025-12-28T00:00:00.000Z")).toBe("4d ago")
  })
})

describe("initials", () => {
  it("takes up to two initials from a name", () => {
    expect(initials("Ada Lovelace")).toBe("AL")
    expect(initials("vulcan")).toBe("V")
    expect(initials("grace brewster hopper")).toBe("GB")
  })

  it("handles extra whitespace and single-character parts", () => {
    expect(initials("  alan   turing ")).toBe("AT")
    expect(initials("x y")).toBe("XY")
  })
})
