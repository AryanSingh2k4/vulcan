/**
 * Pure formatting/validation helpers for the engine-backed settings sections:
 * permissions, subagents, projects, usage limits and engine server details.
 */
import type {
  EngineFeatureFlags,
  EnginePermissionRequest,
  EngineSavedPermission,
  EngineUsageBudget,
  EngineUsageLimits,
  EngineUsageMeter,
} from "../../lib/engine/extras"
import { providerDisplayId, scrubEngineBrand } from "./displayHelpers"

/* -------------------------------------------------------------------------- */
/* Permissions                                                                */
/* -------------------------------------------------------------------------- */

export interface PermissionTaskRef {
  id: string
  sessionId?: string
  title: string
}

export function resolvePermissionTaskTitle(
  tasks: readonly PermissionTaskRef[],
  sessionID: string,
): string | null {
  if (!sessionID) return null
  const task = tasks.find((item) => item.sessionId === sessionID || item.id === sessionID)
  const title = task?.title?.trim()
  return title ? title : null
}

export function formatPermissionSource(
  source?: EnginePermissionRequest["source"] | null,
): string | null {
  if (!source) return null
  const parts: string[] = []
  if (source.type) parts.push(source.type)
  if (source.id) parts.push(`call ${source.id}`)
  if (source.messageID) parts.push(`message ${source.messageID}`)
  return parts.length > 0 ? parts.join(" · ") : null
}

export function filterSavedPermissions(
  rules: readonly EngineSavedPermission[],
  query: string,
): EngineSavedPermission[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return [...rules]
  return rules.filter(
    (rule) =>
      rule.action.toLowerCase().includes(needle) ||
      rule.resource.toLowerCase().includes(needle),
  )
}

export interface SavedPermissionPatch {
  action?: string
  resource?: string
}

export function buildSavedPermissionPatch(
  original: { action: string; resource: string },
  draft: { action: string; resource: string },
): { patch: SavedPermissionPatch | null; error: string | null } {
  const action = draft.action.trim()
  const resource = draft.resource.trim()
  if (!action) return { patch: null, error: "Action cannot be empty." }
  if (!resource) return { patch: null, error: "Resource cannot be empty." }

  const patch: SavedPermissionPatch = {}
  if (action !== original.action.trim()) patch.action = action
  if (resource !== original.resource.trim()) patch.resource = resource
  if (!patch.action && !patch.resource) {
    return { patch: null, error: "No changes to save." }
  }
  return { patch, error: null }
}

export type PermissionEffectBadgeVariant = "success" | "warning" | "danger" | "neutral"

export function permissionEffectBadgeVariant(effect: string): PermissionEffectBadgeVariant {
  switch (effect.toLowerCase()) {
    case "allow":
      return "success"
    case "ask":
      return "warning"
    case "deny":
      return "danger"
    default:
      return "neutral"
  }
}

/* -------------------------------------------------------------------------- */
/* Subagents                                                                  */
/* -------------------------------------------------------------------------- */

export function agentModelString(
  model?: { id?: string; providerID?: string; variant?: string } | null,
): string | null {
  if (!model?.providerID || !model.id) return null
  const variant = model.variant?.trim()
  return `${model.providerID}/${model.id}${variant ? `#${variant}` : ""}`
}

export interface AgentInstructionSection {
  label: string
  content: string
}

export function agentInstructionSections(agent: {
  system?: string | null
  instructions?: string | { selected?: string; unselected?: string } | null
}): AgentInstructionSection[] {
  const sections: AgentInstructionSection[] = []
  const system = typeof agent.system === "string" ? agent.system.trim() : ""
  if (system) sections.push({ label: "System prompt", content: system })

  if (typeof agent.instructions === "string") {
    const content = agent.instructions.trim()
    if (content) sections.push({ label: "Instructions", content })
  } else if (agent.instructions && typeof agent.instructions === "object") {
    const selected =
      typeof agent.instructions.selected === "string" ? agent.instructions.selected.trim() : ""
    const unselected =
      typeof agent.instructions.unselected === "string"
        ? agent.instructions.unselected.trim()
        : ""
    if (selected) sections.push({ label: "Instructions (selected)", content: selected })
    if (unselected) sections.push({ label: "Instructions (unselected)", content: unselected })
  }
  return sections
}

/* -------------------------------------------------------------------------- */
/* Usage limits                                                               */
/* -------------------------------------------------------------------------- */

export function clampPercent(percent: number): number {
  if (!Number.isFinite(percent)) return 0
  return Math.max(0, Math.min(100, percent))
}

