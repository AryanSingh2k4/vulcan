# Vulcan Design Reference

Source: a read-only reference design study.
Purpose: extract the parts of a coding-agent desktop UI that make it feel calm, dense, and operational, then translate them into concrete guidance for Vulcan's **Dark Forge** theme (charcoal + ember).

Line references are to the reference codebase at the paths shown. Its `DESIGN.md` is the stated source of truth; numeric theme values live in `packages/ui/src/styles.css`, not in prose docs.

---

## 0. Fast orientation

- Product character: "calm, dense, operational rather than decorative"; long sessions, high information density, readable chat/tool output, keyboard-first, desktop/web parity (`DESIGN.md:26-46`).
- Hard typography rule: all app UI uses the `text-ui-*` scale. Tailwind `text-sm`, `text-xs`, and arbitrary `text-[13px]` are design-system defects outside code/diff/terminal content (`DESIGN.md:12-24`).
- Theme reality: two layers of tokens exist. The root `@theme` block is the neutral/sky fallback, and the shipped light and dark themes sit on top. New UI should be validated against Vulcan Dark and Vulcan Light (`DESIGN.md:61-67`, `styles.css:256-968`).
- Visual signature: near-monochrome surfaces, 0.5px to 1px borders, very few shadows, 28-32px control rows, 12-16px panel padding, a single accent used sparingly, and monospace only for technical data.

---

## 1. Core color tokens (actual values)

### 1.1 Shipped Light / Dark

From `packages/ui/src/styles.css:638-802` (Light) and `:804-968` (Dark). Values are literal hex or rgba in the source unless marked otherwise.

| Role | Token | Light | Dark |
|---|---|---|---|
| Page / app background | `--color-background` | `#f8f8f8` | `#161616` |
| Alternate window background | `--color-background-win-alt` | `#ececee` | `#2b2b2b` |
| Sidebar | `--color-sidebar` | `#f0f0f0` | `#161616` |
| Header / panel structure | `--color-header`, `--color-panel` | `#ffffff` | `#202020` |
| Card | `--color-card` | `#ffffff` | `#2b2b2b` |
| Popover | `--color-popover` | `#ffffff` | `#2b2b2b` |
| Menu | `--color-menu` | `#ffffff` | `#2b2b2b` |
| Menu hover | `--color-menu-hover` | `#f0f0f0` | `#363636` |
| Input | `--color-input` | `#ffffff` | `#2b2b2b` |
| Low surface | `--color-surface` | `rgba(13,13,13,0.03)` | `rgba(255,255,255,0.05)` |
| Surface hover | `--color-surface-hover` | `rgba(13,13,13,0.05)` | `rgba(255,255,255,0.10)` |
| Selected | `--color-selected` | `rgba(13,13,13,0.05)` | `rgba(255,255,255,0.10)` |
| User message bubble | `--color-user-message-bubble` | `rgba(13,13,13,0.05)` | `rgba(255,255,255,0.08)` |
| Border | `--color-border` | `rgba(13,13,13,0.10)` | `rgba(255,255,255,0.10)` |
| Border hover | `--color-border-hover` | `rgba(13,13,13,0.15)` | `rgba(255,255,255,0.15)` |
| Text primary | `--color-foreground` | `neutral-900` | `neutral-100` |
| Text secondary | `--color-foreground-subtle` | `neutral-900` at 70% | `neutral-300` at 60% |
| Text tertiary | `--color-foreground-subtlest` | `neutral-900` at 40% | `neutral-300` at 30% |
| Brand | `--color-brand` | `#000000` | `#ffffff` |
| Accent surface | `--color-accent` | `#ebf4ff` | `#001d3d` |
| Primary / inverse | `--color-primary` / `--color-primary-foreground` | `#000000` / `#ffffff` | `#ffffff` / `#000000` |
| Tag | `--color-tag` | `#e6e6e6` | `#363636` |

### 1.2 Semantic state colors

| Role | Token | Light | Dark |
|---|---|---|---|
| Success | `--color-success` | `#1e8a3e` | `#46bf72` |
| Success surface | `--color-success-surface` | `#eaf7ee` | `rgba(70,191,114,0.16)` |
| Warning | `--color-warning` | `#e07b00` | `#ff8a30` |
| Warning surface | `--color-warning-surface` | warning at 12% | warning at 16% |
| Destructive | `--color-destructive` | `#e03131` | `#ff5c5c` |
| Destructive surface | `--color-destructive-surface` | destructive at 10% | destructive at 16% |
| Diff added | `--color-diff-added` | `#1e8a3e` | `#46bf72` |
| Diff removed | `--color-diff-removed` | `#e03131` | `#ff5c5c` |
| Idle task | `--color-idle-task` | `#9e77ed` | `#7b5ce5` |
| Find highlight | `--color-find-highlight` | `#fff4eb` | `#542500` |
| Find active | `--color-find-highlight-active` | `#ffb26b` | `#ff8a30` |
| Confirmation / waiting | `--color-interaction-confirmation-*` | `#eaf7ee` / `#166b32` | green at 16% / `#87d9a4` |

