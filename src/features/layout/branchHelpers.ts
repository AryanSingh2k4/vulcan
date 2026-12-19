/**
 * Pure helpers for the workspace branch switcher.
 */

/** Case-insensitive substring filter over branch names. Returns a new array. */
export function filterBranches(branches: readonly string[], query: string): string[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return [...branches]
  return branches.filter((branch) => branch.toLowerCase().includes(needle))
}

/**
 * Validate a new branch name before handing it to git. Mirrors the desktop
 * bridge checks; returns a readable error message, or `null` when valid.
 */
export function validateBranchName(input: string): string | null {
  const name = input.trim()
  if (!name) return "Enter a branch name."
  if (name.startsWith("-")) return "Branch names cannot start with '-'."
  if (/\s/.test(name)) return "Branch names cannot contain spaces."
  if (name.includes("..")) return "Branch names cannot contain '..'."
  if (name.includes("\\")) return "Branch names cannot contain '\\'."
  return null
}

/** Build the base-select options for the create form ("Current HEAD" is separate). */
export function baseBranchOptions(
  branches: readonly string[],
  current?: string,
  baseName?: string,
): string[] {
  const options: string[] = []
  const seen = new Set<string>()
  for (const candidate of [current, baseName, ...branches]) {
    const value = candidate?.trim()
    if (!value || seen.has(value)) continue
    seen.add(value)
    options.push(value)
  }
  return options
}

/** Default base selection: the current branch, else the VCS base branch, else HEAD. */
export function defaultBaseBranch(
  branches: readonly string[],
  current?: string,
  baseName?: string,
): string {
  const options = baseBranchOptions(branches, current, baseName)
  if (current && options.includes(current)) return current
  if (baseName && options.includes(baseName)) return baseName
  return ""
}
