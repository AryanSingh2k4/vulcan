import type { McpServerInfo } from "../../lib/data/types"

export type McpStatusTone = "neutral" | "info" | "success" | "warning" | "danger" | "brand"
export type McpStatusBadge = "neutral" | "success" | "warning" | "danger" | "outline"

export function baseName(path: string): string {
  const parts = path.split(/[\\/]/).filter(Boolean)
  return parts[parts.length - 1] ?? path
}

export function detectWindows(userAgent: string): boolean {
  return /Windows/i.test(userAgent)
}

export function playwrightMcpCommand(userAgent: string): string {
  return detectWindows(userAgent)
    ? "cmd /c npx -y @playwright/mcp@latest"
    : "npx -y @playwright/mcp@latest"
}

const BROWSER_MCP_TOKENS = ["playwright", "puppeteer", "browser", "chrome", "selenium"] as const

export function isBrowserMcpName(name: string): boolean {
  const normalized = name.toLowerCase()
  return BROWSER_MCP_TOKENS.some((token) => normalized.includes(token))
}

export function isBrowserMcpServer(server: Pick<McpServerInfo, "name" | "title">): boolean {
  return isBrowserMcpName(`${server.name} ${server.title ?? ""}`)
}

export function mcpStatusTone(status: McpServerInfo["status"]): McpStatusTone {
  switch (status) {
    case "connected":
      return "success"
    case "pending":
      return "warning"
    case "failed":
      return "danger"
    case "needs_auth":
      return "warning"
    case "unknown":
      return "info"
    default:
      return "neutral"
  }
}

export function mcpStatusBadge(status: McpServerInfo["status"]): McpStatusBadge {
  switch (status) {
    case "connected":
      return "success"
    case "pending":
    case "needs_auth":
      return "warning"
    case "failed":
      return "danger"
    case "unknown":
      return "outline"
    default:
      return "neutral"
  }
}

export function formatDateTime(timestamp: number | undefined): string {
  if (!timestamp) return "—"
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleString()
}

/* -------------------------------------------------------------------------- */
/* Automation form                                                            */
/* -------------------------------------------------------------------------- */

export type AutomationScheduleType = "every" | "cron" | "at"
export type AutomationActionType = "prompt" | "shell"

export interface AutomationDraft {
  name: string
  scheduleType: AutomationScheduleType
  every: string
  cron: string
  at: string
  actionType: AutomationActionType
  prompt: string
  command: string
}

export interface AutomationFormErrors {
  name?: string
  schedule?: string
  action?: string
}

export type AutomationCreateInput = {
  name: string
  schedule:
    | { type: "every"; every: string }
    | { type: "cron"; cron: string }
    | { type: "at"; at: string }
  action: { type: "prompt"; prompt: string } | { type: "shell"; command: string }
}

const DURATION_PART = /^(\d+(?:\.\d+)?)\s*(ms|milliseconds?|s|secs?|seconds?|m|mins?|minutes?|h|hrs?|hours?|d|days?|w|weeks?)$/i

export function validateEveryDuration(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return "Enter an interval such as 30 minutes or 1 hour."
  const parts = trimmed.match(/\d+(?:\.\d+)?\s*[A-Za-z]+/g)
  if (!parts || parts.length === 0) {
    return "Enter an interval such as 30 minutes or 1 hour."
  }
  if (parts.join("").replace(/\s+/g, "").toLowerCase() !== trimmed.replace(/\s+/g, "").toLowerCase()) {
    return "Enter an interval such as 30 minutes or 1 hour."
  }
  for (const part of parts) {
    const match = DURATION_PART.exec(part.trim())
    if (!match) return "Use time units such as minutes, hours, or days."
    if (Number(match[1]) <= 0) return "The interval must be greater than zero."
  }
  return null
}

const CRON_FIELD_LABELS = ["minute", "hour", "day of month", "month", "weekday"] as const
const CRON_FIELD_RANGES: ReadonlyArray<readonly [number, number]> = [
  [0, 59],
  [0, 23],
  [1, 31],
  [1, 12],
  [0, 7],
]

