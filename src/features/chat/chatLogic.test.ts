import { describe, expect, it } from "vitest"
import type { EngineCommand, Message, PlanStep } from "../../lib/data/types"
import {
  activePlanStep,
  filterSlashCommands,
  isErrorMessage,
  isErrorSystemMessage,
  reasoningPreview,
  shouldShowFailedBanner,
  shouldShowInlinePlan,
  slashCommandQuery,
} from "./chatLogic"

const commands: EngineCommand[] = [
  { name: "review", description: "Review the current changes" },
  { name: "init", description: "Create AGENTS.md" },
  { name: "compact", description: "Compact the session context" },
]

function message(patch: Partial<Message>): Message {
  return {
    id: "m1",
    role: "system",
    content: "",
    createdAt: "2026-01-01T00:00:00.000Z",
    ...patch,
  }
}

function step(id: string, status: PlanStep["status"]): PlanStep {
  return { id, title: `Step ${id}`, status }
}

describe("slashCommandQuery", () => {
  it("returns the prefix for a bare slash token", () => {
    expect(slashCommandQuery("/")).toBe("")
    expect(slashCommandQuery("/re")).toBe("re")
    expect(slashCommandQuery("/review")).toBe("review")
  })

  it("returns null once the input is not a slash token", () => {
    expect(slashCommandQuery("")).toBeNull()
    expect(slashCommandQuery("hello")).toBeNull()
    expect(slashCommandQuery(" /review")).toBeNull()
    expect(slashCommandQuery("/review file.ts")).toBeNull()
    expect(slashCommandQuery("/review\nnext line")).toBeNull()
    expect(slashCommandQuery("/review\t")).toBeNull()
  })
})

describe("filterSlashCommands", () => {
  it("lists every command for an empty prefix", () => {
    expect(filterSlashCommands(commands, "")).toEqual(commands)
  })

  it("filters by case-insensitive name prefix", () => {
    expect(filterSlashCommands(commands, "re").map((command) => command.name)).toEqual([
      "review",
    ])
    expect(filterSlashCommands(commands, "CO").map((command) => command.name)).toEqual([
      "compact",
    ])
    expect(filterSlashCommands(commands, "zzz")).toEqual([])
  })
})

describe("error detection", () => {
  it("detects error flags and Engine error text", () => {
    expect(isErrorMessage(message({ error: true }))).toBe(true)
    expect(isErrorMessage(message({ content: "Engine error: boom" }))).toBe(true)
    expect(isErrorMessage(message({ content: "Engine started" }))).toBe(false)
  })

  it("only treats system rows as error system rows", () => {
    expect(isErrorSystemMessage(message({ content: "Engine error: boom" }))).toBe(true)
    expect(
      isErrorSystemMessage(message({ role: "assistant", content: "Engine error: boom" })),
    ).toBe(false)
  })
})

describe("shouldShowFailedBanner", () => {
  it("shows for failed tasks unless the last row is an error system row", () => {
    expect(shouldShowFailedBanner("failed", undefined)).toBe(true)
    expect(shouldShowFailedBanner("failed", message({ content: "Working" }))).toBe(true)
    expect(
      shouldShowFailedBanner("failed", message({ content: "Engine error: boom" })),
    ).toBe(false)
    expect(shouldShowFailedBanner("running", undefined)).toBe(false)
  })
})

describe("inline plan helpers", () => {
  it("hides the inline plan when empty or fully done", () => {
    expect(shouldShowInlinePlan([])).toBe(false)
    expect(shouldShowInlinePlan([step("1", "done"), step("2", "done")])).toBe(false)
    expect(shouldShowInlinePlan([step("1", "done"), step("2", "pending")])).toBe(true)
  })

  it("prefers the running step, then the first unfinished step", () => {
    expect(
      activePlanStep([step("1", "done"), step("2", "running"), step("3", "pending")])?.id,
    ).toBe("2")
    expect(activePlanStep([step("1", "done"), step("2", "pending")])?.id).toBe("2")
    expect(activePlanStep([])).toBeUndefined()
  })
})

describe("reasoningPreview", () => {
  it("returns the last non-empty line", () => {
    expect(reasoningPreview("first line\n\n  second line  \n")).toBe("second line")
    expect(reasoningPreview("  \n ")).toBe("")
  })
})
