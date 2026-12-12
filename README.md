# Vulcan

Vulcan is a desktop coding-agent workspace built on top of **OpenCode 2**. OpenCode owns the agent engine: sessions, tools, permissions, models, MCP, and file operations. Vulcan owns the surface: how you direct agents, watch them work, and review what needs you.

The defining surface is the **Needs you** queue: approvals, questions, failed runs, and completed work waiting for review in one flat inbox.

## Status

The shell and design system are built. The UI currently runs on mock session data so the interaction model can be iterated quickly. OpenCode 2.5.1 is installed and its local API has been verified against `GET /api/info` and `GET /api/agent`.

Next: wire the engine adapter to real sessions and events.

## Stack

- **Desktop:** Tauri 2 (Rust), custom window chrome
- **Interface:** React, TypeScript, Vite, Tailwind v4, Radix primitives
- **State:** Zustand for live UI state; SQLite for durable queue/review state
- **Code and diffs:** Monaco
- **Terminal:** xterm.js
- **Tests:** Vitest and Playwright (planned)
- **Packaging:** Tauri bundler/updater

## Design

The visual language follows the references we chose:

- **ZCode:** near-monochrome Zai Dark surfaces (`#161616`, `#202020`, `#2b2b2b`), hairline borders, compact 13px UI type, flat task rows, a quiet composer.
- **Antigravity:** a third workbench pane for plan, tasks, diff, terminal, and review.
- **ChatGPT desktop:** light theme parity, document-style conversation, one restrained accent, no dashboard cards.

Dark is the default. Light and system themes are available in Settings.

## Run

```bash
npm install
npm run dev          # browser UI on http://localhost:5173
npm run desktop      # Tauri desktop app
npm run typecheck
npm run build
npm run desktop:build
```

The OpenCode engine is optional while the UI uses mock data. To point the browser UI at a local engine:

```bash
VITE_OPENCODE_URL=http://127.0.0.1:4096 npm run dev
```

The local engine uses Basic auth (`opencode:<password>`); the password is printed by `opencode serve`.

## Structure

```text
src/
  App.tsx                 app shell and routes
  features/
    chat/                 transcript, tool rows, approvals, composer
    needs-you/            flat "Needs you" inbox
    workbench/            plan, tasks, diff, terminal
    layout/               titlebar, sidebar, task header, model picker
    command-palette/      ⌘K palette
    settings/             appearance, engine, providers, permissions
  components/             brand and UI primitives
  lib/
    data/                 types and mock engine data
    engine/               OpenCode adapter and status probe
    store/                Zustand store
    tauri.ts              desktop bridge
src-tauri/                Tauri 2 shell, SQLite migrations, engine status
docs/                     plan and ZCode design reference
```

## Engine boundary

- OpenCode owns session history and agent execution.
- Vulcan owns queue state, review decisions, pins, and UI preferences.
- No Vulcan package may import OpenCode internals into the renderer; the engine adapter is the only seam.
- The UI should remain useful with the engine offline, clearly labeled as mock mode.

## License

MIT. OpenCode is MIT-licensed; keep its copyright and permission notice in distributions. “Vulcan” needs a trademark check before a commercial release.
