import { describe, expect, it } from "vitest"
import type {
  EngineConnectionInfo,
  EngineSecretSummary,
} from "../../lib/engine/extras"
import {
  analyzeMethodForm,
  attemptStatusBadge,
  attemptStatusLabel,
  buildKeyCredentialInput,
  buildSecretInput,
  connectionIdentity,
  connectionMethodLabel,
  connectionStatusInfo,
  connectionTitle,
  connectionTypeLabel,
  credentialDisplayLabel,
  credentialTypeLabel,
  credentialValueType,
  errorMessage,
  formatAttemptTimestamp,
  formatCommandPreview,
  integrationMethodKey,
  integrationMethodLabel,
  mergeSecretLists,
  normalizeAttemptStatus,
  providerActivationBadge,
  providerActivationLabel,
  secretKey,
  secretScopeLabel,
  validateSecretName,
  validateSecretValue,
  validateWebSearchQuery,
  webSearchProviderLabel,
} from "./connectionsHelpers"

describe("provider helpers", () => {
  it("maps activation values to labels and badges", () => {
    expect(providerActivationLabel("enabled")).toBe("Enabled")
    expect(providerActivationLabel("auto")).toBe("Automatic")
    expect(providerActivationLabel("disabled")).toBe("Disabled")
    expect(providerActivationLabel("")).toBe("Unknown")
    expect(providerActivationBadge("enabled")).toBe("success")
    expect(providerActivationBadge("auto")).toBe("info")
    expect(providerActivationBadge("disabled")).toBe("neutral")
    expect(providerActivationBadge("custom")).toBe("outline")
  })
})

describe("credential helpers", () => {
  it("reads only the credential value type", () => {
    expect(credentialValueType({ value: { type: "key", key: "sk-hidden" } })).toBe("key")
    expect(credentialValueType({ value: { type: "oauth" } })).toBe("oauth")
    expect(credentialValueType({ value: { type: "external" } })).toBe("external")
    expect(credentialValueType({ value: { type: "other" } })).toBe("unknown")
    expect(credentialValueType({ value: undefined })).toBe("unknown")
  })

  it("labels credential types and falls back to the credential id", () => {
    expect(credentialTypeLabel("key")).toBe("API key")
    expect(credentialTypeLabel("oauth")).toBe("OAuth")
    expect(credentialTypeLabel("external")).toBe("External")
    expect(credentialTypeLabel(undefined)).toBe("Unknown")
    expect(credentialDisplayLabel({ id: "cred_1", label: "  Work key  " })).toBe("Work key")
    expect(credentialDisplayLabel({ id: "cred_1", label: "   " })).toBe("cred_1")
  })

  it("builds key credential input with validation", () => {
    const valid = buildKeyCredentialInput({
      integrationID: " openai ",
      label: " Personal ",
      key: " sk-test ",
    })
    expect(valid.errors).toEqual({})
    expect(valid.input).toEqual({
      integrationID: "openai",
      label: "Personal",
      activate: true,
      value: { type: "key", key: "sk-test" },
    })

    const invalid = buildKeyCredentialInput({ integrationID: " ", label: "", key: "\n" })
    expect(invalid.input).toBeUndefined()
    expect(invalid.errors).toEqual({
      integrationID: "Enter the integration ID.",
      label: "Enter a label for the credential.",
      key: "Enter the API key.",
    })
  })
})

