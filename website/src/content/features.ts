export interface FeatureDefinition {
  id:
    | "review"
    | "needs"
    | "worktrees"
    | "jobs"
    | "context"
    | "providers"
    | "branches"
    | "tools"
  kicker: string
  title: string
  copy: string
  className: string
}

export const FEATURES: FeatureDefinition[] = [
  {
    id: "review",
    kicker: "01 — Review loop",
    title: "See every line before it ships.",
    copy:
      "Working-tree diffs, click-a-line review comments, per-file revert, file-selective commits and history. The agent edits; you keep the pen on what lands.",
    className: "lg:col-span-3 lg:row-span-2",
  },
  {
    id: "needs",
    kicker: "02 — Needs you",
    title: "A queue for the moments that matter.",
    copy:
      "Risky tools wait for Approval once, Always allow, or Deny. Failed runs arrive with the real error and a retry. Agent questions render as typed forms.",
    className: "lg:col-span-3",
  },
  {
    id: "context",
    kicker: "03 — Context",
    title: "Know how full the window is.",
    copy:
      "A live meter shows the engine's context estimate against the model window, breaks down what's inside, and compacts in one click.",
    className: "lg:col-span-3",
  },
  {
    id: "worktrees",
    kicker: "04 — Parallel work",
    title: "Worktrees without the ceremony.",
    copy:
      "Spin up an isolated git worktree task from the sidebar, run it on its own branch, and jump between tasks with branch and dirty state kept honest.",
    className: "lg:col-span-2",
  },
  {
    id: "jobs",
    kicker: "05 — Background jobs",
    title: "Long work stays visible.",
    copy:
      "Shell commands, subagents and media jobs stream into one Jobs tab. Read live shell output, cancel a run, or open the child session.",
    className: "lg:col-span-2",
  },
  {
    id: "providers",
    kicker: "06 — Control plane",
    title: "Providers, permissions, secrets.",
    copy:
      "Connect providers and integrations, save permission rules, write-only environment secrets, and test web search — all from one settings surface.",
    className: "lg:col-span-2",
  },
  {
    id: "branches",
    kicker: "07 — Git & transfer",
    title: "Switch branches. Move sessions. Export receipts.",
    copy:
      "A real branch switcher with base refs and create-branch actions. Move a task to another folder or export and import sessions as portable JSON.",
    className: "lg:col-span-3",
  },
  {
    id: "tools",
    kicker: "08 — Side pane",
    title: "The whole workbench, one pane.",
    copy:
      "Files with edit-and-save, a real PTY terminal, an embedded browser, plan and tasks. Everything opens beside the conversation instead of burying it.",
    className: "lg:col-span-3",
  },
]
