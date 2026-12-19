# Engine features wired into Vulcan

Vulcan talks to its private OpenCode 2.5.1 engine through
`@opencode/client` plus a few local desktop bridge commands. This page lists
which engine capabilities the desktop UI actually uses, so it is clear what is
real and where it lives.

| Feature | Engine API | Where in Vulcan |
| --- | --- | --- |
| Sessions | `session.list/create/get/remove/update/fork/compact` | Sidebar tasks, header menu, composer |
| Prompts & interruption | `session.prompt`, `session.interrupt` | Composer, stop button |
| Attachments | `session.prompt` with `files` (`file://` URIs) | Composer attach button and message chips |
| Prompt delivery / inbox | `session.inbox.list/cancel/update`, `delivery: steer \| queue` | Composer delivery control, chat inbox panel |
| Context usage | `experimental.session.contextUsage/contextRaw` | Context meter and breakdown panel above the composer |
| Session instructions | `experimental.session.instructions.entry.list/put/remove` | Adapter ready for future sessions surfaces |
| Session export / import / move | `experimental.session.export/import`, `session.move` | Task actions menu (export/import JSON, move to folder) |
| Slash commands | `command.list`, `session.command` | Composer slash menu, Settings → Commands |
| Agents | `agent.list/get`, `session.switchAgent` | Composer agent picker, Settings → Subagents |
| Models | `model.list/default`, `session.switchModel` | Model picker, command palette, Settings → Model settings |
| Streaming events | `event.subscribe` (`session.text.*`, `session.reasoning.*`, `session.tool.*`, `session.status`, `session.execution.*`, `session.idle`, `session.renamed`, `session.deleted`, `session.inbox.*`, `session.usage.*`, `filesystem.changed`, `worktree.updated`, …) | Chat transcript, reasoning blocks, tool cards, task status, Needs-you, Settings refresh, Jobs, Context usage |
| Plan / todos | `todowrite`/`todo`/`plan` tool inputs and reloaded messages | Inline chat plan card, side-pane Plan/Tasks |
| Permissions | `permission.asked/replied`, `permission.reply`, `permission.saved.list/update/remove`, `permission.request.list` | Approval cards, Needs-you, composer permission chip, Settings → Permissions |
| Questions / forms | `form.created/replied/cancelled`, `session.form.list/reply/cancel` | Needs-you question forms |
| Session diffs | `session.diff` | Changes panel |
| Review comments | local SQLite/localStorage (`review_comments`) | Changes panel |
| Git actions | `git` CLI via Rust (`git_commit`, `git_revert_file`, `git_stage_file`, `git_unstage_file`) plus `workspace_git_info` | Changes panel, header branch chip |
| Branches | `vcs.get/base/branch.list/init` plus Rust `git_checkout_branch`, `git_create_branch` | Header branch switcher (switch, create, init repo) |
| Worktrees | `worktree.list/create/remove`, `project.list` | Sidebar New worktree dialog, Settings → Worktrees |
| Files | engine HTTP file read, `experimental.file.write` | Files panel, file viewer edit/save |
| Terminal | `pty.create` + WebSocket | Keep-alive terminal panel and tabs |
| Background jobs | `experimental.job.list/cancel`, `shell.output/remove` | Workbench → Jobs tab |
| Providers & credentials | `provider.list/get`, `model.default`, `credential.list/create/update/activate/remove` | Settings → Providers |
| Integrations | `integration.list/get`, `integration.connect.key/external`, `integration.oauth.*`, `integration.command.*` | Settings → Providers |
| MCP servers | `mcp.list`, `experimental.mcp.add/remove/connect/disconnect` | Settings → MCP Servers, Browser Use (Playwright MCP) |
| Skills | `skill.list` | Settings → Skills |
| Plugins | `plugin.list/check/update` | Settings → Plugins, Launcher |
| Automations | `experimental.automation.list/create/pause/resume/run/delete` | Settings → Automations |
| Usage stats & limits | `experimental.session.stats`, `experimental.usage.limits` | Settings → Usage stats |
| Environment secrets | `experimental.secret.list/set/remove`, `experimental.config.update` (`env_secrets`) | Settings → Secrets |
| Web search | `websearch.providers/query` | Settings → Web search |
| Project metadata | `project.list/update` | Settings → Project Management |
| Engine info | `server.info`, `location.get`, `experimental.flag.get`, `experimental.migration.v1.status` | Settings → General |
| Engine config | `config.get/shells/update` | Settings → General (terminal shell), Settings → Subagents |
| Desktop notifications | `tauri-plugin-notification` | Needs-you events while a task is in the background |
| Local file dialogs | Rust `read_text_file`, `write_text_file` | Session export/import JSON files |
| About | Tauri `app_version` + engine info | Settings → About (the only app UI surface naming OpenCode as the base engine) |

## Removed placeholder screens

These reference surfaces have no engine endpoint and were removed from the
frontend instead of being shown as read-only placeholders:

- Computer Use / desktop automation helper
- Remote devices and Data sync (requires a Vulcan source server)
- Workspace Search Scope editor (the engine applies its own ignore rules)
- Personalization / custom instructions editor
- Behavior and tools (replaced by the real engine-backed **Permissions** page)
- Memory
- Hooks editor
- Archive management and Share links

## Local-only state

Approval posture (`vulcan:access-mode`), theme (Vulcan Dark / Vulcan Light), UI
font size, selected model, review comments, dismissed needs, and the workspace
folder are stored on the user's machine. Folder selection lives only on the
new-chat screen. Session history, diffs, worktrees, usage statistics, providers,
credentials, secrets, permission rules and all agent activity remain owned by
the private engine. Visible app copy and engine-provided display labels keep the
base engine name out of the UI except in Settings → About.

## Engine events bus

The store owns the single `event.subscribe` stream and forwards every engine
event to a lightweight renderer fan-out (`src/lib/engine/eventBus.ts`,
`useEngineEvents`). Feature views subscribe to the events they care about
(`experimental.job.updated`, `session.inbox.*`, `session.usage.*`,
`permission.*`, `env_secret.updated`, `credential.updated`,
`integration.updated`, `provider.updated`, `vcs.branch.updated`, …) so they
refresh from real engine state without polling.
