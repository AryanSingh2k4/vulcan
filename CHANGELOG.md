# Changelog

All notable changes to Vulcan are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.6.1] - 2026-12-20

### Fixed

- **Logo restored to app colours.** The Vulcan mark is back to the flat
  monochrome foreground colour on the app panel surface (`#f5f5f5` on
  `#202020`) instead of the ember gradient; public SVGs and Windows application
  icons were regenerated from the same icon.
- **Sidebar matches the reference layout.** Primary nav is three rows (New task,
  Automations, Needs you); Task list has Search and Filter only; pinned tasks
  appear in a real Pinned section using the existing local `task_preferences`
  store with Pin/Unpin in the task actions menu; Projects groups the remaining
  tasks; the footer is the OS account initial and user name plus sidebar toggle
  and settings gear — no folder or workspace selection.
- Folder selection remains only on the new-chat screen and offline screen.

### Changed

- Website rebuilt from scratch as a clean, light, product-first site: paper
  background, neutral ink, app blue accent, monochrome logo tile, real app
  screenshots, a working scripted interactive demo, proper documentation with
  sidebar/on-this-page navigation, download page with checksums, changelog,
  about, privacy, terms and 404. Removed the dark/gold gradient look, particle
  canvas, serif display type, bento grid, marquee and fake floating cards.
- Website logo tile and accent now match the application's monochrome mark and
  blue icon colour.

## [0.6.0] - 2026-12-20

### Added

- **Multi-page website** in `website/`: landing page with a custom ember canvas,
  bento feature tour, interactive scripted app demo, workflow and privacy
  sections; full documentation; download page with checksums; changelog; about,
  privacy and terms pages; 404 page; sitemap, manifest and Vercel/Cloudflare
  Pages configuration.
- **About settings section** that clearly credits OpenCode as the base engine,
  shows Vulcan and engine versions, local-first privacy posture and third-party
  credits. It is the only place in the app UI that names the base engine.
- **Real folder selector on the new-chat screen** (and offline screen) with
  recent workspaces, replacing folder pickers elsewhere.
- **Branch switcher** header popover and worktree actions remain available
  through the sidebar task-list filter menu and Settings → Worktrees.

### Changed

- **Brand refresh:** the Vulcan mark now uses a luminous ember-to-cream gradient
  with a bright spark, aligned to the app palette; public SVG brand assets,
  favicon and generated Windows application icons were regenerated.
- **Theme names:** theme modes are now Vulcan Dark / Vulcan Light; old stored
  values fall back to the default dark theme.
- **Sidebar redesign:** matched the reference geometry with a brand-tile top
  row, New task / Automations / Plugins / Needs you nav rows, a two-icon Task
  list header, collapsible Projects grouping, compact task ages and a footer
  with the Vulcan identity, sidebar toggle and settings gear only.
- **Copy scrub:** removed the base engine name from visible app copy, error
  messages, provider/model labels, integration names, usage labels, bundled
  skill entry, job copy and bundle metadata — only About names OpenCode.
- **Legacy product names removed** from code, UI, docs, README, changelog,
  notice and theme identifiers; UI reference doc renamed to
  `docs/UI_REFERENCE.md`.
- Command palette now covers every settings section including About, removes
  fake shortcut hints on commands without bindings, adds Toggle sidebar and
  Toggle terminal, and drops the open-folder command.
- General settings removed the disabled Language row and read-only zoom row.
- Project Management no longer embeds a folder picker; folder changes happen on
  the new-chat screen.
- Context usage meter maps the built-in provider label to Built-in.

### Removed

- Global `Ctrl+O` folder picker shortcut, header folder button, sidebar footer
  folder button, Projects settings folder buttons and palette open-folder
  command — folder selection now lives only on the new-chat screen.

## [0.5.0] - 2026-12-19

### Added

- **Providers & connections.** Settings → Providers lists engine providers and
  the default model, manages stored credentials (add key, activate, rename,
  remove), and connects service integrations through their real key, external,
  OAuth, command, or env methods with status polling.
- **Permissions.** Settings → Permissions shows pending permission requests
  across tasks with Approve once / Always allow / Deny and manages saved engine
  permission rules (filter, edit action/resource, remove).
- **Environment secrets.** Settings → Secrets enables the engine `env_secrets`
  feature flag, lists global/project secrets, and adds or removes write-only
  values without ever displaying them again.
- **Web search.** Settings → Web search lists engine providers and runs live
  test queries with linked results and snippets.
- **Subagent details and models.** Settings → Subagents expands each agent via
  `agent.get` to show permissions and instructions, and saves per-agent model
  overrides through engine config.
- **Project editing, usage limits and engine info.** Project Management edits
  name, icon color, and start command; Usage stats shows engine usage limits and
  budgets; General shows server info, feature flags, and migration status.
- **Chat attachments.** The composer attaches local files through the engine's
  `file://` attachment support, shows removable chips, and renders them on sent
  messages.
- **Context usage meter.** Shows the engine's context estimate against the
  model window with a bucket breakdown, compaction count, refresh, and a
  Compact context action.