Notes:
- Diff colors are deliberately separate from success/destructive and must not be substituted (`DESIGN.md:150-152`, `:233-235`).
- All waiting states use one green confirmation treatment: permission, `AskUserQuestion`, and `ExitPlanMode` (`DESIGN.md:156-163`).
- `--color-warning` in Vulcan Dark is `#ff8a30`, an orange. The design treats orange as a *semantic warning/attention* color, not as decoration.

### 1.3 Terminal ANSI and fallback themes

Terminal ANSI (`styles.css:685-700`, `:850-865`), light -> dark: red `#e03131`/`#ff5c5c`, green `#1e8a3e`/`#46bf72`, yellow `#e07b00`/`#ff8a30`, blue `#0b7fff`/`#4099ff`, magenta `#9e77ed`/`#7b5ce5`, cyan `#0aa7a7`/`#42c8c8`. Terminal background equals the page background in both themes; it is not a bolted-on black rectangle.

Fallback non-branded theme (`styles.css:282-458`, `:460-636`): light = `neutral-50` page, `neutral-100` sidebar/header/panel, white card/popover/input, `sky-400` brand, `sky-50` accent, 10% `neutral-950` border. Dark = `neutral-900` page, `neutral-950` sidebar/menu, `neutral-900` header/panel, `neutral-800` card/popover/input, `sky-500` brand, 50% `sky-950` accent. The shipped themes then remove the hue entirely: brand is black in light, white in dark (`styles.css:645`, `:810`).

---

## 2. Typography

### 2.1 Families and stacks

- UI sans: Tailwind's default `font-sans` stack: `ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"`. No branded display face.
- UI mono (`styles.css:259-261`): `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", monospace`.
- Terminal font (`terminal/TerminalSession.tsx:41-42`): `ui-monospace, SFMono-Regular, "SF Mono", Menlo, Monaco, Consolas, "Cascadia Mono", "JetBrains Mono", "MesloLGS NF", "Hack Nerd Font", monospace`.
- Mono is used for paths, commands, identifiers, shortcuts, hashes, model IDs, terminal output, and inline code (`DESIGN.md:267-269`).

### 2.2 The `text-ui-*` scale

One variable drives the whole app: `--ui-font-size: 14px` (`styles.css:94`), scale formulas at `:263-279`, semantics at `DESIGN.md:274-325`.

| Token | Formula | Default | Line-height | Role |
|---|---|---|---|---|
| `text-ui-settings-title-lg` | +16px | 30px | 1.2 | settings page heading, large |
| `text-ui-settings-title` | +10px | 24px | 4/3 | settings page heading |
| `text-ui-xl` | +4px | 18px | default | Markdown h1 |
| `text-ui-lg` | +2px | 16px | default | Markdown h2 |
| `text-ui-base` | base | 14px | default | body, buttons, workspace/section titles, Markdown h3-h6 |
| `text-ui-caption` | -1px | 13px | default | one-step-below-body caption |
| `text-ui-sm` | -2px | 12px | default | secondary copy, helper text, tooltip, inline code |
| `text-ui-xs` | -4px | 10px | default | shortcuts, badges, counters, weak metadata |
| `text-ui-2xs` | -5px | 9px | default | **only** workflow graph axis furniture |

Rules:
- Change only `--ui-font-size`; never mutate root `html` font-size. Icons, spacing, radii must not scale with the font setting (`DESIGN.md:302-305`).
- Code, diff, and terminal keep independent numeric sizes; only surrounding controls use `text-ui-*` (`DESIGN.md:304`).
- `text-mobile-input-safe` is a fixed 16px iOS zoom guard, not a hierarchy token (`styles.css:279`).

### 2.3 Weights and rhythm

Body and controls use `font-normal` at `text-ui-base`; titles, labels, task titles, and tool kinds use `font-medium`; `font-semibold` is reserved for h3/h4 and select headings (`DESIGN.md:320-322`, `:348`). Avoid heavy weights: size plus the three text levels carries hierarchy. Buttons use `text-ui-base/relaxed`; numbers use `tabular-nums` (`components/ui/button.tsx:10`, `TaskListItem.tsx:728`).

---

## 3. Spacing, radius, elevation, sizing

### 3.1 Spacing

Base unit 4px (`DESIGN.md:354-372`): 4px icon-to-text; 8px compact control/inline gaps; 12px dense rows, menu rows, panel padding; 16px standard card/panel and message side padding; 20-24px dialog interiors.

Observed density:
- Sidebar nav: `flex flex-col gap-1 px-2 py-3` (`ProjectSidebarNavigation.tsx:35-38`).
- Sidebar list header: `gap-1 px-2 pb-2`, title `px-2.5` (`ProjectSidebarListHeader.tsx:31-40`).
- Task row: `pl-2.5 pr-1 py-1`, 32px default height (`TaskListItem.tsx:629-637`).
- Composer shell: `gap-3 p-3` (`ChatPromptEditor.tsx:423-424`).
- Chat column: `px-4` (`ai-elements/conversation.tsx:37-39`).
- Terminal panel: `p-3 pb-2`, with `gap-2` between toolbar and viewport (`Terminal.tsx:279-286`).

