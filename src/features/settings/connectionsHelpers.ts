import type {
  EngineConnectionInfo,
  EngineCredentialInfo,
  EngineIntegrationMethod,
  EngineSecretSummary,
} from "../../lib/engine/extras"

export type BadgeVariant =
  | "neutral"
  | "accent"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "outline"

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function capitalizeWords(value: string): string {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")
}

/* -------------------------------------------------------------------------- */
/* Providers                                                                  */
/* -------------------------------------------------------------------------- */

export function providerActivationBadge(activation: string): BadgeVariant {
  switch (activation) {
    case "enabled":
      return "success"
    case "auto":
      return "info"
    case "disabled":
      return "neutral"
    default:
      return "outline"
  }
}

export function providerActivationLabel(activation: string): string {
  switch (activation) {
    case "enabled":
      return "Enabled"
    case "auto":
      return "Automatic"
    case "disabled":
      return "Disabled"
    default:
      return activation.trim() ? capitalizeWords(activation.replace(/[_-]+/g, " ")) : "Unknown"
  }
}

/* -------------------------------------------------------------------------- */
/* Credentials                                                                */
/* -------------------------------------------------------------------------- */

export type CredentialValueType = "key" | "oauth" | "external" | "unknown"

export function credentialValueType(
  credential: Pick<EngineCredentialInfo, "value">,
): CredentialValueType {
  const type = credential.value?.type
  return type === "key" || type === "oauth" || type === "external" ? type : "unknown"
}

export function credentialTypeLabel(type: string | undefined): string {
  switch (type) {
    case "key":
      return "API key"
    case "oauth":
      return "OAuth"
    case "external":
      return "External"
    default:
      return "Unknown"
  }
}

export function credentialDisplayLabel(
  credential: Pick<EngineCredentialInfo, "id" | "label">,
): string {
  const label = typeof credential.label === "string" ? credential.label.trim() : ""
  return label || credential.id
}

export interface KeyCredentialDraft {
  integrationID: string
  label: string
  key: string
}

export interface KeyCredentialInput {
  integrationID: string
  label: string
  activate: true
  value: { type: "key"; key: string }
}

export interface KeyCredentialErrors {
  integrationID?: string
  label?: string
  key?: string
}

export function buildKeyCredentialInput(draft: KeyCredentialDraft): {
  input?: KeyCredentialInput
  errors: KeyCredentialErrors
} {
  const errors: KeyCredentialErrors = {}
  const integrationID = draft.integrationID.trim()
  const label = draft.label.trim()
  const key = draft.key.trim()
  if (!integrationID) errors.integrationID = "Enter the integration ID."
  if (!label) errors.label = "Enter a label for the credential."
  if (!key) errors.key = "Enter the API key."
  if (errors.integrationID || errors.label || errors.key) return { errors }
  return {
    input: {
      integrationID,
      label,
      activate: true,
      value: { type: "key", key },
    },
    errors,
  }
}

/* -------------------------------------------------------------------------- */
/* Secrets                                                                    */
/* -------------------------------------------------------------------------- */

export type SecretScope = "global" | "project"

export interface SecretDraft {
  name: string
  value: string
  scope: SecretScope
  projectID?: string | null
}

export interface SecretInput {
  name: string
  value: string
  scope: SecretScope
  projectID?: string
}

export interface SecretDraftErrors {
  name?: string
  value?: string
  scope?: string
}

const SECRET_NAME_PATTERN = /^[A-Z_][A-Z0-9_]*$/

export function validateSecretName(value: string): string | null {
  const name = value.trim()
  if (!name) return "Enter a secret name."
  if (name.length > 128) return "Use at most 128 characters."
  if (!SECRET_NAME_PATTERN.test(name)) {
    return "Use uppercase letters, digits, and underscores, starting with a letter or underscore."
  }
  return null
}

export function validateSecretValue(value: string): string | null {
  if (value.length === 0) return "Enter a secret value."
  if (value.includes("\0")) return "Secret values cannot contain null characters."
  if (value.length > 65536) return "Secret values must be 65,536 characters or fewer."
  return null
}

export function buildSecretInput(draft: SecretDraft): {
  input?: SecretInput
  errors: SecretDraftErrors
} {
  const errors: SecretDraftErrors = {}
  const nameError = validateSecretName(draft.name)
  if (nameError) errors.name = nameError
  const valueError = validateSecretValue(draft.value)
  if (valueError) errors.value = valueError
  const projectID = draft.projectID?.trim() ?? ""
  if (draft.scope === "project" && !projectID) {
    errors.scope = "Project scope requires an active project."
  }
  if (errors.name || errors.value || errors.scope) return { errors }
  const input: SecretInput = {
    name: draft.name.trim(),
    value: draft.value,
    scope: draft.scope,
  }
  if (draft.scope === "project") input.projectID = projectID
  return { input, errors }
}

