import { describe, expect, it } from "vitest"
import {
  extractPlanFromEngineMessages,
  extractPlanFromToolParts,
  extractPlanSteps,
  isPlanTool,
} from "./plan"

describe("isPlanTool", () => {
  it("recognises todo and plan tool names", () => {
    expect(isPlanTool("todowrite")).toBe(true)
    expect(isPlanTool("todoread")).toBe(true)
    expect(isPlanTool("todo")).toBe(true)
    expect(isPlanTool("update_plan")).toBe(true)
    expect(isPlanTool("plan")).toBe(true)
  })

  it("ignores unrelated tools", () => {
    expect(isPlanTool("bash")).toBe(false)
    expect(isPlanTool("read")).toBe(false)
    expect(isPlanTool("edit")).toBe(false)
    expect(isPlanTool(undefined)).toBe(false)
  })
})

describe("extractPlanSteps", () => {
  it("maps OpenCode todo items and statuses", () => {
    const steps = extractPlanSteps({
      todos: [
        { id: "1", content: "Inspect repo", status: "completed", priority: "high" },
        { id: "2", content: "Implement fix", status: "in_progress" },
        { id: "3", content: "Run tests", status: "pending" },
        { id: "4", content: "Dropped work", status: "cancelled" },
      ],
    })
    expect(steps).toEqual([
      { id: "1", title: "Inspect repo", status: "done" },
      { id: "2", title: "Implement fix", status: "running" },
      { id: "3", title: "Run tests", status: "pending" },
    ])
  })

  it("accepts alternative array keys and titles", () => {
    expect(extractPlanSteps({ steps: [{ title: "A", status: "done" }, { text: "B" }] })).toEqual([
      { id: "plan-0", title: "A", status: "done" },
      { id: "plan-1", title: "B", status: "pending" },
    ])
    expect(extractPlanSteps({ plan: ["One", "Two"] })).toEqual([
      { id: "plan-0", title: "One", status: "pending" },
      { id: "plan-1", title: "Two", status: "pending" },
    ])
  })

  it("parses JSON strings and nested payloads", () => {
    const json = JSON.stringify({ todos: [{ content: "Nested", status: "in_progress" }] })
    expect(extractPlanSteps(json)).toEqual([
      { id: "plan-0", title: "Nested", status: "running" },
    ])
    expect(
      extractPlanSteps({ state: { input: { todos: [{ content: "Wrapped", status: "done" }] } } }),
    ).toEqual([{ id: "plan-0", title: "Wrapped", status: "done" }])
  })

  it("returns null for unusable payloads", () => {
    expect(extractPlanSteps(null)).toBeNull()
    expect(extractPlanSteps("not json")).toBeNull()
    expect(extractPlanSteps({ todos: [] })).toBeNull()
    expect(extractPlanSteps({ todos: [{ content: "   " }] })).toBeNull()
  })
})

describe("extractPlanFromToolParts / extractPlanFromEngineMessages", () => {
  it("folds the latest plan tool call from parts", () => {
    const steps = extractPlanFromToolParts([
      { name: "bash", state: { input: { command: "ls" } } },
      { name: "todowrite", state: { input: { todos: [{ content: "Old", status: "pending" }] } } },
      {
        name: "todowrite",
        state: {
          input: {
            todos: [
              { content: "First", status: "completed" },
              { content: "Second", status: "in_progress" },
            ],
          },
        },
      },
    ])
    expect(steps.map((step) => `${step.status}:${step.title}`)).toEqual([
      "done:First",
      "running:Second",
    ])
  })

  it("reads plans from reloaded assistant messages and ignores user/system rows", () => {
    const steps = extractPlanFromEngineMessages([
      { type: "user", content: [{ type: "text", text: "hi" }] },
      {
        type: "assistant",
        content: [
          { type: "text", text: "planning" },
          {
            type: "tool",
            name: "todowrite",
            state: { input: { todos: [{ content: "Wire UI", status: "in_progress" }] } },
          },
        ],
      },
    ])
    expect(steps).toEqual([{ id: "plan-0", title: "Wire UI", status: "running" }])
  })
})