### 3.2 Radius hierarchy

The rule counts *nested rounded containers*, not component importance (`DESIGN.md:374-434`):
1. First rounded container: `rounded-xl` (12px).
2. Nested: `rounded-lg` -> `rounded-md` -> `rounded-sm` (minimum).
3. Menus: `rounded-lg`; menu items and selected/hover rows: `rounded-md`; nested controls: `rounded-sm`.
4. Dialogs: `rounded-2xl`; only three preview dialogs use `rounded-xl`.
5. `rounded-full` only for deliberate pills/circles.
6. Approved `rounded-2xl` exceptions: main chat input shell, conversation status floating panel, Side Pane full-view floating composer, toast, brand icon backplates (`DESIGN.md:386-397`).

Actual code worth noting:
- `Button` base is `rounded-md`; `size=lg`, `icon-md`, `icon-lg` add `rounded-lg` (`components/ui/button.tsx:10`, `:32-37`). This differs from `DESIGN.md`'s "controls default to rounded-lg", so follow the component code for buttons.
- User bubble: `rounded-xl rounded-tr-xs` — a deliberate notch on the top-right corner (`ConversationUserInputBubble.tsx:28-30`).
- Task row: `rounded-lg`; trailing action buttons: `rounded-sm` (`TaskListItem.tsx:586`, `:630`).
- Permission option row: `rounded-xl`; inner dropdown trigger: `rounded-lg` (`PermissionDialog.tsx:1055-1058`, `:1138-1139`).
- Workspace panels: platform radius variable, 12px on Linux and macOS 26+, 6px on Windows and older macOS (`app-shell/workspaceShellWindowChrome.ts:15-25`).

### 3.3 Elevation

The reference layers with background contrast and borders first, shadow last (`DESIGN.md:574-590`).

| Level | Treatment |
|---|---|
| Base | no shadow; background + border |
| Workspace frame | `shadow-xs`, 0.5px border (`WorkspaceShellLayout.tsx:2647-2648`) |
| Menus / popovers / dialogs | `shadow-md` (`DESIGN.md:582`, `components/ui/popover.tsx:30`) |
| Toast / rare floating card | `shadow-lg` |
| Composer | `--shadow-composer-soft`: `0 0 #0000` by default; Vulcan Light uses `0 1px 3px rgba(0,0,0,.04), 0 6px 18px rgba(0,0,0,.04)` (`styles.css:92`, `:639`) |
| Composer status panel | `--shadow-status-panel: 0 4px 20px rgba(0,0,0,.08)` (`styles.css:93`) |

**Anti-pattern:** border + shadow + gradient on the same surface. Most reference rows have none of the three; the composer has a border and a barely-there shadow; menus add shadow only because they float.

### 3.4 Sizing baselines

From `DESIGN.md:436-455` and `components/ui/button.tsx:27-38`:
- Icons: `size-3` (12), `size-3.5` (14), `size-4` (16, default), `size-5` (20), `size-6` (24).
- Controls: `h-6` (24), `h-7` (28, default), `h-8` (32), `h-9` (36).
- Button sizes: `xs h-5`, `sm h-6`, `default h-7`, `lg h-8`; icon variants `size-5/6/7/8`.
- Task row: 32px (title line 24px + meta line 24px in the two-line timeline variant).
- Status capsule: `h-8`, `rounded-full`, max width `16rem` (`ConversationStatusPanel.tsx:266-267`).
- Terminal tab: `h-7`, max width `9rem` (`terminal/TerminalTabTrigger.tsx:25-31`).
- Comment/status pills in chat: `h-5`.

---

## 4. Workspace layout

### 4.1 Shell structure

`app-shell/WorkspaceShellLayout.tsx` defines:
- Persistent left sidebar with its own scroll region and footer.
- A 4px resize handle (`w-1`) between sidebar and content (`:2551-2558`).
- Main content column: conversation frame on top, terminal frame below (vertical resizable group, conversation `minSize="35%"`) (`:2620-2634`, `:2938-2967`).
- Right Side Pane as a sibling resizable panel with its own tab bar (`:2973`).
- Every frame is an independent surface: `bg-background`, `border-[0.5px]`, radius from `--workspace-panel-radius`, optional `shadow-xs` (`:2631-2653`, `:2941-2955`).

Desktop inset: 4px outer padding (`pr-1 pb-1`), 6px on Windows (`pr-1.5 pb-1.5`) (`:2577`). Collapsed sidebar keeps a 4px sliver (6px on Windows) (`:512`). The 4px gaps are not decorative margins; they are resize affordances.

### 4.2 Sidebar behavior