describe("secret helpers", () => {
  it("validates POSIX-style environment secret names", () => {
    expect(validateSecretName("ELEVENLABS_API_KEY")).toBeNull()
    expect(validateSecretName("_PRIVATE")).toBeNull()
    expect(validateSecretName("")).toMatch(/Enter a secret name/)
    expect(validateSecretName("lowercase")).toMatch(/uppercase letters/)
    expect(validateSecretName("1START")).toMatch(/uppercase letters/)
    expect(validateSecretName("A".repeat(129))).toMatch(/128/)
  })

  it("validates secret values", () => {
    expect(validateSecretValue("value")).toBeNull()
    expect(validateSecretValue("")).toMatch(/Enter a secret value/)
    expect(validateSecretValue("a\0b")).toMatch(/null characters/)
  })

  it("builds secret inputs and requires a project for project scope", () => {
    const global = buildSecretInput({
      name: " API_KEY ",
      value: " secret ",
      scope: "global",
      projectID: "proj_1",
    })
    expect(global.errors).toEqual({})
    expect(global.input).toEqual({ name: "API_KEY", value: " secret ", scope: "global" })

    const project = buildSecretInput({
      name: "API_KEY",
      value: "v",
      scope: "project",
      projectID: " proj_1 ",
    })
    expect(project.input).toEqual({
      name: "API_KEY",
      value: "v",
      scope: "project",
      projectID: "proj_1",
    })

    const missingProject = buildSecretInput({ name: "API_KEY", value: "v", scope: "project" })
    expect(missingProject.input).toBeUndefined()
    expect(missingProject.errors.scope).toMatch(/active project/)

    const invalid = buildSecretInput({ name: "bad", value: "", scope: "global" })
    expect(invalid.input).toBeUndefined()
    expect(invalid.errors.name).toMatch(/uppercase letters/)
    expect(invalid.errors.value).toMatch(/Enter a secret value/)
  })

  it("merges and sorts global then project secrets without duplicates", () => {
    const globalB: EngineSecretSummary = {
      id: "sec_gb",
      name: "BETA_KEY",
      scope: "global",
      timeCreated: 1,
      timeUpdated: 2,
    }
    const globalA: EngineSecretSummary = {
      id: "sec_ga",
      name: "ALPHA_KEY",
      scope: "global",
      timeCreated: 1,
      timeUpdated: 2,
    }
    const projectA: EngineSecretSummary = {
      id: "sec_pa",
      name: "ALPHA_KEY",
      scope: "project",
      projectID: "proj_1",
      timeCreated: 1,
      timeUpdated: 2,
    }
    const merged = mergeSecretLists([globalB, globalA], [projectA, globalA])
    expect(merged.map((secret) => secret.id)).toEqual(["sec_ga", "sec_gb", "sec_pa"])
    expect(secretKey(projectA)).toBe("project:proj_1:ALPHA_KEY")
    expect(secretScopeLabel("global")).toBe("Global")
    expect(secretScopeLabel("project")).toBe("Project")
  })
})

describe("web search helpers", () => {
  it("validates queries and labels providers", () => {
    expect(validateWebSearchQuery(" ")).toMatch(/Enter a search query/)
    expect(validateWebSearchQuery("opencode")).toBeNull()
    expect(webSearchProviderLabel({ id: "exa", name: "Exa" })).toBe("Exa (exa)")
    expect(webSearchProviderLabel({ id: "exa", name: "exa" })).toBe("exa")
    expect(webSearchProviderLabel({ id: "exa", name: "" })).toBe("exa")
  })
})

