# Changelog

All notable changes to Vulcan are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.1] - 2026-12-14

### Fixed

- Collapsing the sidebar no longer lets the floating top overlay (brand,
  back/forward, new task) cover the task header or the Needs-you header. Both
  headers reserve the same 152px leading inset ZCode uses so the folder button,
  status dot, title, and filters stay clear of the overlay.

## [0.3.0] - 2026-12-13

### Added

- **Open workspace folder** flow (`Ctrl+O`, header folder button, sidebar
  footer, command palette). Picking a folder restarts the private engine in that
  project, persists the choice in `engine/workspace.json`, and scopes sessions,
  files, terminal and file tools to it.
- Native Windows title bar (`decorations: true`). The custom caption buttons and
  drag regions are gone, and the native title bar follows the Zai Dark / Zai
  Light selection.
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

- Full ZCode settings surface: grouped navigation for every section, settings
  search, working theme and UI font size controls, real model and subagent
  lists, usage metrics, and the shortcut table.
- Files side-pane tool: a lazy 28px-row workspace tree backed by the engine's
  filesystem API, git decorations, search, changed-only mode, and a text/image
  viewer.
- Browser side-pane tool with a ZCode-style address bar, history, and an
  embedded preview.
- Real PTY terminal: xterm.js connected to the isolated engine's `/api/pty`
  socket, with resizing, copy/paste, theme tokens, and cleanup.
- ZCode conversation rendering: grouped turns, user bubbles, markdown,
  reasoning rows, flat tool calls, and approval cards.
- ZCode workspace composition: 264px sidebar, 6px inset, 6px panel radius,
  floating top overlay, 48px header, 480px side pane, and window controls.
- Vulcan symbol mark and generated application icons; the wordmark treatment
  is removed.
- Per-surface port specifications in `docs/port/`.

### Changed

- The token layer now matches Zai Dark / Zai Light exactly, including
  `color-mix` derivations and the `text-ui-*` scale.
- Typography uses the platform system stack instead of bundled webfonts.
- The composer uses ZCode's 0.5px input shell, permission chip, and model menu.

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
- A first ZCode-inspired shell, sidebar, composer, and side-pane launcher.