Constants (`:148-164`):
- Default width: `264px`; minimum: `264px`; maximum: `50%` of the shell.
- Persisted at `localStorage["vulcan:workspace-shell:sidebar-width-px"]`.
- Keyboard resize step: `16px`.
- Auto-collapse threshold for the sidebar: `360px`; Side Pane threshold: `480px`.
- Width clamp: `max(264, min(requested, containerWidth * 0.5))` (`:198-208`).

Interaction:
- Handle is `w-1` (4px), transparent, `cursor-ew-resize`, `touch-none`.
- The visible line is a `2px` pseudo-element (`after:w-0.5`) in `foreground-subtlest/50`; desktop platforms use `--color-resize-handle` (sky) (`:2553`).
- Line appears on hover, focus, drag; inset vertically by panel radius so it does not poke out of rounded corners (`:2553-2555`).
- Sidebar section divider is a 1px `border-border/50` with 12px top padding (`project-sidebar/index.tsx:331-334`).

Sidebar content order:
1. 48px drag region at top (desktop window drag).
2. Navigation block: New Task, Automations, Plugin store, extension nav; `gap-1 px-2 py-3` (`ProjectSidebarNavigation.tsx:35-38`).
3. Task list header with search + view menu (`ProjectSidebarListHeader.tsx`).
4. Scrollable task/project list with edge fade.
5. Footer: profile, usage, theme, locale, settings (`WorkspaceSidebarFooter.tsx`).

### 4.3 Conversation frame

- Header is exactly 48px: `h-12 border-b border-border/50` (`WorkspaceHeader.tsx:166-167`). Draft variant uses a transparent border (`:167`).
- Header is draggable (`[app-region:drag]`) with `p-2`, title left, actions right (`WorkspaceHeader.tsx:182`).
- Conversation body is the only scroll container; the composer is a bottom dock outside it.
- Optional per-pane floating chrome does not consume layout height: pane badge and close button are absolutely positioned at `left-2 top-2` (`v4/ConversationHeader.tsx:42-46`).

### 4.4 Terminal frame

- Bottom terminal is a vertical `ResizablePanel`: `minSize="140px"`, `maxSize="50%"`, `collapsedSize="0px"`, `defaultSize="0px"` (`AnimatedTerminalPanel.tsx:103-116`).
- Only explicit close collapses it; dragging to minimum no longer auto-collapses (`:111-113`).
- Horizontal resize handle is 4px (`h-1`), same 2px line language, inset by panel radius (`:92-97`).
- Terminal content: `flex h-full min-h-0 flex-col gap-2 overflow-hidden bg-background p-3 pb-2` (`Terminal.tsx:279-282`).
- Side Pane terminal variant uses `bg-background p-3` and no second tab strip (`SidePaneTerminalPane.tsx:37`).
- `xterm` native scrollbars are hidden to avoid a second scrollbar inside the panel (`styles.css:994-1006`).

### 4.5 Side Pane

The right pane is an independent resizable panel with its own tab strip. Tabs are `h-7`, start at 156px equal width, shrink evenly to 60px, then let the strip scroll horizontally (`app-shell/SidePaneTabTrigger.tsx:51-53`, `side-pane-full-view/ConversationTab.tsx:25`). Full view promotes the pane to a page: conversation becomes the first tab, the floating composer, drawer, and answer bubble all use `rounded-2xl`, and the minimized state is a deliberate circle (`DESIGN.md:391-392`). The tab bar is a window-drag region; tabs opt out via data attributes (`ConversationTab.tsx:30`).

### 4.6 Responsive / platform

- Desktop-first. Breakpoints change layout, width, visibility, and density, not component meaning (`DESIGN.md:603-631`).
- `compact-web` applies only below 40rem on non-desktop roots, so narrow desktop windows do not accidentally get phone layout (`styles.css:49-57`).
- Sidebar, Side Pane, and terminal each have their own collapse rules; primary actions stay reachable.

---

## 5. Chat patterns

### 5.1 Message column and width

`v4/conversationLayout.ts:1-10`:
- Normal conversation: `w-full max-w-6xl` (72rem / 1152px).
- Centered empty/draft layout: `max-w-2xl` (42rem / 672px).
- Each row is `mx-auto w-full` within that cap (`ConversationTimeline.tsx:2090`, `:2146`).
- Conversation edge inset: `width: min(100%, calc(100cqw - 2 * 16px))`, with a 150ms width transition so the column stays aligned when scrollbars appear (`styles.css:970-986`).
- Message container: `text-ui-base`, `gap-2` (`ai-elements/message.tsx:127-147`).

Result: assistant text is a readable ~1150px max column, while empty states and draft composer narrow to ~672px. This is the single strongest "calm" move in the product: one reading column, generous max width, no per-message card.

### 5.2 User bubble

`ConversationUserInputBubble.tsx:28-30`:
- `rounded-xl rounded-tr-xs border border-border bg-surface px-4 py-3 text-ui-base`.
- `max-w-full`, and `max-w-xl` once the conversation container is at least 624px wide.
- Right-aligned via the parent message component (`ai-elements/message.tsx:131`, `:143-144`).

