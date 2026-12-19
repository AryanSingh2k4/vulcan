import { describe, expect, it } from "vitest"
import type { EngineSavedPermission, EngineUsageBudget } from "../../lib/engine/extras"
import {
  agentInstructionSections,
  agentModelString,
  budgetModelLabels,
  buildProjectUpdatePayload,
  buildSavedPermissionPatch,
  clampPercent,
  directoriesDiffer,
  featureFlagEntries,
  filterSavedPermissions,
  formatPermissionSource,
  formatUsagePercent,
  formatUsd,
  permissionEffectBadgeVariant,
  resolvePermissionTaskTitle,
  summarizeMigrationStatus,
  usageBudgetScope,
  usageMeterEntries,
  validateHexColor,
} from "./settingsEngineHelpers"

const RULES: EngineSavedPermission[] = [
  {
    id: "rule-1",
    projectID: "proj-1",
    action: "tool.use",
    resource: "bash:git status",
    time: { created: 1, updated: 2 },
  },
  {
    id: "rule-2",
    projectID: "proj-1",
    action: "mcp.use",
    resource: "playwright",
    time: { created: 3, updated: 4 },
  },
]

describe("permission helpers", () => {
  it("resolves task titles from session ids and falls back to null", () => {
    const tasks = [{ id: "ses_1", sessionId: "ses_1", title: "Fix auth" }]
    expect(resolvePermissionTaskTitle(tasks, "ses_1")).toBe("Fix auth")
    expect(resolvePermissionTaskTitle([{ id: "t1", sessionId: "ses_2", title: "Other" }], "ses_2")).toBe(
      "Other",
    )
    expect(resolvePermissionTaskTitle(tasks, "missing")).toBeNull()
    expect(resolvePermissionTaskTitle([{ id: "x", title: "   " }], "x")).toBeNull()
  })

  it("formats permission sources and ignores empty sources", () => {
    expect(formatPermissionSource(undefined)).toBeNull()
    expect(formatPermissionSource({})).toBeNull()
    expect(
      formatPermissionSource({ type: "tool", id: "call-1", messageID: "msg-1" }),
    ).toBe("tool · call call-1 · message msg-1")
    expect(formatPermissionSource({ type: "tool" })).toBe("tool")
  })

  it("filters saved rules by action or resource case-insensitively", () => {
    expect(filterSavedPermissions(RULES, "")).toHaveLength(2)
    expect(filterSavedPermissions(RULES, "  ").map((rule) => rule.id)).toEqual(["rule-1", "rule-2"])
    expect(filterSavedPermissions(RULES, "GIT").map((rule) => rule.id)).toEqual(["rule-1"])
    expect(filterSavedPermissions(RULES, "mcp").map((rule) => rule.id)).toEqual(["rule-2"])
    expect(filterSavedPermissions(RULES, "nothing")).toEqual([])
  })

  it("builds saved permission patches with trimmed changed fields only", () => {
    expect(
      buildSavedPermissionPatch(
        { action: "tool.use", resource: "bash" },
        { action: " tool.use ", resource: " bash " },
      ),
    ).toEqual({ patch: null, error: "No changes to save." })
    expect(
      buildSavedPermissionPatch(
        { action: "tool.use", resource: "bash" },
        { action: " tool.edit ", resource: "bash" },
      ),
    ).toEqual({ patch: { action: "tool.edit" }, error: null })
    expect(
      buildSavedPermissionPatch(
        { action: "tool.use", resource: "bash" },
        { action: "tool.use", resource: " git " },
      ),
    ).toEqual({ patch: { resource: "git" }, error: null })
    expect(
      buildSavedPermissionPatch(
        { action: "tool.use", resource: "bash" },
        { action: "  ", resource: "bash" },
      ),
    ).toEqual({ patch: null, error: "Action cannot be empty." })
    expect(
      buildSavedPermissionPatch(
        { action: "tool.use", resource: "bash" },
        { action: "tool.use", resource: "" },
      ),
    ).toEqual({ patch: null, error: "Resource cannot be empty." })
  })

  it("maps permission effects to badge variants", () => {
    expect(permissionEffectBadgeVariant("allow")).toBe("success")
    expect(permissionEffectBadgeVariant("ask")).toBe("warning")
    expect(permissionEffectBadgeVariant("deny")).toBe("danger")
    expect(permissionEffectBadgeVariant("other")).toBe("neutral")
  })
})

