import { describe, expect, it } from "vitest"
import {
  baseBranchOptions,
  defaultBaseBranch,
  filterBranches,
  validateBranchName,
} from "./branchHelpers"

describe("filterBranches", () => {
  const branches = ["main", "feature/branch-switcher", "Fix-Login", "release/1.0"]

  it("returns every branch when the query is empty or whitespace", () => {
    expect(filterBranches(branches, "")).toEqual(branches)
    expect(filterBranches(branches, "   ")).toEqual(branches)
    expect(filterBranches(branches, "")).not.toBe(branches)
  })

  it("matches case-insensitively on a substring and trims the query", () => {
    expect(filterBranches(branches, "BRANCH")).toEqual(["feature/branch-switcher"])
    expect(filterBranches(branches, "  fix- ")).toEqual(["Fix-Login"])
    expect(filterBranches(branches, "1.0")).toEqual(["release/1.0"])
  })

  it("returns an empty list when nothing matches", () => {
    expect(filterBranches(branches, "missing")).toEqual([])
    expect(filterBranches([], "main")).toEqual([])
  })
})

describe("validateBranchName", () => {
  it("accepts ordinary branch names and trims them", () => {
    expect(validateBranchName("feature/new-ui")).toBeNull()
    expect(validateBranchName("  fix/login  ")).toBeNull()
    expect(validateBranchName("release-1.0")).toBeNull()
  })

  it("rejects empty and whitespace-only names", () => {
    expect(validateBranchName("")).toMatch(/Enter a branch name/)
    expect(validateBranchName("   ")).toMatch(/Enter a branch name/)
  })

  it("rejects names with a leading dash, spaces, or double dots", () => {
    expect(validateBranchName("-x")).toMatch(/start with/)
    expect(validateBranchName("  --force")).toMatch(/start with/)
    expect(validateBranchName("my branch")).toMatch(/spaces/)
    expect(validateBranchName("a\tb")).toMatch(/spaces/)
    expect(validateBranchName("a\nb")).toMatch(/spaces/)
    expect(validateBranchName("a..b")).toMatch(/\.\./)
    expect(validateBranchName("a\\b")).toMatch(/\\/)
  })
})

describe("base branch helpers", () => {
  const branches = ["main", "develop"]

  it("dedupes and orders the current branch and VCS base first", () => {
    expect(baseBranchOptions(branches, "develop", "main")).toEqual(["develop", "main"])
    expect(baseBranchOptions(branches, undefined, undefined)).toEqual(["main", "develop"])
    expect(baseBranchOptions([], undefined, undefined)).toEqual([])
  })

  it("defaults to the current branch, else the base branch, else HEAD", () => {
    expect(defaultBaseBranch(branches, "develop", "main")).toBe("develop")
    expect(defaultBaseBranch(branches, undefined, "main")).toBe("main")
    expect(defaultBaseBranch(branches, "missing", "main")).toBe("missing")
    expect(defaultBaseBranch(branches, undefined, undefined)).toBe("")
    expect(defaultBaseBranch([], "main", "main")).toBe("main")
  })
})