The bubble is low-contrast: a 5% surface fill plus a normal border. It is not brand-colored, not a saturated primary block, and not a chat-app gradient bubble.

### 5.3 Composer

`prompt-editor/ChatPromptEditor.tsx:423-429`:
- Shell: `rounded-2xl border-[0.5px] border-input-border bg-input p-3`, `flex flex-col gap-3`.
- Hover: `border-input-border-hover`.
- Focus: `focus-within:!border-input-border-focused focus-within:bg-input-focused`.
- Drag-over: brand border plus `ring-1 ring-brand/30`, not a giant glow.
- Vulcan themes set `input-border-focused` to `border-hover`, so focus is a quiet border change, not a blue halo (`styles.css:678`, `:843`).

Inside:
- Editor, then a toolbar row: `flex items-end gap-3`, leading actions left, trailing actions right (`:454-470`).
- Send is a circular button (`rounded-full bg-brand`) with an arrow icon (`:489-498`).
- Layout can collapse to a single inline row for Side Pane full view (`:425`, `:445-456`).
- In draft mode the input surface is wrapped in a card: `rounded-2xl bg-surface shadow-xl/5` (Tailwind `shadow-xl/5` = 5% opacity) (`v4/ConversationComposer.tsx:3102-3111`).
- A wider column can host the composer at full conversation width; the draft/centered layout caps it at `max-w-2xl` (`ConversationComposer.tsx:3022-3025`).

There is no permanent focus glow, no animated border, and no neon. The composer reads as a solid, slightly lifted input tray.

### 5.4 Tool-call rows

Two implementations exist; both are flat.

A. Inline summary rows (`ToolCallBlocks/ToolLayout.tsx:305-357`):
- A collapsible wrapper with no border, no card, no background: `w-full flex flex-col`.
- The summary is one line: icon, kind label, detail, primary text, status, chevron; `gap-2 text-ui-base` (`ToolSummaryRow.tsx:177-244`).
- Kind label is `text-foreground-subtle font-normal`; while running it becomes an animated gradient sweep (`ToolLayout.tsx:143-148`).
- Chevron is `size-4`, hidden at rest (`opacity-0`), revealed on group hover, rotated 90 degrees when open (`ToolSummaryRow.tsx:235-243`).
- Expanded content only adds `pt-2`; no nested card (`ToolLayout.tsx:21-22`, `:347-352`).
- Status word can be underlined-dotted with a tooltip for failure detail; a copy button lives inside the tooltip (`ToolLayout.tsx:241-290`).
- Running progress is a thin `h-1 w-16 rounded-full` bar with a brand fill; indeterminate state is a one-third-width sweep (`ToolCallProgressIndicator.tsx:29-38`).

B. Generic `ai-elements` tool card (`ai-elements/tool.tsx:28-33`, `:88-111`):
- `mb-4 w-full rounded-md border`, header `p-3`, content `p-4`, status badge `rounded-full text-ui-base`.
- This is the fallback language, not the primary one. The design prefers the flat inline row.

Tool status vocabulary: Awaiting Approval, Responded, Running, Pending, Completed, Denied, Error (`ai-elements/tool.tsx:49-67`).

### 5.5 Approval / permission UI

`PermissionDialog.tsx` is not a modal overlay in the conversation; it is a bottom docked card that replaces the composer's visual slot (the composer stays mounted but `display:none` / `aria-hidden`, so drafts survive) (`v4/ConversationComposer.tsx:3005-3021`, `PermissionDialog.tsx:892-901`).

Card:
- `w-full rounded-2xl border border-border bg-popover shadow-xs`, `overflow-hidden`.
- Inner `flex flex-col gap-3 p-3`.
- Title row: `text-ui-base font-medium text-foreground-subtle` + origin badge (`:917-921`).
- Reason: `text-ui-base leading-5 text-foreground` (`:927`).
- Option rows: `flex w-full items-center gap-3 rounded-xl px-3 py-2`, focus-visible gets `bg-selected` (`:1055-1058`, `:1111-1112`).
- Each option has a leading icon, a `text-ui-base font-medium` label, and `text-ui-base leading-4 text-foreground-subtle` description.
- Footer: `flex items-center justify-between gap-2 px-1`, info text left, confirm button right (`:1265-1282`). Confirm is `bg-brand text-foreground-inverse`.
- Feedback textarea is bounded to ~5 lines (`max-h-[5lh]`), borderless until focus (`:1250-1252`).
- Tall-window layout pins options and footer, with exactly one scroll region; short windows use a single whole-card scroll (`:883-915`).

Waiting state in task rows and inline badges:
- `h-5 rounded-full bg-interaction-confirmation-surface px-2 text-ui-sm font-medium` (`TaskInteractionBadge.tsx:162-166`).
- A countdown fill uses `bg-interaction-ask-fill` and scaleX, not a new color (`:139-146`).
- Permission and user-question badges intentionally share one green treatment (`DESIGN.md:156-163`).

### 5.6 Message actions and status