describe("subagent helpers", () => {
  it("formats model references in engine provider/model format", () => {
    expect(agentModelString({ providerID: "anthropic", id: "claude" })).toBe("anthropic/claude")
    expect(
      agentModelString({ providerID: "openai", id: "gpt", variant: "high" }),
    ).toBe("openai/gpt#high")
    expect(agentModelString({ providerID: "", id: "gpt" })).toBeNull()
    expect(agentModelString(null)).toBeNull()
  })

  it("extracts non-empty system and instruction sections", () => {
    expect(agentInstructionSections({})).toEqual([])
    expect(
      agentInstructionSections({ system: "  You are helpful  ", instructions: " Read files " }),
    ).toEqual([
      { label: "System prompt", content: "You are helpful" },
      { label: "Instructions", content: "Read files" },
    ])
    expect(
      agentInstructionSections({
        instructions: { selected: "Selected text", unselected: " " },
      }),
    ).toEqual([{ label: "Instructions (selected)", content: "Selected text" }])
  })
})

describe("usage limit helpers", () => {
  it("clamps and formats percentages", () => {
    expect(clampPercent(150)).toBe(100)
    expect(clampPercent(-5)).toBe(0)
    expect(clampPercent(Number.NaN)).toBe(0)
    expect(formatUsagePercent(42.25)).toBe("42.3%")
    expect(formatUsagePercent(50)).toBe("50%")
    expect(formatUsagePercent(250)).toBe("100%")
    expect(formatUsagePercent(Number.POSITIVE_INFINITY)).toBe("—")
  })

  it("formats USD amounts and invalid numbers", () => {
    expect(formatUsd(12.5)).toBe("$12.50")
    expect(formatUsd(0)).toBe("$0.00")
    expect(formatUsd(Number.NaN)).toBe("—")
  })

  it("returns present Go meters in fixed order", () => {
    const meter = { percent: 10, limited: false, resetsAt: 1000 }
    expect(usageMeterEntries(undefined)).toEqual([])
    expect(usageMeterEntries({ rolling: meter, weekly: meter, monthly: meter }).map((e) => e.key)).toEqual(
      ["rolling", "weekly", "monthly"],
    )
    expect(usageMeterEntries({ weekly: meter }).map((e) => e.label)).toEqual(["Weekly"])
    expect(usageMeterEntries({ monthly: meter }).map((e) => e.label)).toEqual(["Monthly"])
  })

  it("formats budget scope and model labels", () => {
    expect(usageBudgetScope({ scope: "combined", per: "model" })).toBe("Combined · per model")
    expect(usageBudgetScope({ scope: "each", per: "set" })).toBe("Each member · per model set")

    const schemaBudget = {
      id: "b1",
      limit: 10,
      spent: 2,
      scope: "each",
      per: "model",
      coverage: "models",
      models: [
        { providerID: "anthropic", modelID: "claude", name: "Claude" },
        { providerID: "openai", modelID: "gpt" },
      ],
      vendors: ["anthropic"],
      picked: true,
      shared: false,
      resetsAt: 1000,
    } as unknown as EngineUsageBudget
    expect(budgetModelLabels(schemaBudget)).toEqual([
      "Claude (anthropic/claude)",
      "openai/gpt",
    ])

    const extrasBudget = {
      ...schemaBudget,
      models: [{ provider: "google", model: "gemini" }, { model: "solo" }],
    } as unknown as EngineUsageBudget
    expect(budgetModelLabels(extrasBudget)).toEqual(["google/gemini", "solo"])

    const builtInBudget = {
      ...schemaBudget,
      models: [{ providerID: "opencode", modelID: "gpt-5", name: "GPT-5" }],
    } as unknown as EngineUsageBudget
    expect(budgetModelLabels(builtInBudget)).toEqual(["GPT-5 (Built-in/gpt-5)"])
    expect(budgetModelLabels({ ...schemaBudget, models: undefined } as unknown as EngineUsageBudget)).toEqual([])
  })
})

