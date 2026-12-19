# Settings — UI spec

Sources: reference UI `packages/ui/src/settings/settingsPageConfig.ts`,
`SettingsPageParts.tsx`, `SettingsHeaderBreadcrumb.tsx`,
`SettingsResourceGroup*.tsx`, `AppearanceSection.tsx`.

## Frame

Full-view layer inside the conversation panel:

```
grid h-full min-h-0 grid-cols-[68px_minmax(0,1fr)] lg:grid-cols-[268px_minmax(0,1fr)]
├─ sidebar: 48px drag strip, back block, search, scrolling nav
└─ panel: 48px breadcrumb header, main scroller
   content: mx-auto w-full max-w-4xl px-4 pb-8 pt-0 lg:px-8 lg:pb-10
            flex flex-col gap-8
```

Page title: `text-ui-settings-title font-semibold tracking-tight
lg:text-ui-settings-title-lg`.

## Navigation

Groups: **Basics** (General, Appearance, Model settings, Providers, Browser Use,
Keyboard Shortcuts) — **Agent capabilities** (Subagents, Permissions, Plugins,
MCP Servers, Skills, Commands, Automations, Web search, Secrets) —
**Data and statistics** (Usage stats, Project Management, Worktrees).

Nav item: `h-8 rounded-xl px-2.5 text-ui-base`, active `bg-selected`, group
caption `text-ui-sm font-medium text-foreground-subtle`.

## Rows and controls

- Row: `border-t border-border px-4 py-3 first:border-t-0` +
  `grid grid-cols-[minmax(0,1fr)_192px] items-center gap-4`.
  Label `text-ui-base font-medium`; description `mt-1 text-ui-base leading-6
  text-foreground-subtle`.
- Group card: `rounded-xl border border-border bg-card`.
- Controls: Button `lg` 32px, `default` 28px, `icon-md` 28px; Switch 32x18;
  Select/Input 32px high, search input 36px `rounded-xl`.
- Notices: `rounded-lg border border-border bg-surface px-3 py-2`.

## Behaviour

Appearance persists `vulcan:theme` and `vulcan:ui-font-size` (10–20px) and only
mutates `--ui-font-size`, never the root font size.

Engine-backed sections (data comes from the private OpenCode engine):

- **General** — terminal shell from `config.get` / `config.shells`, updated via
  `config.update`; engine version, workspace, base URL, server info, feature
  flags and migration status are shown from the engine.
- **Model settings** — engine model list for choosing the workspace model.
- **Providers** — engine providers, default model, stored credentials
  (activate/rename/remove/add key) and service integrations with their real
  connect flows (key, external, OAuth, command).
- **Browser Use** — installs/connects the Playwright MCP server so the agent can
  drive its own browser; the side-pane Browser remains a manual preview.
- **Subagents** — agent definitions with expandable engine details and
  permission rulesets.
- **Permissions** — saved permission rules (edit/remove) and pending permission
  requests with approve-once / always-allow / deny actions.
- **MCP Servers** — list with status/error, connect/disconnect, remove, and add
  local-command or remote-URL servers.
- **Skills / Commands** — read-only engine lists with content preview for
  skills; commands are run by typing `/name` in the composer.
- **Plugins** — engine plugin list, check for updates, update outdated plugins.
- **Automations** — engine automations with every/cron/at schedules and
  prompt/shell actions; run now, pause/resume, delete.
- **Web search** — engine web search providers and a live query tester.
- **Secrets** — engine environment secrets (global and project scope), with the
  real `env_secrets` feature toggle.
- **Usage stats** — engine session statistics, model breakdown, and usage
  limits/budgets.
- **Projects / Worktrees** — engine projects (edit name, icon color, start
  command) and managed git worktrees; create a worktree task, open its tasks,
  remove non-main worktrees.

Placeholder sections that had no engine endpoint (Computer Use, Remote devices,
Workspace Search Scope, Personalization, Behavior and tools, Memory, Hooks, Data
sync, Archive management, Shares) were removed from the navigation and
frontend. A `vulcan:open-settings` window event deep-links from the sidebar,
launcher, and command palette to a specific section.