Assistant text is full-width; actions are ghost `icon-sm` buttons in a `gap-1` row with tooltips (`ai-elements/message.tsx:154-191`). A change-summary card or plan/todo panel may follow a turn; those are the only card-like elements in the stream.

---

## 6. Task, goal, progress, change-list, and terminal patterns

### 6.1 Sidebar task row

`TaskListItem.tsx:599-668`:
- `<li>` is the interactive row; `flex cursor-pointer gap-2 rounded-lg pl-2.5 pr-1 py-1`.
- Default row is 32px tall; timeline variant uses `items-start py-1.5` and a two-line body (`:632-636`).
- Active: `bg-selected`; hover: `bg-surface-hover` (`:637`).
- **No dividers between rows.** The comment explicitly says dividers looked like black lines in the dark sidebar; whitespace plus rounded row states carry hierarchy (`:640-642`).
- Leading slot is `size-4` (16px), holding one of: 6px destructive dot, 7px unread dot (`bg-icon-blue`), 14-16px spinner, pin icon, or nothing (`:644-683`).
- Metadata line is `h-6 text-ui-base text-foreground-subtle`, with title truncation and relative time (`:728`).
- Badges are `h-5 rounded-full bg-success/14 px-2 text-ui-sm` or warning-surface for disconnected remote (`:452-455`, `:723`, `:841`).
- Hover replaces metadata with actions (pin/archive), keeping the title stable; touch uses a fixed action layout (`:438-441`).

### 6.2 Goal banner

One line: `flex items-center gap-2 border-b bg-surface px-3 py-1.5 text-ui-sm`; label in `foreground-subtle`, truncating objective, status + iteration as a bordered capsule. A goal is chrome, never a hero card (`v4/ConversationGoalBanner.tsx:16-32`).

### 6.3 Progress capsules

`v4/ConversationStatusPanel.tsx:251-277`:
- `h-8 rounded-full border-[0.5px] border-input-border bg-input backdrop-blur-md pl-2 pr-2.5 text-ui-base shadow-(--shadow-composer-soft)`.
- Grid columns protect the icon and numeric slots; label truncates.
- Secondary value is `text-ui-sm text-foreground-subtle tabular-nums`.
- Warning/destructive tone only changes text color (`:274-275`), never the whole capsule fill.
- Multiple statuses sit in a row above the composer, not scattered around the page.

### 6.4 Todo / plan panel

`TodoPanel.tsx:23-41`, `:82-158`:
- Collapsible card, but stripped to a header: `gap-0 rounded-none border-0 bg-popover py-0`.
- Header `px-4 py-3`; collapsed shows current step plus `completed/total` in `font-mono text-ui-base text-foreground-subtlest`.
- Open shows `ListTodo` icon, title, count, and a chevron button.
- Expanded rows: `rounded-xl px-3 py-2`, `gap-3`, icon + title.
- Completed rows are hidden entirely when expanded, not just struck through (`:65-67`).
- Status: pending = subtlest, in-progress = foreground + animated gradient while streaming, completed = subtlest + line-through (`:23-41`).
- In-progress row indicator is a spinner; pending is a hollow circle; completed is a check (`ai-elements/queue.tsx:61-96`).

### 6.5 Change summary and diff

Inline turn summary (`MessageChangeSummaryPanel.tsx:101-139`):
- Card: `rounded-xl border border-border bg-card shadow-none`.
- Header row is exactly 40px (`h-10`), `px-2`, whole row hover `bg-hover`.
- Chevron `size-3.5` in `foreground-subtlest`; title `text-ui-base font-medium`; totals `+N` / `-N` in `diff-added` / `diff-removed`.
- Expanded content is a file list, each file row opening a diff or preview.
- Undo/rewind is a separate trailing button, so it cannot be triggered by the row toggle (`:116-119`).

Git change card (`GitPaneChangeCard.tsx:84-125`):
- Sticky file header: `h-8 w-full px-3`, `bg-background`, hover `bg-surface-hover`, backdrop blur.
- File name `text-ui-base text-foreground`, path `text-ui-base text-foreground-subtlest`.
- Right side: `+N` in `text-diff-added`, `-N` in `text-diff-removed` with 8px gap, then a chevron.
- Expanded content is the actual diff, not a colored summary.
- Diff viewer: unified, bar indicators, 12px mono default, word-level diff, background equals `--color-background` (`components/ui/diff-viewer.tsx:61-100`).

### 6.6 Terminal

- Toolbar and tabs share one 28px line (`Terminal.tsx:288-345`).
- Title `text-ui-base font-medium`; shell label `text-ui-base text-foreground-subtle`.
- Tabs: `h-7`, `rounded-lg`, active `bg-selected text-foreground`, inactive `text-foreground-subtle`; close button only appears on hover/focus for inactive tabs (`TerminalTabTrigger.tsx:25-48`).
- New/close are `icon-md` ghost buttons (`Terminal.tsx:320-344`).
- Terminal viewport is flush with the panel, no nested card. `font-mono`, padding comes from the panel (`p-3`).
- Sessions are kept alive per workspace; hidden workspaces are not unmounted, PTYs survive (`Terminal.tsx:67-82`). This is an operational expectation, not just a visual one.

