# Vulcan

A desktop coding-agent harness. Vulcan owns the workspace, the conversation, and
the side-pane tools; OpenCode is the engine underneath.

Built with Tauri 2, React 19, TypeScript, Vite, and Tailwind CSS 4.

## What it does

- Runs an isolated OpenCode engine on a private port with its own config, data,
  state, cache, database, and password. Your existing OpenCode app is never
  touched (see `docs/ENGINE_ISOLATION.md`).
- Streams real sessions, prompts, model output, tool calls, permissions, and
  diffs from that engine.
- Opens any project folder with **Open workspace folder** (`Ctrl+O`), restarts
  the private engine there, remembers the choice, and shows the real git branch
  and dirty state.
- Ports ZCode's workspace UI: a 264px sidebar rail, 6px panel geometry, the
  floating top overlay, the 48px workspace header, the 480px side pane, the
  composer, settings, and the conversation surface, under the native Windows
  title bar.
- Streams a real conversation surface: slash commands from the engine, primary
  agent switching, retry for failed runs, reasoning blocks, and the agent's todo
  plan inline and in the side-pane Plan/Tasks tabs.
- Builds a real review loop: unified diffs, inline comments anchored to diff
  lines, sending review feedback to the agent, per-file revert, file-selective
  commits through git, commit history, and accepting a review.
- Runs a **Needs you** queue fed by real engine events: permission approvals
  (once, for the session, or deny), runs ready for review, failed runs with
  retry, and engine question forms rendered with validation, plus desktop
  notifications when a background task needs attention.
- Creates managed git worktrees through the engine so tasks can run on their
  own branches, and shows branches, dirty state, and worktrees in the sidebar
  and header.
- Wires settings to engine surfaces: terminal shell config, Browser Use
  (Playwright MCP setup), MCP servers, skills, commands, plugins (check/update),
  automations (create, pause, resume, run, delete), projects, worktrees, and
  engine usage statistics. Features the engine does not expose are shown as
  honest read-only notices rather than fake controls.
- Ships working side-pane tools: a keep-alive tabbed PTY terminal, a workspace
  file tree and viewer with editing and save, diffs, plan/task views, and a
  native embedded browser (iframe fallback in the browser preview).

## Development

```bash
npm install
npm run dev        # browser preview (uses VITE_OPENCODE_URL when set)
npm run typecheck
npm run build
npm run desktop    # Tauri window; starts the private engine itself
```

`npm run dev` is the browser preview only: no desktop window, no engine
supervisor. Use `npm run desktop` for terminal, files, browser, and window
controls.

The desktop build expects the OpenCode CLI binary at
`node_modules/@opencode/cli/bin/opencode.exe`; bundled builds map it to
`opencode.exe` in the app resources.

## Testing

```bash
npm test          # Vitest, one run (src/**/*.test.ts, Node environment)
npm run test:watch
npm run typecheck
```

Tests cover pure logic only: diff/patch parsing, chat/composer logic, review
helpers, needs-you form validation, plan extraction from todo tool calls,
settings helpers, UI font-size normalisation and migration, access-mode
persistence, and formatting helpers (97 tests). React components and the engine
are not mounted or launched. Build and release steps, including installers and
versioning, are documented in `docs/BUILD_AND_RELEASE.md`; the engine features
wired into the UI are listed in `docs/ENGINE_FEATURES.md`.

## Layout

```
src/features/layout      workspace shell, sidebar, header, top overlay
src/features/chat        conversation, composer, markdown, tool calls
src/features/workbench   side pane, launcher, files, browser, terminal
src/features/settings    ZCode settings surface
src/lib/engine           isolated OpenCode client and adapter
src/lib/terminal         PTY transport
src-tauri/src/engine.rs  private engine supervisor
docs/port                per-surface ZCode port specs
```

## Conventions

- Conventional Commits, Semantic Versioning (starting at `0.1.0`).
- All interface typography uses the `text-ui-*` scale; colours come from the
  Zai Dark / Zai Light tokens in `src/index.css`.

See `NOTICE.md` for third-party attribution.
