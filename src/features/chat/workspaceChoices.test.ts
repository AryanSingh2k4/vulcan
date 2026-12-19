import { describe, expect, it } from "vitest"
import type { Workspace } from "../../lib/data/types"
import {
  recentWorkspaceChoices,
  sameWorkspacePath,
  workspaceBaseName,
  workspaceChoices,
} from "./workspaceChoices"

function workspace(id: string, path: string, name = ""): Workspace {
  return { id, name, path, branch: "", dirty: false }
}

describe("workspaceBaseName", () => {
  it("extracts the final folder segment for either separator", () => {
    expect(workspaceBaseName("C:\\Users\\aryan\\Vulcan")).toBe("Vulcan")
    expect(workspaceBaseName("/home/aryan/vulcan/")).toBe("vulcan")
    expect(workspaceBaseName("")).toBe("")
  })
})

describe("sameWorkspacePath", () => {
  it("ignores separators, trailing slashes and case", () => {
    expect(sameWorkspacePath("C:\\Repo\\App\\", "c:/repo/app")).toBe(true)
    expect(sameWorkspacePath("/home/me/app", "/home/me/other")).toBe(false)
  })

  it("never treats two empty paths as the same folder", () => {
    expect(sameWorkspacePath("", "")).toBe(false)
    expect(sameWorkspacePath("   ", "/repo")).toBe(false)
  })
})

describe("workspaceChoices", () => {
  const workspaces = [
    workspace("ws-1", "C:\\work\\alpha", "alpha"),
    workspace("ws-2", "C:\\work\\beta", ""),
    workspace("ws-3", "c:/work/alpha/", "Alpha duplicate"),
  ]

  it("dedupes folders and marks the active one", () => {
    const choices = workspaceChoices(workspaces, "C:/work/alpha")
    expect(choices.map((choice) => choice.path)).toEqual([
      "C:\\work\\alpha",
      "C:\\work\\beta",
    ])
    expect(choices[0]).toMatchObject({ name: "alpha", current: true })
    expect(choices[1]).toMatchObject({ name: "beta", current: false })
  })

  it("adds the active folder when it is not hydrated yet", () => {
    const choices = workspaceChoices(workspaces, "/repo/gamma/")
    expect(choices[0]).toMatchObject({
      id: "current:/repo/gamma",
      name: "gamma",
      path: "/repo/gamma/",
      current: true,
    })
    expect(choices.filter((choice) => choice.current)).toHaveLength(1)
    expect(choices).toHaveLength(3)
  })

  it("reports no current choice when no folder is active", () => {
    const choices = workspaceChoices(workspaces, "")
    expect(choices.every((choice) => !choice.current)).toBe(true)
    expect(workspaceChoices([], "")).toEqual([])
  })
})

describe("recentWorkspaceChoices", () => {
  it("returns every other known folder", () => {
    const recent = recentWorkspaceChoices(
      [workspace("ws-1", "C:\\work\\alpha"), workspace("ws-2", "C:\\work\\beta")],
      "C:\\work\\alpha",
    )
    expect(recent.map((choice) => choice.id)).toEqual(["ws-2"])
  })
})