### 6.7 Queue

Queue rows: `flex flex-col gap-1 rounded-md px-3 py-1 text-ui-base hover:bg-muted`; 16px status icons (spinner when in progress, green check when done); the panel sits directly above the composer with a negative margin (`ai-elements/queue.tsx:46-96`, `ConversationComposer.tsx:3099-3100`).

---

## 7. Why the reference feels calm, dense, and operational

1. **One hierarchy axis: value, not hue.** Most of the UI is neutral. Text primary/secondary/tertiary does the work that other products do with colored badges and cards (`DESIGN.md:238-249`, `:320-322`). Accent appears on the send button, focus border, active selection, and live progress, not on every section.
2. **Surfaces are quiet and few.** Background -> card/panel -> popover/menu is a deliberate ladder. Vulcan Dark uses `#161616`, `#202020`, `#2b2b2b`; each step is small (`styles.css:807-843`). Large soft shadows are rare (`DESIGN.md:574-590`).
3. **Borders are hairlines.** 0.5px on frames and composer, 1px on cards/dialogs, 10% white/black. Borders describe edges; they do not decorate.
4. **Density is consistent.** 28px controls, 32px task rows, 40px summary headers, 48px workspace header, 12/16px padding. The same rhythm repeats in sidebar, chat, terminal, and dialogs.
5. **Chat is a document, not a feed of cards.** Assistant text is full-width; only user input gets a bubble; tool calls are inline rows; changes and plans are the only inline cards.
6. **Technical content is monospaced and unadorned.** Paths, commands, counts, durations, and terminal output use mono with `tabular-nums`. No decorative mono for headings.
7. **Motion explains state.** 150-300ms, mostly opacity/transform. Streaming reveal is 300ms ease-out; block entrance 260ms; turn navigator 180ms; indeterminate progress 1.2s. No springs, no bouncing, no parallax (`styles.css:1083-1122`, `:1187-1217`).
8. **Operational continuity is designed in.** Drafts survive approval cards; terminal sessions survive workspace switches; task rows show running/unread/error at a glance; composer status capsules aggregate background work instead of spawning toasts.
9. **Empty states are restrained.** A title, one sentence, and a composer. No illustration wall, no feature grid, no oversized hero in the working view.
10. **Color is semantic.** Success/warning/destructive/diff each have a dedicated token. Orange means warning in Vulcan Dark; it is never used "because it looks nice" (`DESIGN.md:137-154`).

The overall effect: the interface recedes, the work stays legible for hours, and color only appears when something is actionable or changing.

---

## 8. Eight concrete recommendations for Vulcan "Dark Forge"

### 1. Build a warm charcoal ladder, not a black canvas

Proposed Dark Forge starter values (hex is intentional; keep them in one theme block):

| Role | Value |
|---|---|
| App background | `#121110` |
| Sidebar | `#161513` |
| Header / panel | `#1a1816` |
| Card | `#201d1a` |
| Popover / menu | `#24201c` |
| Input | `#1c1917` |
| Raised / hover surface | `#2a2520` |
| Text primary | `#ece7df` |
| Text secondary | `#ece7df` at 62% |
| Text tertiary | `#ece7df` at 34% |
| Border | `rgba(236,231,223,0.09)` |
| Border hover | `rgba(236,231,223,0.16)` |
| Selected | `rgba(255,122,24,0.10)` plus a 2px ember rail |

Copy: the reference's small surface steps and low-contrast borders. Avoid: pure `#000`, pure `#fff`, and large jumps between surfaces. Dark Forge should read as forged metal, not a void.

### 2. Make ember a single semantic accent, not a theme wash

Proposed accent ramp:
- Ember base: `#ff7a18`
- Ember bright (hover/live text): `#ffa45c`
- Ember deep (pressed/active border): `#c2410c`
- Ember surface: `rgba(255,122,24,0.12)`
- Ember border: `rgba(255,122,24,0.40)`
- On-ember foreground: `#1b0f05` (near-black, ~7:1 on `#ff7a18`)

Use ember only for: send button, active task rail/dot, focus ring, running sweep, approve action, primary CTA. Keep warning amber (`#e8a33d`), destructive muted red (`#e5645a`), success sage (`#5fae7f`), so ember remains unambiguous.

Avoid: ember page backgrounds, ember body text, ember diff lines, ember on every icon. The reference brand is monochrome (`#fff` in dark) and its warning is orange; that discipline is why its single accent reads as important.

### 3. Keep the reference type scale and refuse display typography

Copy the exact 14px base and 4-step scale: 18 / 16 / 14 / 13 / 12 / 10. Use `font-normal` for body, `font-medium` for labels and titles, `font-semibold` only for major headings. Mono for paths, commands, counts, and terminal.

