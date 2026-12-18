/**
 * Extracts plan steps from engine tool calls.
 *
 * OpenCode exposes the agent's plan as a `todowrite`/`todo` tool call whose
 * input carries `{ todos: [{ content, status }] }` (older builds use
 * `{ steps }` or `{ plan }`). The engine has no dedicated todo event, so the
 * store folds the latest plan tool call from the event stream and from
 * reloaded messages into the Plan/Tasks panels.
 */
import type { PlanStep } from "../data/types"

export type RawPlanStatus = "pending" | "in_progress" | "completed" | "cancelled"

export interface RawPlanItem {
  id?: string
  content?: string
  title?: string
  text?: string
  step?: string
  status?: string
  priority?: string
}

const PLAN_TOOL_PATTERN = /(^|[._-])(todo(s)?|plan)([._-]|$)|todowrite|todoread/i

/** True when a tool name is the agent's plan/todo writer. */
export function isPlanTool(name: string | undefined): boolean {
  return Boolean(name && PLAN_TOOL_PATTERN.test(name))
}

function mapStatus(value: unknown): PlanStep["status"] {
  const status = typeof value === "string" ? value.toLowerCase() : ""
  if (status === "completed" || status === "complete" || status === "done") return "done"
  if (
    status === "in_progress" ||
    status === "in-progress" ||
    status === "running" ||
    status === "active"
  ) {
    return "running"
  }
  return "pending"
}

function toPlanStep(item: unknown, index: number): PlanStep | null {
  if (typeof item === "string") {
    const title = item.trim()
    return title ? { id: `plan-${index}`, title, status: "pending" } : null
  }
  if (!item || typeof item !== "object") return null
  const row = item as RawPlanItem
  const title = String(row.content ?? row.title ?? row.text ?? row.step ?? "").trim()
  if (!title) return null
  if (String(row.status ?? "").toLowerCase() === "cancelled") return null
  return {
    id: typeof row.id === "string" && row.id ? row.id : `plan-${index}`,
    title,
    status: mapStatus(row.status),
  }
}

function fromArray(value: unknown[]): PlanStep[] | null {
  const steps = value
    .map((item, index) => toPlanStep(item, index))
    .filter((step): step is PlanStep => step !== null)
  return steps.length > 0 ? steps : null
}

function parseCandidate(value: unknown, depth = 0): PlanStep[] | null {
  if (depth > 4) return null
  if (typeof value === "string") {
    const trimmed = value.trim()
    if (!trimmed) return null
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        return parseCandidate(JSON.parse(trimmed), depth + 1)
      } catch {
        return null
      }
    }
    return null
  }
  if (Array.isArray(value)) return fromArray(value)
  if (!value || typeof value !== "object") return null
  const record = value as Record<string, unknown>
  for (const key of ["todos", "steps", "plan", "items", "tasks"]) {
    if (key in record) {
      const steps = parseCandidate(record[key], depth + 1)
      if (steps) return steps
    }
  }
  // Some engines wrap the payload in `{ state: { input } }` or `{ metadata }`.
  for (const key of ["input", "metadata", "output", "state"]) {
    if (key in record) {
      const steps = parseCandidate(record[key], depth + 1)
      if (steps) return steps
    }
  }
  return null
}

/**
 * Extract plan steps from a tool input/output payload. Accepts the payload
 * object, a JSON string, or an array of todo items.
 */
export function extractPlanSteps(value: unknown): PlanStep[] | null {
  return parseCandidate(value)
}

/** Fold the latest plan tool call from a raw engine message list. */
export function extractPlanFromEngineMessages(messages: unknown[]): PlanStep[] {
  const parts: Array<{
    name?: string
    state?: { input?: unknown; metadata?: unknown; output?: unknown }
  }> = []
  for (const raw of messages ?? []) {
    const message = raw as any
    if (message?.type !== "assistant" || !Array.isArray(message.content)) continue
    for (const part of message.content) {
      if (part?.type !== "tool") continue
      parts.push({
        name: part.name,
        state: {
          input: part.state?.input,
          metadata: part.state?.metadata,
          output: part.state?.output ?? part.state?.content,
        },
      })
    }
  }
  return extractPlanFromToolParts(parts)
}

/**
 * Fold the latest plan tool call from a flat list of engine tool parts (used
 * when reloading a session's messages).
 */
export function extractPlanFromToolParts(
  parts: Array<{ name?: string; state?: { input?: unknown; metadata?: unknown; output?: unknown } }>,
): PlanStep[] {
  let latest: PlanStep[] = []
  for (const part of parts) {
    if (!isPlanTool(part?.name)) continue
    const state = part.state ?? {}
    const steps =
      extractPlanSteps(state.metadata) ??
      extractPlanSteps(state.output) ??
      extractPlanSteps(state.input)
    if (steps) latest = steps
  }
  return latest
}