- **Prompt inbox.** Pending engine prompts appear above the composer; follow-ups
  can be sent as Steer or Queue, and pending items can switch delivery or be
  cancelled.
- **Background jobs panel.** A new Workbench → Jobs tab lists engine jobs for
  the task or all tasks, filters by status, cancels running jobs, expands shell
  job output (live refresh and shell removal), and opens subagent child
  sessions.
- **Session transfer and move.** Task actions export a session to a JSON file
  (native save dialog or browser download), import a session JSON file with
  validation and sync the new task, and move a task to another folder.
- **Branch switcher.** The header branch chip opens a popover listing branches
  with filter, base/default branch info, switch/create-branch actions via git,
  and an Initialize Git repository action for non-repo workspaces.
- **Engine event bus.** Every engine event is fanned out to feature views so
  jobs, inbox, context, permissions, secrets, providers, integrations, web
  search, and branches refresh from real engine state.

### Changed

- Launcher and command palette link to the new Providers, Permissions, Web
  search, Secrets, and Jobs surfaces.
- `refreshGit` now refreshes branch/dirty state for every known workspace and
  task directory, so branch switches update worktree chips too.

### Removed

- Removed the placeholder settings sections and renderer: Computer Use, Remote
  devices, Workspace Search Scope, Personalization, Behavior and tools, Memory,
  Hooks, Data sync, Archive management, and Shares.

### Fixed

- `permission.replied` events now resolve the engine `requestID`, clear the
  matching Needs-you approval, and update pending approval cards in the
  transcript when a decision is made from Settings → Permissions.

## [0.4.0] - 2026-12-18

### Added

- **Real review surface.** The Changes panel now shows the git working tree
  (including untracked files), lets you click any diff line to attach an inline
  comment, add file-level comments, delete comments, send all comments plus a
  summary back to the agent as a prompt, revert a file with confirmation, pick
  which files to commit, commit with a message through git, see recent commits,
  and accept a review. Comments persist in local SQLite/localStorage.
- **Needs-you queue from real engine events.** Approvals can be approved once,
  allowed for the session, or denied; review needs open the diff or accept the
  review; failed runs show the engine error with retry and open actions; engine
  question forms render typed fields (text, select, number, integer, boolean,
  multiselect, external link) with validation and submit/cancel. Desktop
  notifications are sent through `tauri-plugin-notification` when a background
  task needs attention.
- **Chat upgrades.** Slash-command menu fed by the engine command list, primary
  agent picker, retry for failed runs, polished collapsible reasoning blocks,
  and the agent's todo plan shown inline above the composer and in the side-pane
  Plan/Tasks tabs. Failed runs show a retry banner.
- **Managed worktrees.** Create a git worktree task from the sidebar or
  Settings, run a session inside it, see worktree badges and branches in the
  sidebar/header, open worktree tasks, and remove non-main worktrees.
- **Task actions.** Rename, fork, archive and delete tasks from the sidebar or
  workspace header, with confirmations and real engine session calls.
- **Engine-backed settings.** General terminal shell config, Browser Use
  (Playwright MCP setup), MCP server list/add/remove/connect/disconnect, Skills
  with content preview, Commands, Plugins (check/update), Automations (create
  every/cron/at prompt or shell jobs, run, pause, resume, delete), Projects,
  Worktrees, and engine Usage stats with model breakdown. Deep links from the
  sidebar, launcher and command palette open the matching settings section.
- **File editing.** The file viewer can edit text files and save them back
  through the engine (`Ctrl+S`), refreshing diffs and git state.
- **Launcher and palette.** Removed fake "Soon" rows and the fake PDF plugin;
  the launcher now lists real tools, settings deep links and real engine
  plugins. The command palette includes settings sections.
- **Tests and docs.** Vitest suite expanded from 31 to 97 tests covering chat
  logic, review helpers, needs-you form validation, plan extraction, settings
  helpers and existing utilities. Added `docs/ENGINE_FEATURES.md` and updated
  README and settings port docs.

### Changed

- The review diff prefers the engine VCS working-tree diff so manual and agent
  edits both appear and commit/revert act on what is shown; sessions outside a
  git repository fall back to the session diff.
- Archived sessions are hidden on startup and removed when archived.
- The new-task hero is shown for sessions that only contain the engine system
  line, instead of a blank conversation.
- Unavailable settings sections render read-only explanations without disabled
  fake controls.

### Fixed

- Worktree creation treats its optional ref field as an existing base branch or
  commit (passed as `from`), fixing "invalid reference" errors for new branch
  names.
- Settings notices are cleared when switching sections instead of leaking
  between pages.
- Removed the dead composer attach button and fake local-only task toggles.

## [0.3.1] - 2026-12-14

### Fixed

- Collapsing the sidebar no longer lets the floating top overlay (brand,
  back/forward, new task) cover the task header or the Needs-you header. Both
  headers reserve the same 152px leading inset as the rest of the workspace so the folder button,
  status dot, title, and filters stay clear of the overlay.

## [0.3.0] - 2026-12-13

### Added