export function secretScopeLabel(scope: string): string {
  return scope === "project" ? "Project" : "Global"
}

export function secretKey(
  secret: Pick<EngineSecretSummary, "name" | "scope" | "projectID">,
): string {
  return `${secret.scope}:${secret.projectID ?? ""}:${secret.name}`
}

export function mergeSecretLists(...lists: EngineSecretSummary[][]): EngineSecretSummary[] {
  const merged = new Map<string, EngineSecretSummary>()
  for (const list of lists) {
    for (const secret of list) {
      const key = secret.id || secretKey(secret)
      if (!merged.has(key)) merged.set(key, secret)
    }
  }
  return [...merged.values()].sort((left, right) => {
    if (left.scope !== right.scope) return left.scope === "global" ? -1 : 1
    return left.name.localeCompare(right.name)
  })
}

/* -------------------------------------------------------------------------- */
/* Web search                                                                 */
/* -------------------------------------------------------------------------- */

export function validateWebSearchQuery(value: string): string | null {
  return value.trim() ? null : "Enter a search query."
}

export function webSearchProviderLabel(provider: { id: string; name?: string }): string {
  const name = typeof provider.name === "string" ? provider.name.trim() : ""
  if (!name) return provider.id
  return name === provider.id ? name : `${name} (${provider.id})`
}

/* -------------------------------------------------------------------------- */
/* Integrations / attempts                                                    */
/* -------------------------------------------------------------------------- */

export type AttemptState = "pending" | "complete" | "failed" | "expired" | "unknown"

export interface AttemptTime {
  created?: unknown
  expires?: unknown
}

export interface NormalizedAttemptStatus {
  status: AttemptState
  terminal: boolean
  message?: string
  time?: AttemptTime
}

export function normalizeAttemptStatus(raw: unknown): NormalizedAttemptStatus {
  if (!raw || typeof raw !== "object") {
    return { status: "unknown", terminal: true }
  }
  const record = raw as Record<string, unknown>
  const rawStatus = typeof record.status === "string" ? record.status.toLowerCase() : ""
  const status: AttemptState =
    rawStatus === "pending" ||
    rawStatus === "complete" ||
    rawStatus === "failed" ||
    rawStatus === "expired"
      ? rawStatus
      : "unknown"
  const message =
    typeof record.message === "string" && record.message.trim() ? record.message : undefined
  const rawTime = record.time
  const time =
    rawTime && typeof rawTime === "object"
      ? {
          created: (rawTime as Record<string, unknown>).created,
          expires: (rawTime as Record<string, unknown>).expires,
        }
      : undefined
  return {
    status,
    terminal:
      status === "complete" ||
      status === "failed" ||
      status === "expired" ||
      status === "unknown",
    ...(message ? { message } : {}),
    ...(time ? { time } : {}),
  }
}

export function attemptStatusLabel(status: AttemptState | string): string {
  switch (status) {
    case "pending":
      return "Pending"
    case "complete":
      return "Complete"
    case "failed":
      return "Failed"
    case "expired":
      return "Expired"
    default:
      return "Unknown"
  }
}

export function attemptStatusBadge(status: AttemptState | string): BadgeVariant {
  switch (status) {
    case "pending":
      return "warning"
    case "complete":
      return "success"
    case "failed":
      return "danger"
    case "expired":
      return "warning"
    default:
      return "neutral"
  }
}

export function formatAttemptTimestamp(value: unknown): string {
  if (value === "Infinity" || value === Number.POSITIVE_INFINITY) return "No expiry"
  if (
    value === "-Infinity" ||
    value === Number.NEGATIVE_INFINITY ||
    value === "NaN" ||
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return "—"
  }
  const numeric = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(numeric)) return "—"
  const date = new Date(numeric)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleString()
}

export interface MethodFormFieldSummary {
  key: string
  title: string
  type: string
  required: boolean
  hidden: boolean
  description?: string
  options: string[]
}

export interface MethodFormSummary {
  hasFields: boolean
  fields: MethodFormFieldSummary[]
}

