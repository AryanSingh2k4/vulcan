/**
 * Pure display-label helpers that keep the underlying engine's base name out of
 * the Vulcan UI. Technical IDs stay untouched for API calls and state keys.
 */

export const BUILT_IN_PROVIDER_LABEL = "Built-in"

const ENGINE_BRAND_PATTERN = /\bopencode\b/gi
const ENGINE_BRAND_TEST = /(^|[^a-z])opencode([^a-z]|$)/i

/** True when a label mentions the underlying engine's base name. */
export function mentionsEngineBrand(value: string | null | undefined): boolean {
  if (typeof value !== "string") return false
  const trimmed = value.trim()
  if (!trimmed) return false
  return ENGINE_BRAND_TEST.test(trimmed)
}

/** Replaces visible references to the base engine name with Vulcan. */
export function scrubEngineBrand(value: string | null | undefined): string {
  if (typeof value !== "string") return ""
  return value.replace(ENGINE_BRAND_PATTERN, "Vulcan")
}

/** True when a provider ID refers to the engine's own built-in provider. */
export function isEngineProviderId(value: string | null | undefined): boolean {
  return mentionsEngineBrand(value)
}

export interface ProviderDisplayInput {
  id?: string | null
  providerID?: string | null
  name?: string | null
}

/** Display label for a model provider; the engine's built-in provider reads "Built-in". */
export function providerDisplayName(provider: ProviderDisplayInput): string {
  const id = typeof provider.id === "string" ? provider.id.trim() : ""
  const providerID = typeof provider.providerID === "string" ? provider.providerID.trim() : ""
  const name = typeof provider.name === "string" ? provider.name.trim() : ""
  if (isEngineProviderId(id) || isEngineProviderId(providerID) || mentionsEngineBrand(name)) {
    return BUILT_IN_PROVIDER_LABEL
  }
  if (name) return name
  if (providerID) return providerID
  if (id) return id
  return "Provider"
}

/** Display form of a provider ID (for example in default-model summaries). */
export function providerDisplayId(value: string | null | undefined): string {
  const id = typeof value === "string" ? value.trim() : ""
  if (!id) return ""
  if (isEngineProviderId(id)) return BUILT_IN_PROVIDER_LABEL
  return id
}

/** Display form of a provider package; packages naming the base engine are hidden. */
export function providerDisplayPackage(value: string | null | undefined): string | null {
  const pkg = typeof value === "string" ? value.trim() : ""
  if (!pkg) return null
  if (mentionsEngineBrand(pkg)) return null
  return pkg
}

/** Display form of a `providerID/modelID` reference (optionally with a `#variant`). */
export function modelRefDisplayLabel(value: string | null | undefined): string {
  if (typeof value !== "string") return ""
  const trimmed = value.trim()
  if (!trimmed) return ""
  const slash = trimmed.indexOf("/")
  if (slash <= 0) {
    return isEngineProviderId(trimmed) ? BUILT_IN_PROVIDER_LABEL : scrubEngineBrand(trimmed)
  }
  const provider = trimmed.slice(0, slash)
  const rest = trimmed.slice(slash + 1)
  const label = isEngineProviderId(provider) ? BUILT_IN_PROVIDER_LABEL : scrubEngineBrand(provider)
  return `${label}/${scrubEngineBrand(rest)}`
}

/** Display label for an integration reported by the engine. */
export function integrationDisplayName(integration: {
  id?: string | null
  name?: string | null
}): string {
  const id = typeof integration.id === "string" ? integration.id.trim() : ""
  const name = typeof integration.name === "string" ? integration.name.trim() : ""
  if (mentionsEngineBrand(id) || mentionsEngineBrand(name)) return BUILT_IN_PROVIDER_LABEL
  return name || id || "Integration"
}

/** True when a skill is the engine's own bundled skill entry. */
export function isBundledEngineSkill(skill: {
  id?: string | null
  name?: string | null
}): boolean {
  return [skill.id, skill.name].some(
    (value) => typeof value === "string" && value.trim().toLowerCase() === "opencode",
  )
}

/** Display form of a plugin id; strips the base-engine namespace prefix. */
export function pluginDisplayId(value: string | null | undefined): string {
  const id = typeof value === "string" ? value.trim() : ""
  if (!id) return "Plugin"
  if (id.toLowerCase() === "opencode") return BUILT_IN_PROVIDER_LABEL
  const stripped = id.replace(/^@?opencode[./]/i, "")
  return scrubEngineBrand(stripped || id)
}
