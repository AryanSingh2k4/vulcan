import { describe, expect, it } from "vitest"
import {
  baseName,
  buildAutomationInput,
  detectWindows,
  formatDateTime,
  isBrowserMcpName,
  isBrowserMcpServer,
  mcpStatusBadge,
  mcpStatusTone,
  playwrightMcpCommand,
  validateCronExpression,
  validateEveryDuration,
  type AutomationDraft,
} from "./settingsHelpers"

const BASE_DRAFT: AutomationDraft = {
  name: "Morning review",
  scheduleType: "every",
  every: "1 hour",
  cron: "0 9 * * *",
  at: "2026-12-19T09:30",
  actionType: "prompt",
  prompt: "Review open changes",
  command: "echo hello",
}

describe("path and browser helpers", () => {
  it("extracts base names from unix and windows paths", () => {
    expect(baseName("/usr/bin/zsh")).toBe("zsh")
    expect(baseName("C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe")).toBe(
      "powershell.exe",
    )
    expect(baseName("C:/Program Files/Git/bin/bash.exe")).toBe("bash.exe")
  })

  it("detects windows and builds the Playwright command", () => {
    expect(detectWindows("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe(true)
    expect(detectWindows("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)")).toBe(false)
    expect(playwrightMcpCommand("Windows NT 10.0")).toBe("cmd /c npx -y @playwright/mcp@latest")
    expect(playwrightMcpCommand("Macintosh")).toBe("npx -y @playwright/mcp@latest")
  })

  it("matches browser related MCP server names case-insensitively", () => {
    expect(isBrowserMcpName("playwright")).toBe(true)
    expect(isBrowserMcpName("Playwright Browser")).toBe(true)
    expect(isBrowserMcpName("chrome-devtools")).toBe(true)
    expect(isBrowserMcpName("filesystem")).toBe(false)
    expect(isBrowserMcpServer({ name: "mcp", title: "Selenium grid" })).toBe(true)
    expect(isBrowserMcpServer({ name: "memory" })).toBe(false)
  })

  it("maps MCP statuses to dot tones and badge variants", () => {
    expect(mcpStatusTone("connected")).toBe("success")
    expect(mcpStatusTone("failed")).toBe("danger")
    expect(mcpStatusTone("pending")).toBe("warning")
    expect(mcpStatusBadge("connected")).toBe("success")
    expect(mcpStatusBadge("failed")).toBe("danger")
    expect(mcpStatusBadge("disabled")).toBe("neutral")
  })

  it("formats timestamps safely", () => {
    expect(formatDateTime(undefined)).toBe("—")
    expect(formatDateTime(Number.NaN)).toBe("—")
    expect(formatDateTime(1_700_000_000_000)).not.toBe("—")
  })
})

describe("validateEveryDuration", () => {
  it("accepts human durations", () => {
    expect(validateEveryDuration("1 hour")).toBeNull()
    expect(validateEveryDuration("30 minutes")).toBeNull()
    expect(validateEveryDuration("1 hour 30 minutes")).toBeNull()
    expect(validateEveryDuration("15m")).toBeNull()
  })

  it("rejects empty, non-duration, and zero values", () => {
    expect(validateEveryDuration("")).toMatch(/Enter an interval/)
    expect(validateEveryDuration("hourly")).toMatch(/Enter an interval/)
    expect(validateEveryDuration("soon")).toMatch(/Enter an interval/)
    expect(validateEveryDuration("1 fortnight")).toMatch(/time units/)
    expect(validateEveryDuration("0 minutes")).toMatch(/greater than zero/)
    expect(validateEveryDuration("5 minutes extra")).toMatch(/Enter an interval/)
  })
})

describe("validateCronExpression", () => {
  it("accepts standard five field expressions", () => {
    expect(validateCronExpression("0 9 * * *")).toBeNull()
    expect(validateCronExpression("*/15 * * * *")).toBeNull()
    expect(validateCronExpression("0 8-18 * * 1-5")).toBeNull()
    expect(validateCronExpression("0 0 1 JAN MON")).toBeNull()
    expect(validateCronExpression("5,10 3 * * 0,7")).toBeNull()
  })

  it("rejects missing fields and out of range values", () => {
    expect(validateCronExpression("")).toMatch(/Enter a cron expression/)
    expect(validateCronExpression("0 9 * *")).toMatch(/5 cron fields/)
    expect(validateCronExpression("0 25 * * *")).toMatch(/hour value must be between 0 and 23/)
    expect(validateCronExpression("60 9 * * *")).toMatch(/minute value must be between 0 and 59/)
    expect(validateCronExpression("0 9 32 * *")).toMatch(/day of month value/)
    expect(validateCronExpression("0 9 * 13 *")).toMatch(/month value/)
    expect(validateCronExpression("0 9 * * 9")).toMatch(/weekday value/)
    expect(validateCronExpression("0 9 * * 5-1")).toMatch(/range must start before/)
    expect(validateCronExpression("*/0 * * * *")).toMatch(/step must be a positive number/)
    expect(validateCronExpression("abc 9 * * *")).toMatch(/minute field contains an invalid/)
    expect(validateCronExpression("0 9 ? * *")).toMatch(
      /day of month field contains unsupported characters/,
    )
  })
})

describe("buildAutomationInput", () => {
  it("builds an every schedule with a prompt", () => {
    const result = buildAutomationInput(BASE_DRAFT)
    expect(result.errors).toEqual({})
    expect(result.input).toEqual({
      name: "Morning review",
      schedule: { type: "every", every: "1 hour" },
      action: { type: "prompt", prompt: "Review open changes" },
    })
  })

  it("builds a normalized cron schedule with a shell command", () => {
    const result = buildAutomationInput({
      ...BASE_DRAFT,
      scheduleType: "cron",
      cron: "  0   9 * * * ",
      actionType: "shell",
      command: "  npm test  ",
    })
    expect(result.input).toEqual({
      name: "Morning review",
      schedule: { type: "cron", cron: "0 9 * * *" },
      action: { type: "shell", command: "npm test" },
    })
  })

  it("converts datetime-local values to an ISO timestamp", () => {
    const result = buildAutomationInput({ ...BASE_DRAFT, scheduleType: "at" })
    const expected = new Date("2026-12-19T09:30").toISOString()
    expect(result.input?.schedule).toEqual({ type: "at", at: expected })
  })

  it("reports field errors for missing or invalid values", () => {
    const result = buildAutomationInput({
      ...BASE_DRAFT,
      name: "   ",
      scheduleType: "cron",
      cron: "bad",
      actionType: "shell",
      command: " ",
    })
    expect(result.input).toBeUndefined()
    expect(result.errors).toEqual({
      name: "Give the automation a name.",
      schedule: "Use 5 cron fields: minute hour day-of-month month weekday.",
      action: "Enter the shell command to run.",
    })
  })

  it("rejects missing and invalid at values", () => {
    expect(buildAutomationInput({ ...BASE_DRAFT, scheduleType: "at", at: "" }).errors.schedule).toBe(
      "Choose the date and time to run.",
    )
    expect(
      buildAutomationInput({ ...BASE_DRAFT, scheduleType: "at", at: "not-a-date" }).errors.schedule,
    ).toBe("Choose a valid date and time.")
  })

  it("requires prompt text for prompt actions", () => {
    expect(
      buildAutomationInput({ ...BASE_DRAFT, prompt: "  " }).errors.action,
    ).toBe("Enter the prompt to send to the agent.")
  })
})
