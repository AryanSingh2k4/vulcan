export type FeatureTone = "accent" | "blue" | "mint" | "violet" | "amber"

export interface FeatureDefinition {
  id: string
  icon:
    | "inbox"
    | "worktree"
    | "jobs"
    | "context"
    | "terminal"
    | "branch"
    | "shield"
    | "plug"
    | "blocks"
  title: string
  copy: string
  tone: FeatureTone
}

export const FEATURES: FeatureDefinition[] = [
  {
    id: "needs",
    icon: "inbox",
    tone: "accent",
    title: "Needs you queue",
    copy: "Risky tools wait for Allow once, Always allow or Deny. Failed runs arrive with the real error and a retry; agent questions render as typed forms.",
  },
  {
    id: "worktrees",
    icon: "worktree",
    tone: "blue",
    title: "Parallel worktrees",
    copy: "Create a managed git worktree task from the task list, run it on its own branch, and jump between tasks with branch and dirty state kept honest.",
  },
  {
    id: "jobs",
    icon: "jobs",
    tone: "violet",
    title: "Background jobs",
    copy: "Shell commands, subagents and media jobs live in one Jobs tab with live output, cancel, and one click to open the child session.",
  },
  {
    id: "context",
    icon: "context",
    tone: "mint",
    title: "Context and inbox",
    copy: "A live context meter shows what is filling the model window and compacts in one click. Queued follow-ups can be steered or cancelled.",
  },
  {
    id: "terminal",
    icon: "terminal",
    tone: "amber",
    title: "Files, terminal, browser",
    copy: "A real PTY terminal with keep-alive tabs, a workspace tree with edit and save, and an embedded browser — all beside the conversation.",
  },
  {
    id: "branch",
    icon: "branch",
    tone: "blue",
    title: "Branches and session transfer",
    copy: "Switch or create git branches, or initialize a repo from the header. Export and import sessions as JSON and move tasks between folders.",
  },
  {
    id: "shield",
    icon: "shield",
    tone: "accent",
    title: "Permissions and secrets",
    copy: "Review saved permission rules, answer pending requests across tasks, and store write-only environment secrets in global or project scope.",
  },
  {
    id: "plug",
    icon: "plug",
    tone: "violet",
    title: "Providers and automations",
    copy: "Connect providers and integrations, manage credentials, run web-search tests, and schedule prompts or shell commands on the engine.",
  },
  {
    id: "blocks",
    icon: "blocks",
    tone: "mint",
    title: "MCP, skills, plugins, commands",
    copy: "Everything the engine can load is visible and editable: MCP servers, skills with previews, slash commands, and plugin updates.",
  },
]
