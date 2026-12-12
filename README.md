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
- Ports ZCode's workspace UI: a 264px sidebar rail, 6px panel geometry, the
  floating top overlay, the 48px workspace header, the 480px side pane, the
  composer, settings, and the conversation surface.
- Ships working side-pane tools: a real PTY terminal, a workspace file tree and
  viewer, diffs, plan/task views, and an embedded browser preview.

## Development

```bash
npm install
npm run dev        # browser preview (uses VITE_OPENCODE_URL when set)
npm run typecheck
npm run build
npm run desktop    # Tauri window; starts the private engine itself
```

The desktop build expects the OpenCode CLI binary at
`node_modules/@opencode/cli/bin/opencode.exe`; bundled builds map it to
`opencode.exe` in the app resources.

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
