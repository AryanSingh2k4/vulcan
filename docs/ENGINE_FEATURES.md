# Engine features wired into Vulcan

Vulcan talks to its private OpenCode 2.5.1 engine through
`@opencode/client`. This page lists which engine capabilities the desktop UI
actually uses, so it is clear what is real and what is not available.

| Feature | Engine API | Where in Vulcan |
| --- | --- | --- |
| Sessions | `session.list/create/get/remove/update/fork/compact` | Sidebar tasks, header menu, composer |
| Prompts & interruption | `session.prompt`, `session.interrupt` | Composer, stop button |
| Slash commands | `command.list`, `session.command` | Composer slash menu, Settings → Commands |
| Agents | `agent.list`, `session.switchAgent` | Composer agent picker, Settings → Subagents |
| Models | `model.list`, `session.switchModel` | Model picker, command palette, Settings → Model settings |
| Streaming events | `event.subscribe` (`session.text.*`, `session.reasoning.*`, `session.tool.*`, `session.status`, `session.execution.*`, `session.idle`, `session.renamed`, `session.deleted`) | Chat transcript, reasoning blocks, tool cards, task status, Needs-you |
| Plan / todos | `todowrite`/`todo`/`plan` tool inputs and reloaded messages | Inline chat plan card, side-pane Plan/Tasks |
| Permissions | `permission.asked/replied`, `permission.reply` | Approval cards, Needs-you, composer permission chip |
| Questions / forms | `form.created/replied/cancelled`, `session.form.list/reply/cancel` | Needs-you question forms |
| Session diffs | `session.diff` | Changes panel |
| Review comments | local SQLite/localStorage (`review_comments`) | Changes panel |
| Git actions | `git` CLI via Rust (`git_commit`, `git_revert_file`, `git_stage_file`, `git_unstage_file`) plus `workspace_git_info` | Changes panel, header branch chip |
| Worktrees | `worktree.list/create/remove`, `project.list` | Sidebar New worktree dialog, Settings → Worktrees |
| Files | engine HTTP file read, `experimental.file.write` | Files panel, file viewer edit/save |
| Terminal | `pty.create` + WebSocket | Keep-alive terminal panel and tabs |
| MCP servers | `mcp.list`, `experimental.mcp.add/remove/connect/disconnect` | Settings → MCP Servers, Browser Use (Playwright MCP) |
| Skills | `skill.list` | Settings → Skills |
| Plugins | `plugin.list/check/update` | Settings → Plugins, Launcher |
| Automations | `experimental.automation.list/create/pause/resume/run/delete` | Settings → Automations |
| Usage stats | `experimental.session.stats` | Settings → Usage stats |
| Engine config | `config.get/shells/update` | Settings → General (terminal shell) |
| Desktop notifications | `tauri-plugin-notification` | Needs-you events while a task is in the background |

## Not available from the engine in this build

These ZCode surfaces have no engine endpoint or runtime in Vulcan and are shown
as read-only explanations in Settings (never as fake controls):

- Computer Use / desktop automation helper
- Remote devices and data sync (requires a Vulcan source server)
- Workspace search scope editor (the engine applies its own ignore rules)
- Personalization / custom instructions editor
- Memory
- Hooks editor
- Archive management and Share links

## Local-only state

Approval posture (`vulcan:access-mode`), theme, UI font size, selected model,
review comments, dismissed needs, and the workspace folder are stored on the
user's machine. Session history, diffs, worktrees, usage statistics, and all
agent activity remain owned by the private engine.
