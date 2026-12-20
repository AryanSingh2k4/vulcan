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
- Chooses any project folder from the **new-chat screen**, restarts the private
  engine there, remembers the choice, and shows the real git branch and dirty
  state. The sidebar footer is a profile row with the settings menu instead of a
  folder picker.
- Dense workspace UI: a 264px sidebar with a three-row primary nav (New task,
  Automations, Needs you), searchable Task list header, Pinned section with
  persisted pin/unpin, project grouping, and a compact footer with the OS user
  name, sidebar toggle and settings; 6px panel geometry, the floating top
  overlay, the 48px workspace header, the 480px side pane, the composer,
  settings, and the conversation surface, under the native Windows title bar.
  The brand mark uses the app's flat foreground/panel colours and regenerated
  Windows icons.
- Streams a real conversation surface: slash commands from the engine, primary
  agent switching, retry for failed runs, reasoning blocks, and the agent's todo
  plan inline and in the side-pane Plan/Tasks tabs.
- Attaches local files to prompts (sent to the engine as `file://` attachments),
  shows the engine's context-usage meter with a breakdown and compaction
  action, and lists the prompt inbox so queued/steered follow-ups can be
  switched or cancelled.
- Shows a workbench **Jobs** tab with engine background jobs (shell commands,
  subagents, media/codemode), shell output streaming, cancellation, and child
  session opening.
- Exports and imports session JSON files and moves tasks to another workspace
  folder from the task actions menu, and switches or creates git branches (or
  initializes a repository) from the header branch chip.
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
- Wires settings to engine surfaces: terminal shell config and engine server
  info, Browser Use (Playwright MCP setup), MCP servers, skills, commands,
  plugins (check/update), automations (create, pause, resume, run, delete),
  providers/credentials/integrations, saved permissions and pending approvals,
  web search providers with live queries, environment secrets, subagent details
  and model overrides, project editing, worktrees, engine usage statistics with
  usage limits, and an About page that credits the OpenCode base. Settings pages
  that had no engine endpoint were removed rather than left as placeholders;
  every remaining page maps to a real engine API, and the base engine name is
  kept out of the rest of the UI.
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

Tests cover pure logic only: diff/patch parsing, chat/composer logic, attachment
URI conversion, context-usage formatting, review helpers, needs-you form
validation, plan extraction from todo tool calls, settings and engine-feature
helpers, display-label scrubbing, background-job helpers, session transfer
validation, branch helpers, sidebar/workspace helpers, UI font-size
normalisation and migration, access-mode persistence, and formatting helpers
(213 tests across 20 files). React components and the engine are not mounted or
launched. Build and release steps, including installers and versioning, are
documented in `docs/BUILD_AND_RELEASE.md`; the engine features wired into the UI
are listed in `docs/ENGINE_FEATURES.md`.

## Website

The multi-page marketing and documentation site lives in `website/` as its own
Vite + React + TypeScript + Tailwind app, deployed as a static site to Vercel
or Cloudflare Pages.

```bash
cd website
npm install
npm run dev       # http://localhost:5180
npm run build     # static output in website/dist
```

## Layout

```
src/features/layout      workspace shell, sidebar, header, top overlay
src/features/chat        conversation, composer, markdown, tool calls
src/features/workbench   side pane, launcher, files, browser, terminal
src/features/settings    settings surface
src/lib/engine           isolated OpenCode client and adapter
src/lib/terminal         PTY transport
src-tauri/src/engine.rs  private engine supervisor
docs/port                per-surface UI specifications
website/                 multi-page website (landing, docs, download, changelog, about)
```

## Conventions

- Conventional Commits, Semantic Versioning (starting at `0.1.0`).
- All interface typography uses the `text-ui-*` scale; colours come from the
  Vulcan Dark / Vulcan Light tokens in `src/index.css`.

See `NOTICE.md` for third-party attribution.