function validateCronField(field: string, index: number): string | null {
  const [min, max] = CRON_FIELD_RANGES[index]
  const label = CRON_FIELD_LABELS[index]
  if (!/^[0-9A-Za-z*/,\-]+$/.test(field)) {
    return `The ${label} field contains unsupported characters.`
  }
  for (const part of field.split(",")) {
    if (!part) return `The ${label} field has an empty list item.`
    if (part === "*") continue
    const stepMatch = /^(\*|\d+)\/(\d+)$/.exec(part)
    if (stepMatch) {
      const step = Number(stepMatch[2])
      if (!Number.isInteger(step) || step <= 0) {
        return `The ${label} step must be a positive number.`
      }
      if (/^\d+$/.test(stepMatch[1])) {
        const value = Number(stepMatch[1])
        if (value < min || value > max) {
          return `The ${label} value must be between ${min} and ${max}.`
        }
      }
      continue
    }
    const rangeMatch = /^(\d+)-(\d+)$/.exec(part)
    if (rangeMatch) {
      const start = Number(rangeMatch[1])
      const end = Number(rangeMatch[2])
      if (start < min || start > max || end < min || end > max) {
        return `The ${label} range must be between ${min} and ${max}.`
      }
      if (start > end) return `The ${label} range must start before it ends.`
      continue
    }
    if (/^\d+$/.test(part)) {
      const value = Number(part)
      if (value < min || value > max) {
        return `The ${label} value must be between ${min} and ${max}.`
      }
      continue
    }
    if (/^[A-Za-z]{3}$/.test(part) && (index === 3 || index === 4)) {
      continue
    }
    return `The ${label} field contains an invalid expression.`
  }
  return null
}

export function validateCronExpression(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return "Enter a cron expression such as 0 9 * * *."
  const fields = trimmed.split(/\s+/)
  if (fields.length !== 5) {
    return "Use 5 cron fields: minute hour day-of-month month weekday."
  }
  for (let index = 0; index < fields.length; index += 1) {
    const error = validateCronField(fields[index], index)
    if (error) return error
  }
  return null
}

export function buildAutomationInput(draft: AutomationDraft): {
  input?: AutomationCreateInput
  errors: AutomationFormErrors
} {
  const errors: AutomationFormErrors = {}
  const name = draft.name.trim()
  if (!name) errors.name = "Give the automation a name."

  let schedule: AutomationCreateInput["schedule"] | undefined
  if (draft.scheduleType === "every") {
    const error = validateEveryDuration(draft.every)
    if (error) {
      errors.schedule = error
    } else {
      schedule = { type: "every", every: draft.every.trim() }
    }
  } else if (draft.scheduleType === "cron") {
    const error = validateCronExpression(draft.cron)
    if (error) {
      errors.schedule = error
    } else {
      schedule = { type: "cron", cron: draft.cron.trim().replace(/\s+/g, " ") }
    }
  } else {
    const trimmed = draft.at.trim()
    if (!trimmed) {
      errors.schedule = "Choose the date and time to run."
    } else {
      const parsed = new Date(trimmed)
      if (Number.isNaN(parsed.getTime())) {
        errors.schedule = "Choose a valid date and time."
      } else {
        schedule = { type: "at", at: parsed.toISOString() }
      }
    }
  }

  let action: AutomationCreateInput["action"] | undefined
  if (draft.actionType === "prompt") {
    const prompt = draft.prompt.trim()
    if (!prompt) {
      errors.action = "Enter the prompt to send to the agent."
    } else {
      action = { type: "prompt", prompt }
    }
  } else {
    const command = draft.command.trim()
    if (!command) {
      errors.action = "Enter the shell command to run."
    } else {
      action = { type: "shell", command }
    }
  }

  if (!schedule || !action || errors.name) return { errors }
  return {
    input: {
      name,
      schedule,
      action,
    },
    errors,
  }
}