describe("integration helpers", () => {
  it("normalizes attempt statuses", () => {
    const pending = normalizeAttemptStatus({
      status: "pending",
      time: { created: 1000, expires: 2000 },
    })
    expect(pending).toEqual({
      status: "pending",
      terminal: false,
      time: { created: 1000, expires: 2000 },
    })

    const failed = normalizeAttemptStatus({ status: "failed", message: "Denied" })
    expect(failed.status).toBe("failed")
    expect(failed.terminal).toBe(true)
    expect(failed.message).toBe("Denied")

    expect(normalizeAttemptStatus({ status: "complete" }).terminal).toBe(true)
    expect(normalizeAttemptStatus({ status: "expired" }).status).toBe("expired")
    expect(normalizeAttemptStatus(undefined)).toEqual({ status: "unknown", terminal: true })
    expect(attemptStatusLabel("pending")).toBe("Pending")
    expect(attemptStatusLabel("weird")).toBe("Unknown")
    expect(attemptStatusBadge("complete")).toBe("success")
    expect(attemptStatusBadge("failed")).toBe("danger")
  })

  it("formats attempt timestamps including infinite expiry", () => {
    expect(formatAttemptTimestamp(undefined)).toBe("—")
    expect(formatAttemptTimestamp("Infinity")).toBe("No expiry")
    expect(formatAttemptTimestamp("NaN")).toBe("—")
    expect(formatAttemptTimestamp(Number.NaN)).toBe("—")
    expect(formatAttemptTimestamp(1_700_000_000_000)).not.toBe("—")
  })

  it("summarizes method form fields conservatively", () => {
    expect(analyzeMethodForm(undefined)).toEqual({ hasFields: false, fields: [] })
    expect(analyzeMethodForm([])).toEqual({ hasFields: false, fields: [] })
    const summary = analyzeMethodForm([
      {
        key: "region",
        title: "Region",
        type: "string",
        required: true,
        options: [{ value: "us", label: "United States" }],
      },
      { type: "boolean" },
    ])
    expect(summary.hasFields).toBe(true)
    expect(summary.fields).toHaveLength(1)
    expect(summary.fields[0]).toEqual({
      key: "region",
      title: "Region",
      type: "string",
      required: true,
      hidden: false,
      options: ["United States"],
    })
  })

  it("labels and keys integration methods", () => {
    expect(integrationMethodLabel({ type: "key" })).toBe("API key")
    expect(integrationMethodLabel({ type: "oauth", label: "Sign in with GitHub" })).toBe(
      "Sign in with GitHub",
    )
    expect(integrationMethodKey("github", { type: "oauth", id: "oauth" }, 0)).toBe(
      "github:oauth:oauth",
    )
    expect(integrationMethodKey("openai", { type: "key" }, 2)).toBe("openai:key:2")
    expect(formatCommandPreview(["gh", "auth", "login"])).toBe("gh auth login")
    expect(formatCommandPreview("not-an-array")).toBe("")
  })

  it("summarizes integration connections and statuses", () => {
    const needsAuth: EngineConnectionInfo = {
      type: "credential",
      id: "cred_1",
      label: "Work account",
      method: "oauth",
      status: "needs_auth",
    }
    expect(connectionTitle(needsAuth)).toBe("Work account")
    expect(connectionTypeLabel(needsAuth)).toBe("Credential")
    expect(connectionMethodLabel(needsAuth)).toBe("OAuth")
    expect(connectionStatusInfo(needsAuth).label).toBe("Needs authentication")
    expect(connectionStatusInfo(needsAuth).variant).toBe("warning")

    const objectStatus = {
      type: "credential",
      id: "cred_2",
      label: "Personal",
      method: "key",
      status: { status: "needs_auth", message: "Re-enter key", url: "https://example.com" },
    } as unknown as EngineConnectionInfo
    expect(connectionStatusInfo(objectStatus)).toEqual({
      label: "Needs authentication",
      variant: "warning",
      message: "Re-enter key",
      url: "https://example.com",
    })

    const env: EngineConnectionInfo = { type: "env", name: "OPENAI_API_KEY" }
    expect(connectionTitle(env)).toBe("OPENAI_API_KEY")
    expect(connectionTypeLabel(env)).toBe("Environment")
    expect(connectionMethodLabel(env)).toBe("Environment variable")
    expect(connectionStatusInfo(env)).toEqual({ label: "Available", variant: "success" })

    const identityConnection = {
      type: "credential",
      id: "cred_3",
      label: "SSO",
      method: "oauth",
      experimental: { identity: "user@example.com" },
    } as unknown as EngineConnectionInfo
    expect(connectionIdentity(identityConnection)).toBe("user@example.com")
    expect(connectionIdentity(env)).toBeUndefined()
  })
})

describe("errorMessage", () => {
  it("reads messages from errors and non-errors", () => {
    expect(errorMessage(new Error("boom"))).toBe("boom")
    expect(errorMessage("plain")).toBe("plain")
  })
})
