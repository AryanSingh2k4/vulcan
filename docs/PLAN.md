# Vulcan technical plan

Draft, 12 December 2026

## What we are building

Vulcan is a desktop coding agent with its own interface, using OpenCode 2 as the engine. OpenCode handles models, tools, sessions and permissions. Vulcan handles how you direct, watch and review agents. The defining feature is a **Needs you** queue that gathers every agent waiting for approval, stuck or ready for review.

**Version 1** is Phases 0 to 3 plus the release work in Phase 6. Phases 4 and 5 follow.

## Architecture

```
Screens (React, in the system web view)
   |  Tauri commands          |  @opencode/client
Rust core (Tauri)              |
  start engine, git, SQLite    |
  notifications                |
   |                           |
OpenCode background service (tools, sessions, permissions)
   |
AI model providers and MCP servers
```

Three rules keep this maintainable:

- Only the engine adapter imports OpenCode packages. An upstream change then touches one module.
- The screens connect to OpenCode directly, so they hold its local password. If Phase 0 shows this is unsafe or unworkable, Rust relays the traffic instead.
- OpenCode owns session history. SQLite stores only review status, dismissed items, unsent comments and preferences.

## Stack

| Layer | Choice |
| --- | --- |
| Desktop shell | Tauri 2 (Rust) |
| Interface | React, TypeScript, Vite, Tailwind, Radix components |
| Live state | Zustand, fed by the engine's event stream |
| Saved state | SQLite |
| Code and diffs | Monaco |
| Terminal | xterm.js |
| Tests | Vitest, cargo test and Playwright for the screens |
| Packaging | Tauri bundler and updater |

## What is already built in

| Feature | OpenCode provides | Vulcan builds |
| --- | --- | --- |
| Agent tools | Read, edit, search, shell, web, subagents | How their activity and approvals look |
| Files | File endpoints | File tree and viewer |
| Terminal | Terminal sessions | Terminal panel |
| Git | Worktree tools | Diffs, accept, revert, commit |
| Browser | Tools that drive the OpenCode desktop app's browser | Preview panel; agent control needs its own solution |

See the [OpenCode tools](https://opencode.ai/docs/tools/) and [API](https://opencode.ai/docs/api) documentation.

## Phase 0: Prove the engine

Goal: confirm that OpenCode 2 can do everything the interface needs.

- Install OpenCode 2 and pin an exact version.
- Build a bare Tauri window that connects with `@opencode/client`, creates a session, sends a prompt and prints the events.
- Check permission requests, cancelling, resuming, diffs, terminals and model selection.
- Test whether bundling OpenCode clashes with a copy the user already installed.
- Test whether Vulcan can attach its own browser to OpenCode's browser tools.
- List anything missing and decide how to handle it.

Done when: the script completes a real code change, including one approval.

## Phase 1: App shell and design system

Goal: an app that looks like Vulcan before it does much.

- Set up the Tauri project and allow the screens only the commands they need.
- Define colors, type, spacing and light and dark themes.
- Build the three-pane layout: sidebar, conversation and work panel.
- Use fake data to test the layout and the empty, loading and error states on macOS, Windows and Linux.

Done when: you are happy to click through every main screen.

## Phase 2: Core conversation

Goal: replace the OpenCode desktop app for single-agent work.

- Build the engine adapter, including starting or finding the background service.
- Open projects and list, create and resume sessions.
- Stream replies and tool activity, grouping updates so the screen does not stutter.
- After a reconnect, reload the current state before applying new events.
- Add stop, retry, permission prompts and model selection.

Done when: you can do a day's ordinary work without opening another client.

## Phase 3: Review and Needs you

Goal: make checking the agent's work fast.

- Show the plan, changed files and diffs in the work panel.
- Comment on a line or a plan step and send it back to the agent.
- Accept, revert and commit changes using git.
- Build the **Needs you** queue for approvals, questions, failed runs and reviews.
- Allow one active task per repository until worktrees arrive.

Done when: everything waiting on you appears in one queue, and you can review, correct and commit a change inside Vulcan.

## Phase 4: Many agents

Goal: run several tasks without them colliding.

- Give each parallel task its own git worktree.
- Add a running agents view and show all of them in the queue.
- Add desktop notifications that open the right approval or review.

Done when: several agents can work on one repository and you can merge their results safely.

## Phase 5: Workspace tools

Goal: stop switching windows.

- Add the terminal panel, file viewer and a simple web preview.
- Add a browser MCP server, such as Playwright's, so the agent can click and test.
- Add a command palette, keyboard shortcuts and settings for MCP servers, permissions and instructions.

Done when: you can run and check a web app without leaving Vulcan.

## Phase 6: Release

Goal: something other people can install.

- Build installers for macOS, Windows and Linux, with code signing and auto-update.
- Test upgrades of both Vulcan and the pinned OpenCode version.
- Keep required license notices and check the Vulcan name for trademark conflicts.

Done when: a fresh machine can install, connect a model and finish a task.

## Main risks

| Risk | Response |
| --- | --- |
| OpenCode's API changes | Pin versions, keep the adapter thin and test each upgrade |
| Missing engine features | Find them in Phase 0, then use a plugin or contribute upstream |
| Screens look different across system web views | Test all three platforms from Phase 1 |
| A built-in, agent-driven browser becomes essential | Decide in Phase 0; Electron is the fallback shell |
| Unsafe commands or preview content | Keep approvals visible, isolate the preview and limit Tauri permissions |
| Interface becomes crowded | Keep secondary tools hidden until needed |
