import { describe, expect, it } from "vitest"
import {
  BUILT_IN_PROVIDER_LABEL,
  integrationDisplayName,
  isBundledEngineSkill,
  isEngineProviderId,
  mentionsEngineBrand,
  modelRefDisplayLabel,
  pluginDisplayId,
  providerDisplayId,
  providerDisplayName,
  providerDisplayPackage,
  scrubEngineBrand,
} from "./displayHelpers"

describe("engine brand detection and scrubbing", () => {
  it("detects the base engine name as a word", () => {
    expect(mentionsEngineBrand("OpenCode")).toBe(true)
    expect(mentionsEngineBrand("opencode")).toBe(true)
    expect(mentionsEngineBrand("@opencode/client")).toBe(true)
    expect(mentionsEngineBrand("OpenCode Zen")).toBe(true)
    expect(mentionsEngineBrand("anthropic")).toBe(false)
    expect(mentionsEngineBrand("")).toBe(false)
    expect(mentionsEngineBrand(null)).toBe(false)
  })

  it("replaces visible references with Vulcan", () => {
    expect(scrubEngineBrand("OpenCode engine")).toBe("Vulcan engine")
    expect(scrubEngineBrand("opencode/gpt-5")).toBe("Vulcan/gpt-5")
    expect(scrubEngineBrand("Claude Sonnet")).toBe("Claude Sonnet")
    expect(scrubEngineBrand(undefined)).toBe("")
  })
})

describe("provider display helpers", () => {
  it("maps the built-in provider to a neutral label", () => {
    expect(isEngineProviderId("opencode")).toBe(true)
    expect(isEngineProviderId(" OpenCode ")).toBe(true)
    expect(isEngineProviderId("anthropic")).toBe(false)
    expect(providerDisplayName({ id: "opencode", name: "OpenCode" })).toBe(
      BUILT_IN_PROVIDER_LABEL,
    )
    expect(providerDisplayName({ providerID: "opencode" })).toBe(BUILT_IN_PROVIDER_LABEL)
    expect(providerDisplayName({ id: "anthropic", name: "Anthropic" })).toBe("Anthropic")
    expect(providerDisplayName({ id: "openai" })).toBe("openai")
    expect(providerDisplayName({})).toBe("Provider")
  })

  it("maps displayed provider IDs and hides engine packages", () => {
    expect(providerDisplayId("opencode")).toBe("Built-in")
    expect(providerDisplayId("anthropic")).toBe("anthropic")
    expect(providerDisplayId("")).toBe("")
    expect(providerDisplayPackage("@opencode/provider")).toBeNull()
    expect(providerDisplayPackage("@ai-sdk/openai")).toBe("@ai-sdk/openai")
    expect(providerDisplayPackage("  ")).toBeNull()
  })

  it("maps provider references while keeping the model portion", () => {
    expect(modelRefDisplayLabel("opencode/gpt-5")).toBe("Built-in/gpt-5")
    expect(modelRefDisplayLabel("opencode/gpt-5#high")).toBe("Built-in/gpt-5#high")
    expect(modelRefDisplayLabel("anthropic/claude")).toBe("anthropic/claude")
    expect(modelRefDisplayLabel("opencode")).toBe("Built-in")
    expect(modelRefDisplayLabel("")).toBe("")
    expect(modelRefDisplayLabel(null)).toBe("")
  })
})

describe("integration and skill display helpers", () => {
  it("maps integration names that leak the base engine", () => {
    expect(integrationDisplayName({ id: "opencode", name: "OpenCode" })).toBe("Built-in")
    expect(integrationDisplayName({ id: "github", name: "GitHub" })).toBe("GitHub")
    expect(integrationDisplayName({ id: "github" })).toBe("github")
    expect(integrationDisplayName({})).toBe("Integration")
  })

  it("identifies only the engine's bundled skill entry", () => {
    expect(isBundledEngineSkill({ id: "opencode", name: "OpenCode" })).toBe(true)
    expect(isBundledEngineSkill({ id: "custom", name: "opencode" })).toBe(true)
    expect(isBundledEngineSkill({ id: "opencode-helper", name: "Helper" })).toBe(false)
    expect(isBundledEngineSkill({ id: "skills", name: "Skills" })).toBe(false)
    expect(isBundledEngineSkill({})).toBe(false)
  })

  it("formats plugin ids without the base-engine namespace", () => {
    expect(pluginDisplayId("opencode.tool.input.repair")).toBe("tool.input.repair")
    expect(pluginDisplayId("opencode")).toBe("Built-in")
    expect(pluginDisplayId("my-plugin")).toBe("my-plugin")
    expect(pluginDisplayId("@opencode/plugin")).toBe("plugin")
  })
})
