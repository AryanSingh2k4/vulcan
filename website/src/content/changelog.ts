export interface ReleaseNote {
  version: string
  date: string
  title?: string
  latest?: boolean
  added?: string[]
  changed?: string[]
  removed?: string[]
  fixed?: string[]
}

export const RELEASES: ReleaseNote[] = [
  {
    version: "0.6.1",
    date: "December 20, 2026",
    title: "App-colour logo, reference sidebar and a fresh website",
    latest: true,
    fixed: [
      "Logo restored to the flat monochrome app foreground mark on the app panel surface, with regenerated Windows icons and brand SVGs.",
      "Sidebar matches the reference layout: three primary nav rows, two-icon Task list header, real Pinned section with local pin/unpin, Projects grouping, and an OS-user profile footer with sidebar toggle and settings.",
      "Folder selection stays only on the new-chat screen; the sidebar footer has no folder or workspace selector.",
    ],
    changed: [
      "Website rebuilt from scratch as a clean, light, product-first site with real app screenshots, a working interactive demo, full docs, download page with checksums, changelog, about, privacy, terms and 404.",
      "Website brand tile and accent now match the application's monochrome mark and blue icon colour.",
    ],
  },
  {
    version: "0.6.0",
    date: "December 20, 2026",
    title: "Brand refresh, sidebar polish and a new home",
    added: [
      "Multi-page website with landing, documentation, download, changelog, about, privacy and terms pages plus a scripted interactive demo.",
      "About settings section that clearly credits OpenCode as the base engine, with versions, privacy posture and third-party credits.",
      "Folder selector on the new-chat screen with recent workspaces; folder pickers removed from the sidebar, header, settings and command palette.",
      "Command palette now covers every settings section including About, plus Toggle sidebar and Toggle terminal, with fake shortcut hints removed.",
    ],
    changed: [
      "Theme names are now Vulcan Dark / Vulcan Light, with legacy stored values falling back to dark.",
      "Sidebar restructured around reference geometry: brand-tile top row, two-icon Task list header, collapsible Projects grouping, compact task ages and a compact footer.",
      "Base-engine name scrubbed from visible UI copy, errors, provider/model labels, integration names and bundle metadata — only About names OpenCode.",
      "Removed disabled Language and read-only zoom rows from General settings and cleaned up Project Management.",
    ],
    removed: [
      "Legacy product names removed from code, UI, docs, changelog, notice and theme identifiers.",
      "Global Ctrl+O folder shortcut and duplicate folder pickers outside the new-chat screen.",
    ],
  },
  {
    version: "0.5.0",
    date: "December 19, 2026",
    title: "Control plane, jobs and chat extras",
    added: [
      "Providers & connections: engine providers, default model, stored credentials and integrations with real connect flows.",
      "Permissions page with pending requests (approve once, always allow, deny) and saved rule editing.",
      "Environment secrets with the real feature toggle, global and project scopes, and write-only values.",
      "Web search page with engine providers and a live query tester.",
      "Subagent detail view with permission rulesets and per-agent model overrides.",
      "Project editing, usage limits and budgets, and engine server info, feature flags and migration status.",
      "Composer file attachments, context-usage meter with bucket breakdown and compaction, and a steer/queue prompt inbox.",
      "Background Jobs tab with shell output streaming, cancel and child-session opening.",
      "Session export/import as JSON, move task to folder, and a header branch switcher with create-branch and repo init.",
    ],
    changed: [
      "Launcher and command palette link to the new Providers, Permissions, Web search, Secrets and Jobs surfaces.",
      "Git branch state refreshes for every known workspace and task directory after branch actions.",
    ],
    removed: ["Removed all placeholder settings pages that had no engine endpoint instead of leaving fake controls."],
    fixed: ["Permission replies now resolve the engine request id and update approval cards in the transcript."],
  },
  {
    version: "0.4.0",
    date: "December 18, 2026",
    title: "The review loop and Needs-you queue",
    added: [
      "Real working-tree review surface: inline line comments, file comments, review feedback to the agent, per-file revert, file-selective commits and commit history.",
      "Needs-you queue fed by engine events: approvals, reviews, failed runs with retry, and typed question forms with validation.",
      "Desktop notifications when a background task needs attention.",
      "Slash-command menu, primary agent picker, retry banners, reasoning blocks and inline todo plan.",
      "Managed worktree tasks and task actions: rename, fork, archive, delete.",
      "Engine-backed MCP servers, Playwright MCP browser setup, skills, commands, plugins, automations, projects, worktrees and usage stats.",
      "File viewer editing and save back through the engine.",
    ],
    changed: [
      "Diffs prefer the git working tree including untracked files so commit and revert act on what is displayed.",
      "Archived sessions are hidden on startup and the new-task hero shows for system-only sessions.",
    ],
    fixed: [
      "Worktree creation treats its ref field as a base branch or commit.",
      "Settings notices no longer leak between sections.",
    ],
  },
  {
    version: "0.3.1",
    date: "December 14, 2026",
    fixed: ["Collapsing the sidebar no longer lets the floating top overlay cover task or Needs-you headers."],
  },
  {
    version: "0.3.0",
    date: "December 13, 2026",
    title: "Native window, terminal and browser",
    added: [
      "Workspace folder flow that restarts the private engine in the chosen project and remembers it.",
      "Native Windows title bar that follows the selected theme.",
      "Native embedded browser plus sandboxed iframe fallback.",
      "Keep-alive terminal tabs backed by real PTYs.",
      "Real git branch and dirty markers in the header and project rows.",
      "Working data-directory action in General settings.",
    ],
    changed: [
      "Composer permission chip switches between Ask before changes and Full access, persisted locally.",
      "Offline prompts fail honestly with a system notice instead of a fabricated reply.",
    ],
    fixed: [
      "Switching project folders restarts the engine instead of reusing a process pinned to the old directory.",
      "Opener plugin registration fixed the Open in browser action.",
    ],
  },
  {
    version: "0.2.1",
    date: "December 13, 2026",
    fixed: [
      "Legacy 10px UI font sizes migrate to 14px with a 12px minimum.",
      "The engine is tied to a Windows job object so force-quitting the app never leaves port 4319 occupied.",
      "Engine start failures show the real reason with expandable details.",
    ],
  },
  {
    version: "0.2.0",
    date: "December 13, 2026",
    title: "Workbench panels and settings",
    added: [
      "Grouped settings navigation with search, working theme and interface font-size controls, model and subagent lists, usage metrics and shortcut reference.",
      "Files side pane with workspace tree, git decorations, search, changed-only mode, and text/image viewer.",
      "Browser side pane with address bar, history and embedded preview.",
      "Real PTY terminal with resizing, copy/paste, theme tokens and cleanup.",
      "Conversation rendering with grouped turns, bubbles, markdown, reasoning rows, tool calls and approval cards.",
      "Vulcan symbol mark and generated Windows application icons.",
    ],
    fixed: [
      "Fresh profiles now start at 14px instead of 10px.",
      "Removed seeded mock tasks; the app no longer fabricates state while offline.",
      "Side-pane tabs scroll instead of overlapping in narrow panes.",
    ],
  },
  {
    version: "0.1.0",
    date: "December 12, 2026",
    title: "First light",
    added: [
      "Tauri 2 + React + TypeScript + Vite desktop shell.",
      "Isolated local engine supervisor on a private port with private config, data, state, cache and database.",
      "Live session streaming, prompts, interrupts, permissions, models, agents, diffs and PTY metadata.",
      "SQLite persistence helpers and a unified-diff parser.",
      "First sidebar, composer and side-pane launcher.",
    ],
  },
]