- **Open workspace folder** flow (`Ctrl+O`, header folder button, sidebar
  footer, command palette). Picking a folder restarts the private engine in that
  project, persists the choice in `engine/workspace.json`, and scopes sessions,
  files, terminal and file tools to it.
- Native Windows title bar (`decorations: true`). The custom caption buttons and
  drag regions are gone, and the native title bar follows the Vulcan Dark /
  Vulcan Light selection.
- Native embedded browser: a Tauri child webview (`src-tauri/src/browser.rs`)
  renders real pages that reject iframes. The browser preview keeps its
  sandboxed iframe fallback.
- Keep-alive terminal tabs. Each tab owns a real PTY and its own socket; closing
  the terminal panel only detaches xterm, so history and the running shell
  survive reopening. The bottom panel and side-pane Terminal share the session.
- Real git branch and dirty marker in the header and sidebar project rows,
  read through git with a `.git/HEAD` fallback.
- Engine catalog drives the command palette's model switcher, plus `Ctrl+1..4`
  workbench shortcuts and `Ctrl+M` model cycling.
- Working **Open data directory** action in Settings.
- Vitest suite (31 tests over diff parsing, font migration, access-mode
  persistence and formatting) and `docs/BUILD_AND_RELEASE.md`.
- Installer metadata (publisher, description, category) for MSI/NSIS builds.

### Changed

- The composer permissions chip is now functional: **Ask before changes**
  surfaces every engine permission request; **Full access** auto-answers with
  `always` while still recording the approval card. The choice persists.
- The sidebar footer shows the active workspace and opens the folder picker
  instead of a hardcoded account. Task search and the attention filter work.
- Offline prompts fail with a system notice instead of a fabricated assistant
  reply; plan progress no longer claims 50% before a plan exists.
- Deleted the unused mock dataset and the fake read-only terminal log panel.
  Models and workspaces come only from the engine.
- Engine start probes with a short retry window, and binary discovery also walks
  up from a raw `target/debug` or `target/release` executable.

### Fixed

- SQLite writes were blocked because `sql:default` only grants reads; the
  `sql:allow-execute` capability is now included.
- "Open in browser" previously failed in the desktop app because the opener
  plugin was not registered; it is now registered with its capability.
- Switching project folders restarts the engine instead of reusing a process
  pinned to the old working directory.

## [0.2.1] - 2026-12-13

### Fixed

- Existing 10px UI font sizes are migrated to 14px, and the minimum is now
  12px, so the earlier default bug cannot leave a profile illegible.
- The window controls are always reachable: the header renders even when no
  task exists.
- The engine is placed in a Windows job object, so it is reaped with the app
  even after a crash or force-quit instead of leaving port 4319 occupied.
- Engine start failures show the real reason with expandable details instead of
  a generic offline line.

## [0.2.0] - 2026-12-13

### Added

- Full settings surface: grouped navigation for every section, settings
  search, working theme and UI font size controls, real model and subagent
  lists, usage metrics, and the shortcut table.
- Files side-pane tool: a lazy 28px-row workspace tree backed by the engine's
  filesystem API, git decorations, search, changed-only mode, and a text/image
  viewer.
- Browser side-pane tool with a compact address bar, history, and an
  embedded preview.
- Real PTY terminal: xterm.js connected to the isolated engine's `/api/pty`
  socket, with resizing, copy/paste, theme tokens, and cleanup.
- Conversation rendering: grouped turns, user bubbles, markdown,
  reasoning rows, flat tool calls, and approval cards.
- Workspace composition: 264px sidebar, 6px inset, 6px panel radius,
  floating top overlay, 48px header, 480px side pane, and window controls.
- Vulcan symbol mark and generated application icons; the wordmark treatment
  is removed.
- Per-surface port specifications in `docs/port/`.

### Changed

- The token layer now matches Vulcan Dark / Vulcan Light exactly, including
  `color-mix` derivations and the `text-ui-*` scale.
- Typography uses the platform system stack instead of bundled webfonts.
- The composer uses a 0.5px input shell, permission chip, and model menu.

### Fixed

- A fresh profile started at 10px because an absent font-size value parsed as
  zero; it now starts at 14px.
- The app no longer shows seeded mock tasks while the engine is offline. It
  fails fast and offers a retry instead.
- Model selection prefers the saved model and a free catalog entry, never a
  premium model by accident.
- The composer can no longer display a model the engine did not report; a
  mock fallback previously showed "Claude Sonnet 4.6" against a catalog that
  only contains OpenCode gateway models.
- Side-pane tabs scroll instead of overlapping in a narrow pane.
- The composer collapses the model label before it collides with the
  permission chip.
- Settings and Needs you keep window controls reachable.

## [0.1.0] - 2026-12-12

### Added

- Tauri 2 + React + TypeScript + Vite desktop shell.
- Isolated OpenCode engine supervisor on a private port with private config,
  data, state, cache, and database.
- Live OpenCode adapter: sessions, messages, streaming prompts, interrupts,
  permissions, models, agents, diffs, and PTY metadata.
- SQLite persistence helpers and a unified-diff parser.
- A first workspace shell, sidebar, composer, and side-pane launcher.