describe("project edit helpers", () => {
  const baseline = { name: "Vulcan", color: "#4f46e5", startCommand: "npm run dev" }

  it("validates hex colors", () => {
    expect(validateHexColor("#fff")).toBeNull()
    expect(validateHexColor("#4f46e5")).toBeNull()
    expect(validateHexColor("#4f46e5cc")).toBeNull()
    expect(validateHexColor("4f46e5")).not.toBeNull()
    expect(validateHexColor("#zzzzzz")).not.toBeNull()
  })

  it("only sends changed or entered trimmed fields", () => {
    expect(buildProjectUpdatePayload("p1", baseline, baseline)).toEqual({
      payload: null,
      error: "No project changes to save.",
    })
    expect(
      buildProjectUpdatePayload("p1", baseline, {
        name: "  Vulcan App  ",
        color: " #111 ",
        startCommand: " pnpm dev ",
      }),
    ).toEqual({
      payload: {
        projectID: "p1",
        name: "Vulcan App",
        icon: { color: "#111" },
        commands: { start: "pnpm dev" },
      },
      error: null,
    })
    expect(
      buildProjectUpdatePayload("p1", { name: "", color: "", startCommand: "" }, {
        name: " New ",
        color: "",
        startCommand: "",
      }),
    ).toEqual({
      payload: { projectID: "p1", name: "New" },
      error: null,
    })
  })

  it("rejects blank names and invalid colors", () => {
    expect(
      buildProjectUpdatePayload("p1", baseline, { ...baseline, name: "   " }),
    ).toEqual({ payload: null, error: "Project name cannot be empty." })
    expect(
      buildProjectUpdatePayload("p1", baseline, { ...baseline, color: "red" }),
    ).toEqual({ payload: null, error: "Enter a hex color such as #4f46e5." })
  })
})

describe("engine server helpers", () => {
  it("orders known feature flags first and filters non-booleans", () => {
    expect(featureFlagEntries(null)).toEqual([])
    expect(
      featureFlagEntries({
        zeta: true,
        mcp_apps: false,
        env_secrets: true,
        full_codemode: true,
        alpha: false,
        ignored: undefined,
      }),
    ).toEqual([
      { key: "full_codemode", enabled: true },
      { key: "mcp_apps", enabled: false },
      { key: "env_secrets", enabled: true },
      { key: "alpha", enabled: false },
      { key: "zeta", enabled: true },
    ])
  })

  it("summarizes migration statuses", () => {
    expect(summarizeMigrationStatus({ status: "completed" })).toEqual({
      label: "Completed",
      detail: "Workspace migration is up to date.",
      tone: "success",
    })
    expect(summarizeMigrationStatus({ status: "required" })).toEqual({
      label: "Required",
      detail: "Legacy v1 data is waiting to be migrated.",
      tone: "warning",
    })
    expect(
      summarizeMigrationStatus({
        status: "running",
        progress: { label: "Migrating sessions", numerator: 2, denominator: 5 },
      }),
    ).toEqual({
      label: "Running",
      detail: "Migrating sessions (2/5)",
      tone: "warning",
    })
    expect(summarizeMigrationStatus({ status: "error", error: "disk full" })).toEqual({
      label: "Failed",
      detail: "disk full",
      tone: "danger",
    })
    expect(summarizeMigrationStatus({ data: { status: "completed" } }).label).toBe("Completed")
    expect(summarizeMigrationStatus(null)).toEqual({
      label: "Not reported",
      detail: null,
      tone: "neutral",
    })
  })

  it("compares workspace and engine directories", () => {
    expect(directoriesDiffer("C:\\Work\\Vulcan", "c:/work/vulcan/")).toBe(false)
    expect(directoriesDiffer("C:\\Work\\Vulcan", "C:\\Work\\Other")).toBe(true)
    expect(directoriesDiffer("", "C:\\Work\\Vulcan")).toBe(true)
    expect(directoriesDiffer("C:\\Work\\Vulcan", "")).toBe(false)
  })
})