export function formatUsagePercent(percent: number): string {
  if (!Number.isFinite(percent)) return "—"
  const rounded = Math.round(clampPercent(percent) * 10) / 10
  return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)}%`
}

export function formatUsd(value: number): string {
  if (!Number.isFinite(value)) return "—"
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value)
}

export interface UsageMeterEntry {
  key: "rolling" | "weekly" | "monthly"
  label: string
  meter: EngineUsageMeter
}

export function usageMeterEntries(
  go: EngineUsageLimits["go"] | null | undefined,
): UsageMeterEntry[] {
  if (!go) return []
  const entries: UsageMeterEntry[] = []
  if (go.rolling) entries.push({ key: "rolling", label: "Rolling window", meter: go.rolling })
  if (go.weekly) entries.push({ key: "weekly", label: "Weekly", meter: go.weekly })
  if (go.monthly) entries.push({ key: "monthly", label: "Monthly", meter: go.monthly })
  return entries
}

export function usageBudgetScope(
  budget: Pick<EngineUsageBudget, "scope" | "per">,
): string {
  const scope =
    budget.scope === "each"
      ? "Each member"
      : budget.scope === "combined"
        ? "Combined"
        : budget.scope
  const per =
    budget.per === "set"
      ? "per model set"
      : budget.per === "model"
        ? "per model"
        : budget.per
  return `${scope} · ${per}`
}

export function budgetModelLabels(budget: EngineUsageBudget): string[] {
  const models = Array.isArray(budget.models) ? budget.models : []
  return models.map((raw) => {
    const model = raw as unknown as Record<string, unknown>
    const text = (value: unknown) =>
      typeof value === "string" && value.trim() ? value.trim() : ""
    const name = scrubEngineBrand(text(model.name))
    const provider = providerDisplayId(text(model.providerID) || text(model.provider))
    const modelID = scrubEngineBrand(text(model.modelID) || text(model.model) || text(model.id))
    if (provider && modelID) return name ? `${name} (${provider}/${modelID})` : `${provider}/${modelID}`
    if (name) return name
    if (modelID) return modelID
    if (provider) return provider
    return "Unknown model"
  })
}

/* -------------------------------------------------------------------------- */
/* Projects                                                                   */
/* -------------------------------------------------------------------------- */

export interface ProjectEditValues {
  name: string
  color: string
  startCommand: string
}

export interface ProjectUpdatePayload {
  projectID: string
  name?: string
  icon?: { color?: string }
  commands?: { start?: string }
}

const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/

export function validateHexColor(value: string): string | null {
  return HEX_COLOR.test(value) ? null : "Enter a hex color such as #4f46e5."
}

export function buildProjectUpdatePayload(
  projectID: string,
  baseline: ProjectEditValues,
  draft: ProjectEditValues,
): { payload: ProjectUpdatePayload | null; error: string | null } {
  const name = draft.name.trim()
  const color = draft.color.trim()
  const start = draft.startCommand.trim()
  const baselineName = baseline.name.trim()
  const baselineColor = baseline.color.trim()
  const baselineStart = baseline.startCommand.trim()

  const payload: ProjectUpdatePayload = { projectID }

  if (name !== baselineName) {
    if (!name) return { payload: null, error: "Project name cannot be empty." }
    payload.name = name
  }

  if (color !== baselineColor) {
    if (color) {
      const colorError = validateHexColor(color)
      if (colorError) return { payload: null, error: colorError }
    }
    payload.icon = { color }
  }

  if (start !== baselineStart) {
    payload.commands = { start }
  }

  if (!payload.name && !payload.icon && !payload.commands) {
    return { payload: null, error: "No project changes to save." }
  }
  return { payload, error: null }
}

/* -------------------------------------------------------------------------- */
/* General / engine server                                                    */
/* -------------------------------------------------------------------------- */

export interface FeatureFlagEntry {
  key: string
  enabled: boolean
}

const KNOWN_FEATURE_FLAGS = ["full_codemode", "mcp_apps", "env_secrets"]

export function featureFlagEntries(
  flags: EngineFeatureFlags | null | undefined,
): FeatureFlagEntry[] {
  if (!flags) return []
  const entries = Object.entries(flags)
    .filter((pair): pair is [string, boolean] => typeof pair[1] === "boolean")
    .map(([key, enabled]) => ({ key, enabled }))
  const rank = (key: string) => {
    const index = KNOWN_FEATURE_FLAGS.indexOf(key)
    return index === -1 ? KNOWN_FEATURE_FLAGS.length : index
  }
  entries.sort((a, b) => {
    const diff = rank(a.key) - rank(b.key)
    if (diff !== 0) return diff
    return a.key.localeCompare(b.key)
  })
  return entries
}

export type MigrationTone = "success" | "warning" | "danger" | "neutral"

export interface MigrationSummary {
  label: string
  detail: string | null
  tone: MigrationTone
}

export function summarizeMigrationStatus(raw: unknown): MigrationSummary {
  const value =
    raw && typeof raw === "object" && "data" in (raw as Record<string, unknown>)
      ? (raw as { data?: unknown }).data
      : raw
  if (!value || typeof value !== "object") {
    return { label: "Not reported", detail: null, tone: "neutral" }
  }
  const record = value as Record<string, unknown>
  const status = typeof record.status === "string" ? record.status : ""
  switch (status) {
    case "completed":
      return {
        label: "Completed",
        detail: "Workspace migration is up to date.",
        tone: "success",
      }
    case "required":
      return {
        label: "Required",
        detail: "Legacy v1 data is waiting to be migrated.",
        tone: "warning",
      }
    case "running": {
      const progress =
        record.progress && typeof record.progress === "object"
          ? (record.progress as Record<string, unknown>)
          : null
      const label =
        progress && typeof progress.label === "string" && progress.label.trim()
          ? progress.label.trim()
          : "Migration in progress"
      const numerator = progress?.numerator
      const denominator = progress?.denominator
      const counter =
        typeof numerator === "number" && typeof denominator === "number"
          ? ` (${numerator}/${denominator})`
          : ""
      return { label: "Running", detail: `${label}${counter}`, tone: "warning" }
    }
    case "error": {
      const error = typeof record.error === "string" && record.error.trim()
        ? record.error.trim()
        : "Migration failed."
      return { label: "Failed", detail: error, tone: "danger" }
    }
    default:
      return { label: "Not reported", detail: null, tone: "neutral" }
  }
}

function normalizeDirectory(value: string): string {
  return value
    .trim()
    .replace(/\\/g, "/")
    .replace(/\/+$/, "")
    .toLowerCase()
}

export function directoriesDiffer(
  workspaceDirectory?: string | null,
  engineDirectory?: string | null,
): boolean {
  if (!engineDirectory?.trim()) return false
  if (!workspaceDirectory?.trim()) return true
  return normalizeDirectory(workspaceDirectory) !== normalizeDirectory(engineDirectory)
}