export function analyzeMethodForm(form: unknown): MethodFormSummary {
  if (!Array.isArray(form)) return { hasFields: false, fields: [] }
  const fields: MethodFormFieldSummary[] = []
  for (const raw of form) {
    if (!raw || typeof raw !== "object") continue
    const record = raw as Record<string, unknown>
    const key = typeof record.key === "string" ? record.key.trim() : ""
    if (!key) continue
    const title =
      typeof record.title === "string" && record.title.trim() ? record.title.trim() : key
    const type = typeof record.type === "string" && record.type.trim() ? record.type : "string"
    const options = Array.isArray(record.options)
      ? record.options
          .map((option) => {
            if (typeof option === "string") return option.trim()
            if (!option || typeof option !== "object") return ""
            const value = option as Record<string, unknown>
            if (typeof value.label === "string" && value.label.trim()) return value.label.trim()
            if (typeof value.value === "string" && value.value.trim()) return value.value.trim()
            return ""
          })
          .filter(Boolean)
      : []
    fields.push({
      key,
      title,
      type,
      required: Boolean(record.required),
      hidden: Boolean(record.hidden),
      ...(typeof record.description === "string" && record.description.trim()
        ? { description: record.description.trim() }
        : {}),
      options,
    })
  }
  return { hasFields: form.length > 0, fields }
}

export function integrationMethodTypeLabel(type: string): string {
  switch (type) {
    case "key":
      return "API key"
    case "oauth":
      return "OAuth"
    case "command":
      return "Command"
    case "external":
      return "External"
    case "env":
      return "Environment"
    default:
      return type.trim() ? capitalizeWords(type.replace(/[_-]+/g, " ")) : "Method"
  }
}

export function integrationMethodLabel(
  method: Pick<EngineIntegrationMethod, "type" | "label">,
): string {
  const label = typeof method.label === "string" ? method.label.trim() : ""
  return label || integrationMethodTypeLabel(method.type)
}

export function integrationMethodKey(
  integrationID: string,
  method: EngineIntegrationMethod,
  index: number,
): string {
  const methodID = typeof method.id === "string" && method.id ? method.id : ""
  const fallback = method.label || String(index)
  return `${integrationID}:${method.type}:${methodID || fallback}`
}

export function formatCommandPreview(command: unknown): string {
  if (!Array.isArray(command)) return ""
  return command
    .map((part) => String(part))
    .join(" ")
    .trim()
}

export interface ConnectionStatusSummary {
  label: string
  variant: BadgeVariant
  message?: string
  url?: string
}

export function connectionTypeLabel(connection: Pick<EngineConnectionInfo, "type">): string {
  switch (connection.type) {
    case "credential":
      return "Credential"
    case "env":
      return "Environment"
    default:
      return connection.type ? capitalizeWords(connection.type.replace(/[_-]+/g, " ")) : "Connection"
  }
}

export function connectionTitle(connection: EngineConnectionInfo): string {
  if (connection.type === "env") {
    return typeof connection.name === "string" && connection.name.trim()
      ? connection.name.trim()
      : "Environment variable"
  }
  const label = typeof connection.label === "string" ? connection.label.trim() : ""
  return label || connection.id || "Credential"
}

export function connectionMethodLabel(connection: EngineConnectionInfo): string {
  if (connection.type === "env") return "Environment variable"
  return credentialTypeLabel(connection.method)
}

function connectionStatusFromObject(
  status: string,
  message?: string,
  url?: string,
): ConnectionStatusSummary {
  const label =
    status === "needs_auth"
      ? "Needs authentication"
      : capitalizeWords(status.replace(/[_-]+/g, " "))
  const variant: BadgeVariant =
    status === "needs_auth"
      ? "warning"
      : status === "connected" || status === "active"
        ? "success"
        : "neutral"
  return {
    label,
    variant,
    ...(message ? { message } : {}),
    ...(url ? { url } : {}),
  }
}

export function connectionStatusInfo(connection: EngineConnectionInfo): ConnectionStatusSummary {
  const raw = (connection as { status?: unknown }).status
  if (raw && typeof raw === "object") {
    const record = raw as Record<string, unknown>
    const status = typeof record.status === "string" ? record.status.trim() : ""
    if (status) {
      const message =
        typeof record.message === "string" && record.message.trim()
          ? record.message.trim()
          : undefined
      const url =
        typeof record.url === "string" && record.url.trim() ? record.url.trim() : undefined
      return connectionStatusFromObject(status, message, url)
    }
  }
  if (typeof raw === "string" && raw.trim()) {
    return connectionStatusFromObject(raw.trim())
  }
  return {
    label: connection.type === "env" ? "Available" : "Connected",
    variant: "success",
  }
}

export function connectionIdentity(connection: EngineConnectionInfo): string | undefined {
  const experimental = (connection as { experimental?: { identity?: unknown } }).experimental
  return typeof experimental?.identity === "string" && experimental.identity.trim()
    ? experimental.identity.trim()
    : undefined
}