Avoid: 15px or 16px body, `text-sm` defaults, uppercase letter-spaced headings everywhere, a display serif for branding inside the workspace. A "forge" identity should come from color, material, and spacing, not from a fantasy typeface.

### 4. Preserve 32px rows and 28px controls

Copy: 264px sidebar, 32px task rows, 28px buttons, 40px change-summary header, 48px workspace header, 12/16px panel padding, 8px list gaps. Use 4px resize gaps.

Avoid: 44-48px list rows, 20px card padding everywhere, giant empty-state blocks inside the working view. Density is the product. If a row grows, it should be because it carries a second line of real data (timeline/workflow), not because of padding.

### 5. Treat the composer as a solid tray, not a glowing portal

Copy: `rounded-2xl` (16px), 1px border, `#1c1917` fill, 12px padding, 12px gap between editor and toolbar, focus border ember at ~45% with a 3px ember ring at ~15%. Draft width 672px, conversation width up to 1152px. Send button 28-32px circle in ember with near-black arrow.

Avoid: permanent outer glow, animated gradient borders, glass blur over chat content, a composer that floats with a large drop shadow. The reference composer is quiet at rest and only changes border/background on focus (`ChatPromptEditor.tsx:423-429`).

### 6. Flatten tool calls; reserve cards for decisions

Copy: one-line inline tool summary (16px icon, 8px gaps, kind label in secondary text, status right, chevron on hover), expanded content as plain indented blocks. Running state: ember sweep on the kind label plus a 64px thin progress bar. Completed: muted sage check. Approval: a docked `rounded-2xl` card with `p-3`, option rows `rounded-xl px-3 py-2`, ember approve button, ghost deny.

Avoid: a bordered card per tool call, nested cards inside expanded output, rainbow status badges, modal permission dialogs that hide the conversation. The reference tool row has no chrome until you open it (`ToolLayout.tsx:305-357`).

### 7. Keep diffs and terminal data-first; never ember-wash them

Copy: 40px change-summary header with `+N` / `-N` right-aligned; muted sage `#5fae7f` for additions and muted red `#e5645a` for removals; terminal background `#0e0d0c` one step darker than the panel, 12-13px mono, 20-22px line height, thin scrollbar. ANSI palette warm-shifted but still distinguishable: red `#e06c62`, green `#6fbf8f`, yellow `#e0a34a`, blue `#6f9fd8`, magenta `#b58ad6`, cyan `#63bfc4`.

Avoid: ember additions/removals, neon ANSI, card-in-card terminal chrome, a separate black terminal rectangle with a hard border. The reference terminal shares the page background and only the content is mono (`Terminal.tsx:279-282`).

### 8. Make motion fast and texture almost invisible

Copy: 120-180ms ease-out for hover/focus, 200-260ms for panel/dock transitions, 300ms ease-out for streaming text opacity, 1.2s for indeterminate progress. Animate opacity and transform only. Use `prefers-reduced-motion` fallbacks.

For "forge" atmosphere, allow one soft radial ember glow (6-8% opacity, 400-600px) behind the welcome/empty state only. Keep it out of the conversation, tool output, diff, and terminal. Avoid grain overlays on working surfaces, parallax, logo shimmer, and perpetual animated gradients. The reference's only recurring decorative motion is the streaming sweep, and it is tied to live work (`styles.css:1083-1104`, `:1187-1250`).

---

## 9. Copy / avoid and file map

**Copy:** monochrome surface ladder with hairline borders; 14px `text-ui-*` scale; 28/32px controls and rows; one reading column; full-width assistant text and one low-contrast user bubble; flat inline tool rows; docked approval card; status capsules; compact change/plan cards; mono + `tabular-nums`; 4px resize gaps and persistent terminal sessions; frame `shadow-xs`, menus `shadow-md`, toast `shadow-lg`.

**Avoid:** hue-led brand fills, gradients as default language, glassmorphism on working surfaces; marketing spacing; 48px rows; card-per-message/tool; border + shadow + gradient on one surface; pill-shaped everything; ember for diff/success/warning/body at once; permanent focus glow, animated borders, springy motion.

**Primary files:** `DESIGN.md`; `packages/ui/src/styles.css`; `app-shell/WorkspaceShellLayout.tsx` + `workspaceShellWindowChrome.ts`; `v4/conversationLayout.ts`, `ConversationTimeline.tsx`, `ConversationUserInputBubble.tsx`; `prompt-editor/ChatPromptEditor.tsx` + `v4/ConversationComposer.tsx`; `ToolCallBlocks/ToolLayout.tsx` + `ToolSummaryRow.tsx`; `PermissionDialog.tsx`; `TaskListItem.tsx` + `TaskInteractionBadge.tsx`; `TodoPanel.tsx` + `v4/ConversationStatusPanel.tsx`; `MessageChangeSummaryPanel.tsx` + `GitPaneChangeCard.tsx`; `Terminal.tsx` + `terminal/TerminalTabTrigger.tsx`; `components/ui/button.tsx`, `popover.tsx`, `tabs.tsx`.