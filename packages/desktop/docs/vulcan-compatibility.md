# Vulcan desktop compatibility checklist

Use this checklist when integrating an OpenCode release. The upstream version and source commit live in `.vulcan/upstream`. Inspect the candidate's changed commands, session events, model options, permission rules and settings before resolving conflicts. Preserve the upstream handlers when moving a control. Add new controls to the list below when they ship.

| Area | Expected behavior after an update |
| --- | --- |
| Startup | Open an existing Vulcan profile without a Vulcan login. Verify project lists, history and saved preferences. The stock OpenCode profile stays separate. |
| Connections | Confirm free model discovery, provider credentials, MCP sign-in and remote server selection through OpenCode. |
| Commands | Check the palette, slash commands, file mentions, shortcuts, model variants, agent selection, custom agents and plugin entries. |
| Navigation | Exercise project groups, pins, search, drafts, background sessions, narrow windows, sidebar resize and the compact session shortcuts. Check back and forward. |
| Timeline | Check streaming text, available reasoning, tools, errors, queued prompts, images, compaction, permission cards, questions and retries. Verify prompt jumps after a revert, fork or history load. |
| Overview | Collapse each section, change width and restart. Open Review, terminal, files and browser where supported. Confirm actual diffs, subagent navigation and current todos. |
| Editing | Check paste, drag and drop, drafts, stop, send and queue. After switching sessions, dictation must never write to the wrong editor. |
| Voice | Try Windows default and communications inputs, English Pulse Pro, Coding and opt-in Live. Cancel before upload in nonstreaming modes. Check network retry, interrupted draft recovery and Hex fallback. |
| Usage | Verify scope and model filters, missing counters, compaction totals, cost, CSV and chart values against recorded usage. Never present TTL estimates as provider guarantees. |
| Accessibility | Check keyboard focus, high contrast, reduced motion, light and dark themes, long labels and Windows scaling. |
| Performance | Compare startup, idle memory, long-session scrolling and streaming frame times on the same hardware with the previous release. Check that idle dictation has no open microphone or speech connection. |
| Distribution | Verify side-by-side install, protocol handler, app version, backend version and update channel. |

The checklist documents release coverage to verify. It does not certify a particular build.
