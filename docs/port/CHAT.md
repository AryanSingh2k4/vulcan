# ZCode conversation rendering — replication spec (Tauri + React)

Source of truth: `C:\Users\aryan\Desktop\Vulcan-reference\ZCode\packages\ui\src` (ZCode "v4" chat surface).
Everything below is transcribed from the shipping code, not from design intent. Class strings are Tailwind v4
utilities copied verbatim; numbers in parentheses are the computed values at the default UI font size
(`--ui-font-size: 14px`, `--spacing: 4px`, `1rem = 16px`).

References use `file:line` of the reference tree.

---

## 0. Component map (what renders what)

```
v4/V4WorkspaceChatArea.tsx        workbench split host (panes + dividers); no chat visuals itself
v4/V4ChatPane.tsx                 provider wrapper -> SessionPane (single pane)
v4/SessionPane.tsx                pane shell: header, timeline, queue, composer, interaction dialogs
  v4/ConversationHeader.tsx       sr-only title + optional floating workspace badge / close button (zero height)
  v4/ConversationTimeline.tsx     virtualized scroller, sticky composer dock, jump-to-bottom, turn rail
    v4/ConversationTurnGroup.tsx  one "turn" (user bubble + assistant work + actions)
      v4/ConversationTurnRow.tsx  -> v4/ConversationRowView.tsx per-row dispatcher
        v4/ConversationUserInputBubble.tsx  (bubble shell)
          v4/ConversationUserInputBody.tsx  (collapse >120px)
          v4/ConversationUserInputContent.tsx (mentions/chips)
          v4/ConversationUserInputEpilogue.tsx (collapsed engine tail)
        components/ai-elements/message.tsx  (MessageResponse = markdown; MessageActions/Action)
        components/ai-elements/reasoning.tsx (collapsible "Thought" block)
        ToolCallBlocks.tsx -> ToolCallBlocks/renderers/* (tool cards)
        components/ai-elements/markdown-*.tsx (lists, blockquote, tables)
        components/ai-elements/code-block.tsx (fenced code)
  v4/ConversationQueuePanel.tsx   queued-message panel above the composer
  v4/ConversationStatusPanel.tsx  composer status capsules (activity/goal/plan/git/…)
  v4/ConversationDraftEmptyState.tsx  logo + greeting
  v4/ConversationDraftSuggestedPrompts.tsx  suggestion chips
  v4/V4InteractionDialogs.tsx -> PermissionDialog.tsx / ElicitationDialog.tsx / V4UserInputDialog.tsx
```

Row kinds (`ConversationRowView`, `v4/ConversationRowView.tsx:2056+`): `userInput`, `assistantText`, `reasoning`,
`turnHeader`, `timelineMarker`, `toolCall`, `subagent`, `artifact`, `unreadable`.

Turn grouping: the timeline virtualizes **whole turns**, not rows (`v4/conversationTurnRenderUnits.ts`), so one
virtual item = one `<section data-turn-id>`.

---

## 1. Conversation scroll container geometry

### 1.1 DOM chain and widths

`SessionPane` root (`v4/SessionPane.tsx:6973`):

```
relative flex h-full min-h-0 flex-col
```

Conversation container (`v4/SessionPane.tsx:7002`) — this is the container-query root:

```
@container/conversation relative flex min-h-0 flex-1 flex-col
```

Timeline root (`v4/ConversationTimeline.tsx:1964`):

```
relative flex min-h-0 flex-1 flex-col
```

Scroller (`v4/ConversationTimeline.tsx:2025`, `data-testid="v4-timeline"`, `data-v4-timeline-scroll="true"`):

```
min-h-0 flex-1 overflow-x-hidden overflow-y-auto
[scrollbar-gutter:stable_both-edges]
[--markdown-table-layout-left-inset:16px] [--markdown-table-layout-right-inset:16px]
max-md:[--markdown-table-layout-left-inset:8px] max-md:[--markdown-table-layout-right-inset:8px]
```
plus, when NOT floating dock / NOT centered draft, on desktop platforms:

```
platform-mac-desktop:[--v4-message-inline-padding:0px]
platform-windows-desktop:[--v4-message-inline-padding:0px]
platform-linux-desktop:[--v4-message-inline-padding:0px]
```
plus, when the turn rail is visible (>=2 user queries and container >=800px):
`@min-[800px]/conversation:[--markdown-table-layout-left-inset:48px]`
Floating dock: `mb-[calc(var(--v4-floating-composer-dock-height,0px)+12px)] pb-4`.
Background scroll lock: `!overflow-y-hidden`.

Content wrapper inside the scroller (`v4/ConversationTimeline.tsx:2043-2064`):

```
flex min-h-full flex-col
v4-conversation-inset            (only when not centered draft and not floating dock)
@min-[800px]/conversation:mx-6 @min-[800px]/conversation:[--conversation-inset:48px]   (rail visible)
style={{ overflowAnchor: "none" }}
```
Centered draft variants:
```
flex min-h-full flex-col items-center px-2 before:block before:min-h-[52px] before:w-full before:shrink
before:basis-[29dvh] before:content-[''] after:block after:min-h-4 after:w-full after:flex-1 after:content-['']
```
or (compact/remote) `flex min-h-full flex-col items-center justify-center gap-4 px-2`.

`.v4-conversation-inset` (`packages/ui/src/styles.css:971-986`), desktop platform classes only:

```css
@property --conversation-inset { syntax: "<length>"; inherits: false; initial-value: 16px; }

:is(.platform-mac-desktop, .platform-windows-desktop, .platform-linux-desktop) .v4-conversation-inset {
  width: min(100%, calc(100cqw - 2 * var(--conversation-inset, 16px)));
  margin-inline: auto;
}
@media (prefers-reduced-motion: no-preference) { /* --conversation-inset 150ms ease-out */ }
```

Message layer (`v4/ConversationTimeline.tsx:2077-2081`): `relative w-full flex-1`
with `data-v4-timeline-message-layer="true"`.

**Reading column** — every content column uses the same width class
(`v4/conversationLayout.ts:1-11`):

| state | class | computed |
|---|---|---|
| normal conversation | `w-full max-w-6xl` | min(100%, **1152px**) |
| centered draft/empty layout | `max-w-2xl` | **672px** |

There is **no 720px / 760px column** in v4. The "narrow reading column" impression comes from
`max-w-6xl` (1152px) minus the 48px rail inset and the centred `mx-auto`; on a 1440px window the column is
1152px wide. If your port targets a narrower look, 760px is a *new* decision, not a port.

Effective text width on a wide window:
`min(scrollViewport - 2*inset, 1152) - 0` on desktop (turn padding var is 0 on mac/win/linux desktop),
or `- 32px` (16px/side) at container <768px, `- 48px` (24px/side) at `@md/conversation` (>=768px) on web.

### 1.2 Padding / rhythm (exact)

Turn `<section>` (`v4/ConversationTurnGroup.tsx:1493-1497`):

```
relative mx-auto flex w-full flex-col gap-5
px-[var(--v4-message-inline-padding,16px)] @md/conversation:px-[var(--v4-message-inline-padding,24px)]
pb-5
pt-14          (default; `pt-0` when the turn has no user bubble: workflow notification card or workflow launch)
```

Numbers: horizontal 0 (desktop) / 16px / 24px; **top 56px** (`pt-14`); **bottom 20px** (`pb-5`);
gap between blocks in a turn **20px** (`gap-5`).

Inner work list:
- assistant work items container: `flex flex-col gap-1` (4px) — `v4/ConversationTurnGroup.tsx:311`
- work segment (history wrapper): `history-message flex flex-col [&>*+*:not([data-slot='collapsible-content'])]:mt-5` (20px siblings)
- assistant turn hover group: `group/assistant-turn flex w-full flex-col gap-5`
- turn flow: `flex flex-col gap-5 [&>[data-zcode-chat-loading-slot]:not(:first-child)]:-mt-2`
- collapsed history content: `-mx-1 -mb-1 px-1 pb-1` with inner `pt-5`
- pending steer rows: `flex flex-col gap-5 px-[var(--v4-message-inline-padding,8px)] pt-5`

Virtual rows are absolutely positioned (`absolute left-0 top-0 w-full`, `transform: translateY(start - headerSlotHeight)`)
inside a `relative mx-auto w-full shrink-0` + width class div whose inline height is the virtualizer total
(`v4/ConversationTimeline.tsx:2095-2134`).

### 1.3 Scroll behaviour

Implementation: `@tanstack/react-virtual` + custom "following" state machine.

- Virtualization unit = whole turn. `ROW_OVERSCAN = 2` (`ConversationTimeline.tsx:117`).
- Row height estimate: cached measured height, else `scrollRef.clientHeight` (one screen), floor
  `DEFAULT_ROW_HEIGHT_ESTIMATE_PX = 72` (`v4/timelineRowHeightCache.ts:11`).
- Measure: `ResizeObserver` → `virtualizer.resizeItem`; a whole turn can remeasure many times while streaming.
- Last **running** turn is rendered outside the virtualizer as the "live tail"
  (`data-v4-live-tail="true"`), so it is never unmounted mid-stream.
- Bottom following:
  - `BOTTOM_ANCHOR_EPSILON_PX = 48` — "at bottom" means `distanceToBottom <= 48px` (`v4/timelineScrollAnchor.ts:13`).
  - Only `source === "user"` scroll events recompute following; layout/programmatic scrolls keep it
    (`resolveFollowingAfterScroll`).
  - User scroll intent is tracked on wheel / touchstart+move / keydown (PageUp/PageDown/Home/End, arrows) /
    pointerdown on the scroller itself, TTL **1200ms** (`USER_SCROLL_INTENT_TTL_MS`).
  - Layout-driven scroll is guarded for **250ms** (`LAYOUT_SCROLL_GUARD_MS`) so measurement churn is not
    mistaken for a user scroll.
  - Sticking is done with `element.scrollTop = element.scrollHeight` (instant; smooth would be read as "away").
  - Content width changes pause stick-to-bottom and settle after **120ms**
    (`CONTENT_WIDTH_RESIZE_SETTLE_MS`).
- Prepend (older history) keeps the reading anchor: `scrollTop += delta totalSize` before paint; anchor is the
  virtualizer item under the viewport top.
- Auto-prefetch older rows when `scrollTop <= max(64, 2 * viewportHeight)` (`historyPrefetchTriggerPx`,
  `LOAD_OLDER_PREFETCH_VIEWPORTS = 2`).
- Per-session scroll memory: saved `{scrollTop, scrollHeight, clientHeight, wasPinnedToBottom, updatedAt}`;
  restored on session switch (tolerance `1px`, 2 rAF correction passes, user interaction wins).
- `overflow-anchor: none` on the content subtree (native scroll anchoring disabled).
- Empty rows: if a draft is centred, `scrollToBottom()` sets `scrollTop = 0` instead of the bottom.

`data-*` observability on the scroller: `data-row-count`, `data-window-row-count`, `data-render-unit-count`,
`data-total-row-count`, `data-following`, `data-loading-older`, `data-v4-timeline-scroll-locked`.

### 1.4 Jump-to-bottom button (`ConversationBackToBottomButton`, `ConversationTimeline.tsx:146-184`)

Visible iff `!following && renderUnitCount > 0` (`shouldShowBackToBottom`).

```
Button size="icon" variant="outline"
rounded-full border-[0.5px] border-input-border bg-input bg-clip-border backdrop-blur-md
shadow-(--shadow-composer-soft)
```
28x28 px (`size-7`), icon `ArrowDownIcon` 16px. While a turn is running it adds a rotating conic ring drawn by a
masked `::after`:

```
after:pointer-events-none after:absolute after:-inset-[0.75px] after:rounded-full after:p-px after:content-['']
after:bg-[conic-gradient(transparent_0deg,transparent_90deg,var(--color-resize-handle)_360deg)]
after:[mask-image:linear-gradient(#fff_0_0),linear-gradient(#fff_0_0)]
after:[mask-clip:content-box,border-box] after:[mask-composite:exclude]
motion-safe:after:animate-[spin_1s_linear_infinite]
```

Positioning:
- inside the sticky dock (normal case): `pointer-events-auto absolute bottom-full left-1/2 z-30 mb-4 -translate-x-1/2`
  → 16px above the composer.
- timeline without a dock: `absolute bottom-3 left-1/2 -translate-x-1/2` → 12px above the scroll bottom.
- `aria-label` / `title` = `chat.scrollToBottom` ("Scroll to bottom").

### 1.5 Sticky composer dock

`v4/ConversationTimeline.tsx:2179-2232`:

```
pointer-events-none z-20 flex w-full justify-center
sticky bottom-0 pb-4                       (normal)
[anchor-scope:--conversation-composer] ... after:[background:linear-gradient(to_bottom,transparent,var(--color-background)_calc(100%_-_16px_-_var(--radius-2xl,16px)))]
absolute inset-x-0 bottom-0                (floating presentation)
mt-3 shrink-0 / shrink-0                   (centred draft variants)
```
Inner: `pointer-events-auto relative z-10 w-full shrink-0` + width class + `px-2 platform-*-desktop:px-0`.

---

### 1.6 `use-stick-to-bottom` (present in the repo, NOT used by the v4 chat)

Dependency: `use-stick-to-bottom ^1.1.3` (`packages/ui/package.json:97`), used only by the generic
`components/ai-elements/conversation.tsx` primitive:

```
Conversation        = <StickToBottom class="relative flex-1 overflow-y-hidden"
                      initial="instant" resize="instant" role="log">
ConversationContent = <StickToBottom.Content class="w-full shrink-0 px-4">
ConversationScrollButton = Button size="icon" variant="outline"
                      class="absolute bottom-4 left-[50%] translate-x-[-50%] rounded-full"
                      visible only when !isAtBottom, calls scrollToBottom("instant")
ConversationEmptyState / ConversationDownload (markdown export)
```

The shipping v4 conversation does **not** mount this primitive. `ConversationTimeline` owns scrolling itself
(`v4/timelineScrollAnchor.ts` + `@tanstack/react-virtual`) because stick-to-bottom cannot coordinate virtual row
measurement, prepend anchoring, and the 48px following epsilon. Port the v4 state machine, not the primitive.

---

## 2. User message presentation

Entry: `SingleUserInputRowView` (`v4/ConversationRowView.tsx:1166-1338`).

### 2.1 Alignment / row shell

```
RowShell: group/user-row flex flex-col items-end
```
Right-aligned column (`items-end`), full width of the reading column. Nothing else is added by the shell.

### 2.2 Bubble (`v4/ConversationUserInputBubble.tsx:28-31`)

```
flex max-w-full flex-col gap-2
rounded-xl rounded-tr-xs            (12px, top-right 2px — the "tail" corner)
border border-border
bg-surface
px-4 py-3                           (16px / 12px)
text-ui-base text-foreground        (14px)
@min-[624px]/conversation:max-w-xl  (max 576px once the container is >=624px)
```
`data-v4-user-input-bubble="true"`. Bubble is omitted when there is no visible text **and** no epilogue.

Body (`v4/ConversationUserInputBody.tsx`):
- wrapper `relative min-w-0 flex-1`, content `min-w-0 overflow-hidden whitespace-pre-wrap break-words
  transition-[max-height] duration-300 ease-out motion-reduce:transition-none`
- collapsed max height **120px** (`COLLAPSED_USER_INPUT_CONTENT_MAX_HEIGHT_PX`);
  while collapsed and overflowing it gets a bottom fade mask
  `[mask-image:linear-gradient(to_bottom,black_0%,black_70%,transparent_100%)]`
- expand/collapse pill: `Button size="sm" variant="outline"` `rounded-full bg-background shadow-sm backdrop-blur-sm`,
  chevron 16px, centred on the bubble bottom when collapsed (`absolute inset-x-0 bottom-0 mx-auto`) and
  full-width `pt-2` when expanded.

Rich text: text is **plain text with inline chips**, not markdown (`ConversationUserInputContent.tsx`).
Mentions (`/goal`, `@file`, skills, sessions, plugins, subagents, elements) render as chips:
`mx-0.5 max-w-full` + `PROMPT_MENTION_BASE_CLASS_NAME` + `text-ui-base leading-[inherit]` + variant colour;
icons are 16px (`size-4`).

Epilogue (engine-appended text, e.g. subagent instructions): collapsed disclosure at bubble bottom,
`flex min-w-0 flex-col gap-1`; trigger `flex items-center gap-1 self-start rounded-md text-ui-xs text-foreground-subtlest`;
body `pre max-h-60 overflow-auto whitespace-pre-wrap break-words font-mono text-ui-sm text-foreground-subtle`.

### 2.3 Attachments (above the bubble)

Container (`ConversationRowView.tsx:1184-1189`):
```
mb-2 flex max-w-xl flex-col items-end gap-2      (576px cap, 8px gap, right aligned)
```
- media row: `flex max-w-full flex-wrap justify-end gap-2`
- image/video thumbnail: `relative size-20 overflow-hidden rounded-xl bg-surface p-0`
  + `after:absolute after:inset-0 after:rounded-xl after:border after:border-border` (80x80, 12px radius)
  (edit-mode thumbnails: `size-12 rounded-lg`)
- non-media file pill: `rounded-full border-0 bg-surface px-3 py-1.5 hover:bg-surface-hover`;
  inside: file icon 16px + `truncate text-ui-base font-medium text-foreground`, `max-w-40` (160px)
- context chips share the same flex row: code comments, web elements, pptx refs, conversation quotes,
  plugin-UI contexts (`contentAlign="end"`).

### 2.4 Actions / edit / copy / timestamp

Under the bubble (`ConversationRowView.tsx:1302-1336`) — `MessageActions` = `flex items-center gap-1`, `mt-1`,
hidden until row hover on desktop:

```
opacity-0 transition-opacity group-hover/user-row:opacity-100 focus-within:opacity-100
```
(remote/compact: `opacity-100`)

Buttons are `MessageAction` = `Button variant="ghost" size="icon-sm"` → **24x24**, 12px icons:
- copy (`CopyIcon`), 1200ms check-mark confirmation, `text-success`
- edit (`PencilIcon`) only when `onEdit && row.entityId`; opens composer edit mode (does **not** edit inline)
- while editing in composer, an inline hint button replaces edit:
  `mt-1 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-ui-sm text-foreground-subtle hover:bg-hover`

**User messages show no timestamp.** (Timestamps exist only on assistant turns, §3.5.)

Optional above/below lines (all `text-ui-sm text-foreground-subtlest`, right aligned `mt-1 text-right`):
scheduled-task origin (`Clock` 14px + "Sent by scheduled task"), cross-session source, gen-UI source,
plugin source, pending steer status.

---

## 3. Assistant message (no bubble)

`AssistantTextRowView` (`v4/ConversationRowView.tsx:1657-1735`).

```
RowShell: group/assistant-row                     (no background, no border, no radius)
  <div data-conversation-selectable="true" class="w-full text-ui-base">
    <MessageResponse …/>                          (markdown; see below)
```
Body text is directly on the page background — there is **no bubble**, no avatar, no name label.

### 3.1 Markdown container (`components/ai-elements/message.tsx:2034-2038`)

```
size-full text-ui-base leading-[1.75] tracking-wide
[&>*:first-child]:mt-0 [&>*:last-child]:mb-0
```
= 14px / **24.5px** line-height / `letter-spacing: 0.025em`. Fallback (render error) adds
`whitespace-pre-wrap break-words` and renders raw text.

Rendering engine: `streamdown` (`mode: "streaming"` while `row.state === "streaming"`, `"static"` when complete),
`parseIncompleteMarkdown={streaming}`, `animated={false}`, plugins `{ cjk, code, math, mermaid }`,
custom `components` map, custom `remark`/`rehype` plugins, `linkSafety: { enabled: false }`,
`controls` disabled, per-message key so theme/session changes remount.

### 3.2 Headings (`message.tsx:461-468`)

| tag | class | size at 14px |
|---|---|---|
| h1 | `mt-6 mb-4 text-ui-xl font-semibold` | 18px |
| h2 | `mt-6 mb-4 text-ui-lg font-semibold` | 16px |
| h3 | `mt-6 mb-4 text-ui-base font-semibold` | 14px semibold |
| h4 | `mt-6 mb-4 text-ui-base font-semibold` | 14px semibold |
| h5 | `mt-6 mb-4 text-ui-base font-medium` | 14px medium |
| h6 | `mt-6 mb-4 text-ui-base font-normal` | 14px normal |

25px top margin, 16px bottom. No colour override (inherits `text-foreground`). `data-streamdown="heading-N"`.
`strong` → `font-medium` (not bold).

### 3.3 Paragraphs / lists / quotes / rules

- Paragraphs: Streamdown defaults; block spacing comes from the markdown stylesheet already present in
  `streamdown` (roughly `my-4`); first/last child margins are zeroed by the container.
- Unordered list (`markdown-list.tsx:18-27`):
  `my-3 list-outside list-disc space-y-1.5 pl-5 marker:text-foreground-subtlest [&_ul]:my-1.5 [&_ol]:my-1.5`
- Ordered list (`:39-49`): `my-3 list-inside list-decimal space-y-1.5 pl-0 marker:text-foreground-subtlest`
  (list-inside on purpose: 3-digit markers would clip under `overflow-hidden` ancestors)
- List item: `pl-1 [&>p]:my-0 [&>p]:inline`
- Blockquote (`markdown-blockquote.tsx:13-17`):
  `my-4 border-border border-l-2 pl-3 text-foreground-subtle [&_p]:my-0 [&_p+p]:mt-2`
- Horizontal rule: Streamdown default (`hr`), rendered as a 1px `border-border` rule.
- Links: `wrap-anywhere text-ui-base font-medium text-icon-blue no-underline decoration-dotted underline-offset-4 hover:underline`
  (`messageLinkClassName`). File links: inline-flex, baseline-aligned, `gap-1`, same colours, optional file icon.
  External links are intercepted by the host (`onOpenExternalUrl`), never navigated in-app.

### 3.4 Tables (`components/ai-elements/markdown-table.tsx`)

Wrapper: `my-0 flex min-w-0 flex-col gap-2` with a right-aligned toolbar
(`flex items-center justify-end gap-1`, ghost 28px buttons, 14px icons: copy, download CSV, fullscreen, scroll-mode).
Frame: `group/markdown-table-frame relative w-full`; inner card
`relative w-full overflow-hidden rounded-xl border border-border`; scroller
`!scrollbar-hide w-full overflow-x-auto overflow-y-visible`.

```
table:  w-max min-w-full border-separate border-spacing-0 text-ui-base
thead:  (no class)
tr:     transition-colors last:[&>td]:border-b-0 hover:bg-hover/20
th:     border-border border-b px-3 py-2 text-left font-normal text-foreground-subtlest
        min-w-16 max-w-md whitespace-normal break-words
td:     border-border border-b px-3 py-2 text-foreground align-top
        min-w-16 max-w-md whitespace-normal break-words
```
Edge shadows (6px/24px wide, inset 12px blur) appear on overflow; a custom virtual horizontal scrollbar
(`h-3.5` track `bg-foreground/3`, thumb `h-3 bg-foreground/20`, hover `/40`) sticks to the viewport bottom.
Fullscreen dialog: `max-h-[calc(100vh-2rem)] w-max ... rounded-2xl p-4` with the table inside
`rounded-xl border border-border bg-background`.

### 3.5 Code blocks (`components/ai-elements/code-block.tsx`, message.tsx:2209-2252)

Fenced code → `MessageMarkdownCodeBlock` with `className="my-4 border border-border bg-card"`, header passed as
`<CodeBlockHeader className="pl-3 pr-2 pt-2" language={lang} showWrapButton={!forceCodeWrap} />`.

- Container: `group relative w-full overflow-hidden rounded-xl bg-background text-foreground`,
  inline `contain-intrinsic-size: auto 200px; content-visibility: auto`, `data-language`.
- Header: `flex items-center justify-between gap-3 px-3 py-2 text-ui-base text-muted-foreground`
  + `pl-3 pr-2 pt-2`.
  - Left: file-type icon (16px) + language label `font-mono truncate lowercase select-none` (default label `text`).
  - Right (`-my-1 -mr-1 flex items-center gap-1`): wrap-toggle button (skipped when `forceCodeWrap`), or Mermaid
    preview button for mermaid fences, then copy button. Ghost `size="icon-md"` buttons (28x28) with 14px icons (`size-3.5`); wrap button gets
    `bg-muted` when active; copy shows a check for ~2s.
- Body: `p-2 pt-0 pb-3`; code rendered by Shiki; font size from settings, default **12px**
  (`DEFAULT_CODE_PREVIEW_SETTINGS.fontSizePx`); no line numbers by default; wrapping off by default.
- Syntax highlighting is disabled while the message is streaming (`enableSyntaxHighlighting={!renderStreaming}`),
  Mermaid rendering likewise deferred until complete.
- There is **no collapse/expand** for code blocks; long code is simply tall (Mermaid has a preview dialog).
- Inline code: `rounded-md bg-markdown-inline-code/50 mx-0.5 px-1.5 py-0.5 font-mono text-ui-sm` (12px).

### 3.6 Images

`img` → `MarkdownImage` (`markdown-image.tsx`): block images render inside a `p`-replacement
(`MarkdownImageParagraph`) so they participate in block rhythm; loaded through the session attachment reader
(blob URL / custom protocol) with click-to-open preview, alt text, and max-width constrained to the column.
Data/remote URLs are rewritten through `rewriteMarkdownArtifactImageSources`.

### 3.7 Assistant actions and timestamp

Turn-tail toolbar (rendered once per turn, after file summary), `ConversationAssistantTextActions`:

```
MessageActions  className="flex items-center gap-1 mt-1
  opacity-0 transition-opacity group-hover/assistant-turn:opacity-100 focus-within:opacity-100
  has-[[data-bot-group-delivery]]:opacity-100"
```
Buttons (24px ghost, 12px icons): copy (whole-turn text), thumbs-up, thumbs-down (filled tint
`!bg-success/10` / `!bg-warning/10` plus a burst animation), fork (`TrendingUpDownIcon`), hook details,
bot-group delivery. Then the **timestamp**:

```
<span class="select-none text-ui-sm text-foreground-subtlest">{timeLabel}</span>
```
`formatMessageTimeLabel` (`v4/messageTimeLabel.ts`): same day → `HH:mm`; yesterday → "Yesterday HH:mm";
same year → `M/D HH:mm`; otherwise `Y/M/D HH:mm`; 12-hour locales drop the leading zero. Rendered only when
the turn is complete and the toolbar is eligible.

`ConversationHookDetailsAction` and `ConnectedBotGroupDeliveryAction` extend the same row.

---
## 4. Reasoning block ("Thought")

`ReasoningRowView` (`v4/ConversationRowView.tsx:1739-1772`) → `components/ai-elements/reasoning.tsx`.

Always **collapsed by default** (both streaming and complete); no auto-expand. Auto-collapses once on the
streaming→complete boundary unless the user has toggled it.

Shell: `Collapsible className="not-prose min-w-0 flex flex-col w-full"`.

### 4.1 Collapsed header (`ReasoningTrigger`, reasoning.tsx:319-420)

```
summary-hover-text group/reasoning inline-flex max-w-full min-w-0 items-center gap-2 self-start
text-ui-base transition-colors
```
Contents (default branch):
1. `BrainIcon` — `size-4 shrink-0 text-foreground-subtle group-hover/reasoning:text-foreground`
   (static; deliberately **not** a spinner).
2. Label span `shrink-0 whitespace-nowrap`, text:
   - streaming & collapsed → `Thinking` with `animated-gradient-text animated-gradient-text-foreground font-normal text-foreground-subtle` (shimmer sweep)
   - complete, no duration → `Thought` (`font-normal text-foreground-subtle`) + ` a few seconds` (`text-foreground-subtlest`)
   - complete, with duration → `Thought` + `N seconds` (`text-foreground-subtlest`)
3. Streaming one-line tail summary (only while streaming & collapsed): last non-empty line of the reasoning text,
   `min-w-0 flex-1 overflow-hidden whitespace-nowrap text-foreground-subtlest`; auto-scrolled to its right end,
   with a horizontal fade mask when overflowing:
   `linear-gradient(to right, transparent 0, black 16px, black calc(100% - 16px), transparent 100%)`.
   `QueuedSummaryContent` rolls the line when the last line changes.
4. Chevron `ChevronRightIcon` `size-4 shrink-0 text-foreground-subtlest`; `opacity-0` until
   `group-hover/reasoning`, `rotate-90 opacity-100` when open.

A reasoning row with empty text while streaming renders nothing.

### 4.2 Expanded body (`ReasoningContent`, reasoning.tsx:441-479)

```
CollapsibleContent (Radix height animation)
  <div class="pt-3">
    <div class="max-h-60 space-y-2 overflow-auto text-ui-base text-foreground-subtlest
                ml-2 border-border border-l pl-3.5"      (variant="default")
         data-reasoning-scroll-mask=… style=mask…>
      <div class="min-w-0 whitespace-pre-wrap break-words text-foreground-subtlest">
        {raw reasoning text}
      </div>
```
Numbers: top padding **12px**, max height **240px** (`max-h-60`), left rule 2px with **8px** offset and
**14px** text inset. Body is **plain text with preserved newlines** (not markdown) — deliberate: reasoning can be
very long and stream constantly. Scroll has a top/bottom fade mask (`useBottomFollowingScroll`) and auto-follows
the bottom while the user has not scrolled up. Children are unmounted **300ms** after collapse
(`REASONING_CONTENT_COLLAPSE_UNMOUNT_DELAY_MS`) so the Radix height animation has content to measure.

`variant="nested"` (inside a tool/summary group) drops the left rule and indent.

### 4.3 Shimmer ("animated gradient text")

`animated-gradient-text` (`styles.css:1033-1080`):

```css
display: inline-block;
background: linear-gradient(90deg,
  var(--animated-gradient-text-strong) 0%, var(--animated-gradient-text-strong) 34%,
  var(--animated-gradient-text-soft) 50%,
  var(--animated-gradient-text-strong) 66%, var(--animated-gradient-text-strong) 100%);
background-size: 300% 100%; background-clip: text; color: transparent;
-webkit-text-fill-color: transparent;
animation: gradient-flow 4s linear infinite;
will-change: background-position; transform: translateZ(0); backface-visibility: hidden;
```
`--animated-gradient-text-strong: var(--color-foreground)` (light theme default `rgba(10,10,10,1)`),
`--animated-gradient-text-soft: rgba(10,10,10,0.22)`; variant `-subtle` swaps strong to `--color-foreground-subtle`;
`.highspeed-animated-gradient-text` swaps both to the purple icon colour. Keyframes: `100% 0 → 0% 0 → 0% 0`.
Reduced motion: animation removed (`motion-reduce:animate-none!` at call sites).

---

## 5. Tool call block

Composition: `ToolCallBlocks.tsx` (wrapper) → renderer by tool identity (`resolveRenderer.ts`) → `ToolLayout`
(summary row + collapsible body) → renderer-specific content.

Wrapper (`ToolCallBlocks.tsx:299-310`): `<div class="w-full" data-tool-call-id data-tool-name data-status>`.

### 5.1 Container / summary row (`ToolLayout.tsx` + `ToolSummaryRow.tsx`)

```
Collapsible: w-full flex flex-col
Trigger:     summary-hover-text group/tool-summary inline-flex max-w-full cursor-pointer items-center gap-2
             self-start text-left text-ui-base transition-colors
             focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused
```
There is **no card background, border, or radius** in collapsed state — a tool call is a single text line inside
the assistant flow (gap between items is 4px; whole work list is 20px from the text).

Row anatomy, left → right, all separated by `gap-2` (8px):

1. **Icon slot**: `showIcon ? <span class="shrink-0 text-foreground-subtle
   [&_svg]:text-foreground-subtle group-hover/tool-summary:text-foreground
   group-hover/tool-summary:[&_svg]:text-foreground">` — icon is `size-4 shrink-0` (16px), static (no spinner).
   Typical icons: `SquareTerminalIcon` (execute), `PencilIcon` (edit), `WrenchIcon` (fallback/MCP), per-tool icons
   for read/search/agent/todo/web.
2. **Kind label**: `tool-summary-kind-label font-normal whitespace-nowrap shrink-0` +
   `text-foreground-subtle` when idle, or
   `animated-gradient-text animated-gradient-text-foreground` while running (shimmer).
   Copy is the past/present-tense verb: "Ran"/"Running", "Edited"/"Editing", "Wrote"/"Writing", "Read", "Searched", …
3. **Optional kind detail** (e.g. agent name): `min-w-0 shrink-0`.
4. **Optional source chip** (subagent provenance): `shrink-0 rounded border border-border bg-background-alt
   px-1.5 py-0.5 text-ui-xs leading-none text-foreground-subtlest`.
5. **Primary text** (file chip / command / title): `tool-summary-content min-w-0 flex max-w-full items-center
   gap-2 font-normal text-foreground-subtle`; file chips are `inline-flex min-w-0 max-w-full items-center gap-1.5
   text-foreground hover:underline` with a 16px file icon and a truncated leaf name (tooltip = full path;
   multiple files comma-joined with `mx-1 text-foreground-subtlest`).
6. **Secondary text**: usually the bash command — `<code class="truncate font-sans text-foreground-subtlest">`.
7. **Diff count**: `inline-flex items-center gap-1 whitespace-nowrap font-mono leading-none tabular-nums`;
   added `text-diff-added` (`+N`), removed `text-diff-removed` (`-N`); numbers flip-animate once on mount.
8. **Status**: a **word, not a dot** (`chat.toolCall.status.*`: Pending / Running / Completed / Failed / Denied /
   Stopped). Shown only when `showStatusLabel` is set (agent, MCP, session-control, task tools) or on failure
   (`showFailureStatus`). Failure word gets
   `whitespace-nowrap underline decoration-dotted underline-offset-2 cursor-help` and a tooltip (max-w-96) with
   `line-clamp-3` error text plus a copy button (check icon for 1.5s).
   Optional `statusIndicator` = inline 14px icon (`XIcon` failed / `SquareIcon` stopped) wrapped
   `inline-flex shrink-0 items-center gap-1.5`.
   MCP tools can add a progress bar instead: `·` + `h-1 w-16 rounded-full bg-surface-hover` track with
   `bg-brand` fill (determinate `transition-[width] duration-200`) or `tool-call-progress-indeterminate`
   sweep (1.2s ease-in-out, left -33%→100%), then `text-ui-sm text-foreground-subtle` message.
9. **Chevron**: `ChevronRightIcon size-4 shrink-0 text-foreground-subtlest opacity-0
   transition-transform transition-opacity duration-200 ease-out will-change-transform
   group-hover/tool-summary:opacity-100`; `rotate-90 opacity-100` when expanded, forced `opacity-100` when
   `forceOpen`.

Summary text can roll (`QueuedSummaryContent`) when the primary/secondary text changes; enabled only while
collapsed.

### 5.2 Expand / collapse mechanics

`Collapsible` + `CollapsibleContent`; open state persisted per `toolId` in a module-level `Map`
(`toolLayoutOpenState`) so virtualization remounts keep the user's choice.
- `canToggle` false → static line, no chevron.
- `autoOpen` → opens once (edit/read), then user-controlled.
- `autoCollapseOnComplete` → collapses once on running→complete (agent rows).
- Body: `CollapsibleContent class="text-popover-foreground outline-none"` with inner
  `<div class="pt-2">` → **8px** between summary and detail.
- On collapse, children stay mounted **300ms** (`TOOL_CONTENT_COLLAPSE_UNMOUNT_DELAY_MS`) so the Radix height
  animation can measure; unmount happens after.
- `forceOpen` renders the body without animation (`text-popover-foreground outline-none pt-2`).
- `summaryAction` (agent rows) turns the row into a click target that opens a side tab instead of expanding, so
  there is no body at all.

### 5.3 Args / result rendering (generic)

`ToolCallBody.tsx`:
- inline preview (text/image/plan) first,
- then `ToolInput` (only if `displayModel.showInput`),
- then `ToolOutput` (only if `displayModel.showOutput`),
- then `kind` (`text-ui-base text-muted-foreground`) when `showKind`.

`ToolInput` (`components/ai-elements/tool.tsx:117-126`):
```
space-y-2 overflow-hidden
<h4 class="font-medium text-muted-foreground text-ui-base uppercase tracking-wide">Parameters
<div class="max-h-60 overflow-auto rounded-md bg-muted/50"><CodeBlock language="json"/></div>
```
`ToolOutput` (`:133-169`): same heading (`Result` / `Error`), container
`max-h-60 overflow-auto rounded-md text-ui-base [&_table]:w-full` with
`bg-destructive/10 text-destructive` on error (error text only, `whitespace-pre-wrap p-3`) or
`bg-muted/50 text-foreground` on success (string → code block, object → JSON code block).

Fallback tool card (`renderers/fallback.tsx`) detail body:
`min-w-0 space-y-3 rounded-xl border border-border bg-surface/40 p-3`, with key/value `<dl>` grid
`grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-x-3 gap-y-1.5` and `whitespace-pre-wrap [overflow-wrap:anywhere]`.

Markdown preview inside a tool (`ToolCallBody` inline text, markdown): 
`max-h-60 overflow-auto rounded-xl border border-border bg-muted/15 px-3 py-3`.
Plan result card: `space-y-3 rounded-xl border border-outline/60 bg-muted/15 p-3`; plan file path chip
`rounded-md bg-muted/70 px-2 py-1 font-mono text-on-surface`.

### 5.4 Terminal output (`renderers/execute.tsx`, `ExecuteCommand.tsx`, `ExecuteOutput.tsx`)

Detail card: `space-y-3 mb-2 rounded-xl border border-border bg-panel px-4 py-3` (12px radius, 16/12px padding).

Command block:
```
grid grid-cols-[1ch_minmax(0,1fr)] gap-x-2 gap-y-1 font-mono
scroll area: col-span-2 -mr-3 pr-3 min-w-0 leading-5
             max-h-[3lh] overflow-hidden     (collapsed)
             max-h-[10lh] overflow-y-auto    (expanded)
prompt:  <span class="shrink-0 text-foreground-subtle">$</span>
command: <pre class="min-w-0 flex-1 whitespace-pre-wrap break-words">
toggle:  Button variant="link" size="default"
         col-start-2 justify-self-start border-0 px-0 font-sans text-ui-sm font-normal text-foreground-subtle
         + ChevronDownIcon size-3 (rotate-180 when expanded)
```
Command height = 3 lines collapsed / 10 lines expanded (`lh` = code line-height 20px).

Output:
```
ScrollFadeViewport (fade masks top/bottom)
class="min-w-0 max-w-full max-h-[5lh] flex-none overflow-auto leading-5"   (100px max)
<pre class="whitespace-pre-wrap break-words font-mono text-ui-base leading-5 text-foreground-subtle">
```
Auto-scrolls to bottom while streaming; if the user scrolls up it freezes the text (`frozen`) until they return to
within 8px of the bottom. Empty completed run shows `No output` (`font-mono text-ui-base text-foreground-subtle`).

### 5.5 Diff preview (edit / write, `renderers/edit.tsx`, `EditInlineDiffContent.tsx`)

- Multi-file: `ml-2 space-y-2 border-border border-l pl-3.5` wrapper, one nested `ToolLayout` per file with
  `showIcon={false}`; the parent summary's primary text becomes "N files" when expanded.
- Single file: `space-y-3` with `EditInlineDiffContent` (patch source) above the generic input/output body.
- Diff counts per file and summed on the parent (see 5.1 #7); hidden while expanded for multi-file.
- Failure: `effectiveStatusLabel = Failed`, status word carries the dotted-underline tooltip with the error.
- File chips are clickable → opens the code viewer/diff tab (`type: "patch"` with `path` + `patch`).

### 5.6 Long/snapshot fields

`ToolSnapshotFieldNotice`: `flex flex-col gap-2 rounded-xl border border-border/70 bg-muted/40 px-3 py-2
text-ui-base text-foreground-subtle sm:flex-row sm:items-center sm:justify-between` + secondary button
`h-7 px-2 text-ui-base` ("Load full output", spinner while loading, retry on failure).

### 5.7 Error state

- Status word `Failed` (`text` inherits `text-destructive`? No — the word stays `text-foreground-subtle`; the
  failure is expressed by the dotted underline + tooltip, not a colour change) with copy-error button.
- Tool output error block: `bg-destructive/10 text-destructive`.
- Agent rows add `XIcon` as `statusIndicator`.
- Cards never auto-expand on failure; keep the same expand rules as success.

---
## 6. Approval / permission cards and "waiting for you"

### 6.1 Where they live

`V4InteractionDialogs` (`v4/V4InteractionDialogs.tsx`) renders into the **bottom dock slot** — i.e. where the
composer normally is — for the first pending interaction of kind `permission` | `userInput` | `pluginInstall`.
While one exists, the composer stays mounted but invisible:

```
aria-hidden={true} style={{display:"none"}}
```
(`v4/ConversationComposer.tsx:3020-3021`), so drafts and editor state survive.

`ChatLoading` is suppressed when an interaction is blocking (`chatLoadingBlockedByInteraction`), so the timeline
never shows "Working…" behind a permission card.

### 6.2 Permission card (`PermissionDialog.tsx:892-1290`)

Outer: `w-full shrink-0 relative z-1`
Card: `w-full rounded-2xl border border-border bg-popover shadow-xs overflow-hidden`
(16px radius via `rounded-2xl`, popover surface, hairline border, extra-small shadow).
Inner: `flex flex-col gap-3 p-3` (12px padding, 12px gap).
Body: `space-y-4`.

Header row: `flex flex-wrap items-center gap-2`
- title `text-ui-base font-medium leading-tight text-foreground-subtle` — `Permission required`
- `InteractionRequestOriginBadge` (subagent/actor origin chip)

Reason line: `text-ui-base leading-5 text-foreground` (the tool's human reason / command preview).

Mode-switch placeholder (when the allow option will switch permission mode):
```
flex items-center gap-2 text-ui-base text-foreground
<LoaderCircle class="size-4 shrink-0 animate-spin text-foreground-subtle">
<span class="animated-gradient-text font-medium">Implementation plan</span>   (i18n id `chat.permission.switchMode.placeholder`)
```

Permission block: `PermissionBlock` renders the tool preview via the normal tool renderer inside
`ToolPresentationCapabilitiesProvider` (so an execute approval shows the same command card, an edit approval shows
the diff, etc.).

Options (Radix-less `role="listbox"`, `space-y-1`):
- option row: `flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left outline-none transition-colors
  focus-visible:bg-selected` + `bg-selected` when selected else `hover:bg-hover` (12px radius, 12/8px padding)
- index badge: `w-5 shrink-0 text-ui-base font-medium self-center` — `text-foreground` selected,
  `text-foreground-subtlest` otherwise, text `1.` `2.` `3.`
- label `text-ui-base font-medium text-foreground`; description `text-ui-base leading-4 text-foreground-subtle`
  (`Allow once` / `Always allow in this project` / `Deny`, localised)
- optional rule-scope chips for "always allow" options
- keyboard: Arrow Up / Arrow Down (and Tab / Shift+Tab) move, 1-3 jump to an option, Enter confirm, Esc cancel; focus stays inside the card while it is open.

Feedback row (the "No, and tell the model what to do instead" option):
```
flex w-full cursor-text items-center gap-3 rounded-xl px-3 py-2 transition-colors
(bg-selected selected / hover:bg-hover)
index badge w-5 ... self-start
Textarea  h-auto !min-h-5 max-h-[5lh] overflow-y-auto rounded-none border-transparent bg-transparent
          !px-0 !py-0 font-medium shadow-none
```
max 5 lines, then internal scroll.

Error line: `shrink-0 text-ui-base text-destructive`.

Footer: `flex shrink-0 items-center justify-between gap-2 px-1`
- hint: `flex gap-2 text-ui-base items-center text-foreground-subtle` + `Info` 16px + `chat.permission.keyboardHint` = "Use Tab / arrow keys to choose, then press Enter to confirm"
- confirm: `Button size="lg"` `h-8 rounded-lg px-2.5` `bg-brand text-foreground-inverse hover:bg-brand/80`,
  disabled while responding.

While responding, the card stays mounted, options are disabled, and a spinner replaces nothing visually — the
button just disables. A failed command shows `chat.permission.responseFailed` (or the committed-mode retry text).

### 6.3 Elicitation / question card (`ElicitationDialog.tsx`)

Same dock slot. Structure mirrors the permission card (popover card, 12px padding, numbered options, footer confirm)
with per-question progress (`currentQuestionIndex`), form drafts, and an auto-resolution ("answer for me")
affordance for `AskUserQuestion`. Exit-plan-mode dialogs use the same shell with plan-specific copy.

### 6.4 Other "waiting for you" states

- **Pending steer (guide) rows** at the tail of the timeline (`ConversationPendingGuideList`):
  a normal user bubble with the status line `chat.message.turnSteer.pending` = "Waiting to steer the current run…"
  rendered `mt-1 text-right text-ui-sm text-foreground-subtlest` (`aria-live="polite"`).
- **Queued messages** (composer queue, not yet dispatched) — see 6.5; they sit directly above the composer inside
  the dock, visually attached to it.
- **Queue paused** banner: `mb-1 flex min-h-10 items-center gap-3 rounded-xl border border-border/70
  bg-surface-raised px-3 py-2 text-ui-base text-foreground` with a ghost "Resume" button
  (`text-foreground-subtle hover:text-foreground`).
- **Goal / plan / activity capsules** above the composer (see 6.6) with an attention state that scrolls into view.
- **Runtime exit / quota / MCP banners**: full-width strips in the timeline/dock, not modals.

### 6.5 Queue panel (`v4/ConversationQueuePanel.tsx`)

```
relative z-0 w-full overflow-hidden rounded-t-2xl border-[0.5px] border-border bg-surface p-1
backdrop-blur-md -mb-7 pb-7
```
Top corners only (16px, `rounded-t-2xl`), frosted surface, negative bottom margin (-28px `-mb-7`/`pb-7`) so it tucks under the composer.

Row: `relative flex items-center gap-2 rounded-xl px-1.5 py-1 pr-1 transition-colors hover:bg-hover/30`
(+ `bg-hover/40 shadow-sm` while dragging; `opacity-60` while an edit lock is pending).
Contents: drag handle (ghost 28px, `cursor-grab touch-none text-foreground-subtlest`), text
`flex min-w-0 flex-1 items-center gap-2 truncate text-ui-base text-foreground` (mono for `/compact`),
optional source label / quote chip / attachment names (`truncate text-ui-sm text-foreground-subtle`), then
"Send now" secondary button (`ArrowUpFromLine` 14px), edit and delete ghost 28px buttons.
Drag: dnd-kit pointer sensor with `activationConstraint.distance = 6`, vertical-only.

### 6.6 Status capsules (`v4/ConversationStatusPanel.tsx`)

Row: `flex min-w-0 max-w-full items-center justify-center gap-2 pb-4 empty:hidden @max-[640px]:gap-1`
inside `@container min-w-0 max-w-full px-3`.

Capsule:
```
relative grid h-8 min-w-min max-w-64 shrink gap-1.5 rounded-full
border-[0.5px] border-input-border bg-input bg-clip-border backdrop-blur-md
pl-2 pr-2.5 text-ui-base shadow-(--shadow-composer-soft)
grid-cols-[auto_minmax(0,1fr)]  (or [auto_minmax(0,1fr)_auto] with secondary, [auto_auto] when label hidden)
```
32px tall, fully rounded, 8px left / 10px right padding, 6px gap; icon slot 16px; label 14px;
secondary `text-ui-sm text-foreground-subtle tabular-nums`; tones `text-warning` / `text-destructive`.
Popover detail: `composer-status-popover w-80 max-w-[calc(100vw-1.5rem)]
max-h-[min(60dvh,var(--radix-popover-content-available-height))] overflow-y-auto rounded-xl p-2`,
side `top`, collisionPadding 12. Sections: activity, goal (progress dots + objective), plan, background works,
running subagents, git, todos.

---

## 7. Streaming indicators, caret, stop button, footer

### 7.1 No caret

There is **no text caret / blinking cursor** in ZCode's assistant stream. Streaming is expressed by
(a) the "Working…" indicator and (b) a per-word opacity reveal of the real text.

### 7.2 Per-word reveal (`message.tsx:862-1035`, `styles.css:1193-1234`)

DOM text is complete from the first frame; only `opacity` animates. Each reveal unit is wrapped in a `<span>`:

```
transition: opacity var(--zcode-reveal-duration, 300ms) var(--zcode-reveal-ease, ease-out)
            var(--zcode-reveal-delay, 0ms);
@starting-style { [data-zcode-reveal="new"] { opacity: 0 } }
```
Units: words for Latin (Intl.Segmenter), **per character** for Han/Hiragana/Katakana. `pre`, `svg`, `math` are
skipped (code blocks appear whole); inline `code` fades as one unit; `li::marker` fades via `color` transition
(`--zcode-reveal-marker-delay`). Scheduling constants:

| const | value | meaning |
|---|---|---|
| `REVEAL_MAX_INTERVAL_MS` | 40 | max spacing between unit starts when text arrives slowly |
| `REVEAL_MAX_LAG_MS` | 250 | hard cap on how far behind the newest unit may start |
| `REVEAL_MIN_LAG_MS` | 80 | target lag floor for fast models |
| `REVEAL_LAG_UNITS` | 6 | target lag ≈ 6 units of arrival time |
| `REVEAL_LAG_GAP_FACTOR` | 1.5 | × inter-batch arrival gap |
| `REVEAL_MIN_SPREAD_MS` | 15 | minimum spread per batch when catching up |
| `REVEAL_PAUSE_MS` | 300 | gap that resets arrival-rate estimate |
| `REVEAL_MAX_DELTA_CHARS` | 600 | larger delta ⇒ treat as remount/backfill, no animation |
| `--zcode-reveal-duration` | 300ms ease-out | per-unit fade |

Reduced motion: transitions removed entirely.

### 7.3 "Working" indicator (`components/ai-elements/chat-loading.tsx`)

Rendered in a slot at the end of the running turn: wrapper `min-h-5` (`data-zcode-chat-loading-slot`),
then:

```
inline-flex w-fit items-center gap-2
[icon slot: flex size-4 shrink-0 items-center justify-center]
  ChatLoadingOrbs: <svg viewBox="0 0 20 20" class="size-5 shrink-0 overflow-visible text-brand">
label: animated-gradient-text animated-gradient-text-foreground text-ui-base font-normal
       motion-reduce:animate-none!
elapsed: font-mono text-ui-caption tabular-nums text-foreground-subtle
```
- Orbs: 105 circles in a 20x20 box, sphere rotating (angle = t/2500 ms) that morphs into a "Z" dot-matrix,
  cycle **8240ms** (0–5000 sphere, 5000–6296 morph in, 6296–7160 Z hold, 7160–7952 morph out); every third dot
  visible with depth-based opacity; `drop-shadow(0 0 0.2px color-mix(in srgb, currentColor 25%, transparent))`.
  Reduced motion renders the static Z.
- Label: `Working` (`chat.loading.working`).
- Elapsed: `formatRunningWorkDuration` (mono, 12px) ticked every **1000ms**, seeded from
  `initialElapsedMs` (turn work duration).
- Container gets `zcode-stream-text-in` enter animation (260ms, cubic-bezier(0.16,1,0.3,1)).
- API retry replaces it after the 3rd attempt (or immediately for config/network errors) with the retry status
  component (attempt `n/m`, delay).
- Hidden while a permission/question card is open, and while "active work" (running tool group) is visible.

### 7.4 Assistant work-history header (`AssistantHistoryStatus`)

For a completed/historical segment, above the collapsed work list:
```
flex w-full flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)]/50 pb-2
(highspeed: border-icon-purple/30 pb-3 pl-1)
content: inline-flex max-w-full items-center gap-2 text-left text-ui-base text-foreground-subtle
  label: truncate  ("Worked for 12s" / "Working for 12s" / "Stopped" / "Worked")
  chevron: ChevronRightIcon size-4 shrink-0 text-[var(--color-foreground-subtlest)] opacity-70
           rotate-90 when open
```
While the segment is running and this header is hidden, the same info shows as shimmer in the tool rows.

### 7.5 Stop / send button (`v4/ConversationComposer.tsx:2838-2873`)

Control cluster at the composer's right edge.

- **Stop** (when `canStop && no draft`): `Button variant="secondary" size="icon-md"` + `rounded-full`
  → **28x28**, `SquareIcon` `size-4 fill-current`, tooltip + shortcut `Esc`
  (`ControlHintTooltip title="Stop" shortcut="Esc"`), `data-testid` `v4-stop`.
- **Send** otherwise: `Button type="submit" size="icon-md"`
  `cursor-pointer gap-1 rounded-full bg-brand text-ui-base text-foreground-inverse hover:bg-brand/80`
  → **28x28** brand-filled circle, `ArrowUpIcon` 16px (spinner while pending), tooltip shows the Enter/⌘Enter
  binding. Disabled when `!canSend`.
- Escape anywhere in the pane stops the run (`escapeStop.ts`), and the composer's Enter/⌘Enter reverses
  delivery when a run is active.

### 7.6 Token / elapsed footer

**There is no token-count or cost footer in the conversation view.** The only numeric footer is:
- elapsed time inside the "Working" indicator (mono, 12px, subtle),
- elapsed time in the work-history header text ("Worked for 12s"),
- the Highspeed output footer (`py-[18px]`, hairline rule with a centered label "Generated by Highspeed" and a
  ghost "View" pill `h-7 rounded-[8px] bg-black/5 px-2 text-ui-base font-medium`), only for accelerated turns,
- file-summary/diff chips at the turn tail.

---

## 8. Empty / draft state

`SessionPane` passes `emptyState` when `isDraft`:
```
<div data-testid="chat-empty" class="w-full"><ConversationDraftEmptyState/></div>
```
Timeline wrapper for it: `flex w-full max-w-2xl shrink-0 items-center justify-center` (centered draft) or
`min-h-0 flex-1` (non-centred).

### 8.1 Logo + greeting (`v4/ConversationDraftEmptyState.tsx`)

```
relative mb-10 flex w-full max-w-2xl flex-col items-center justify-center gap-6 text-foreground sm:mb-8
```
- **Logo** (decorative, behind the greeting):
  `pointer-events-none absolute left-1/2 top-1/2 aspect-[5/4] w-[min(72vw,25rem)] -mt-10
   -translate-x-1/2 -translate-y-1/2 text-foreground-subtlest`
  Light theme: inline SVG outline of the ZCode mark (`stroke="currentColor"`, 400x320 viewBox),
  `opacity-70`, vertical fade mask
  `linear-gradient(to_bottom, black 0%, transparent 70%, transparent 100%)`.
  Dark theme: `<img src="assets/Z.svg">` (`hidden dark:block`), no extra mask.
- **Greeting**: `relative z-10 w-full px-4 text-center font-medium text-foreground`,
  size `text-[length:var(--v4-draft-greeting-font-size,30px)]/[1.2]` — auto-fit **30px → 20px** by measuring an
  invisible 30px copy against the container width (DOM-only custom property write, ResizeObserver, no state);
  compact/remote fixed `text-xl/[1.2]` (20px).
- Copy by local hour (5–9 / 9–12 / 12–14 / 14–18 / 18–23 / else), office mode uses one fixed line, re-evaluated on
  the next boundary via `setTimeout`.

### 8.2 Suggestion chips (`v4/ConversationDraftSuggestedPrompts.tsx`)

Container:
```
w-full min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden
group: mx-auto flex w-max items-center gap-4
```
Chip:
```
Button variant="outline" size="lg"
zcode-draft-prompt-waterfall h-8 min-w-0 justify-start gap-1.5 overflow-hidden rounded-lg px-3
text-left text-ui-caption font-normal leading-4.5 text-foreground
--zcode-draft-prompt-waterfall-delay: index*65ms
icon: flex size-4 shrink-0 items-center justify-center text-foreground opacity-70
      group-hover/button:opacity-100
text: min-w-0 max-w-64 truncate text-ui-base text-foreground opacity-70 group-hover/button:opacity-100
```
32px tall, 8px radius, 12px horizontal padding, 6px gap, 65ms staggered waterfall entrance
(`clip-path` + 12px translate, see `zcode-draft-prompt-waterfall` keyframes).
List layout (office mode): `w-full min-w-0 px-2 py-4`, header row
`flex items-center justify-between gap-2 px-3 pb-2 text-ui-sm text-foreground-subtle`, rows
`flex w-full items-center gap-3 rounded-xl p-3 text-left text-ui-base text-foreground hover:bg-hover`.

### 8.3 Centering with the composer

Draft uses `centerEmptyStateWithDock` so the empty state and the composer are one centred column:
scroller content gets `min-h-full` + the `before:basis-[29dvh]` spacer above and `after:flex-1` spacer below; the
dock becomes `shrink-0`/`mt-3 shrink-0` instead of `sticky bottom-0 pb-4`; composer gets `max-w-2xl`.

---
## 9. Exact strings, tokens and numbers

### 9.1 Design tokens (defaults)

| token | value |
|---|---|
| `--ui-font-size` | 14px |
| `--text-ui-xl / lg / base / caption / sm / xs / 2xs` | 18 / 16 / 14 / 13 / 12 / 10 / 9 px |
| `--text-mobile-input-safe` | 16px (iOS) |
| `--color-background` | light `neutral-50`, dark `neutral-900`, Zai `#f8f8f8` |
| `--color-surface` | `neutral-950` 3% (light) / `white` 5% (dark) |
| `--color-border` | `neutral-950` 10% (light) / `neutral-50` 10% (dark) |
| `--color-foreground-subtle` | `neutral-700` 70% (light) / `neutral-200` 60% (dark) |
| `--color-foreground-subtlest` | 40% / 30% |
| `--color-hover` | `neutral-200` (light) / surface-hover (dark) |
| `--color-brand` | sky-400 (light) / sky-500 (dark); Zai `#000000` |
| `--color-resize-handle` | sky-500 (used by the running ring) |
| `--color-markdown-inline-code` | `--color-tag` |
| `--radius-*` | Tailwind: sm 4, md 6, lg 8, xl 12, 2xl 16, 3xl 24 px |
| `--shadow-composer-soft` | `0 0 #0000` (no shadow by default); `.theme-zai-light` overrides to `0 1px 3px rgb(0 0 0 / 4%), 0 6px 18px rgb(0 0 0 / 4%)` |
| fonts | sans = system UI stack; mono = platform mono + CJK fallbacks (Microsoft YaHei UI, PingFang SC, Noto Sans CJK SC) |

### 9.2 Class strings by element (copy/paste source)

```
pane root            relative flex h-full min-h-0 flex-col
container query      @container/conversation relative flex min-h-0 flex-1 flex-col
timeline root        relative flex min-h-0 flex-1 flex-col
scroller             min-h-0 flex-1 overflow-x-hidden overflow-y-auto [scrollbar-gutter:stable_both-edges]
                     [--markdown-table-layout-left-inset:16px] [--markdown-table-layout-right-inset:16px]
                     max-md:[--markdown-table-layout-left-inset:8px] max-md:[--markdown-table-layout-right-inset:8px]
content wrapper      flex min-h-full flex-col  + v4-conversation-inset
message layer        relative w-full flex-1
content column       relative mx-auto w-full shrink-0 w-full max-w-6xl      (draft: max-w-2xl)
turn section         relative mx-auto flex w-full flex-col gap-5
                     px-[var(--v4-message-inline-padding,16px)] @md/conversation:px-[var(--v4-message-inline-padding,24px)]
                     pb-5 pt-14
assistant work list  flex flex-col gap-1
assistant turn wrap  group/assistant-turn flex w-full flex-col gap-5
user row shell       group/user-row flex flex-col items-end
user bubble          flex max-w-full flex-col gap-2 rounded-xl rounded-tr-xs border border-border bg-surface
                     px-4 py-3 text-ui-base text-foreground @min-[624px]/conversation:max-w-xl
user body            min-w-0 overflow-hidden whitespace-pre-wrap break-words transition-[max-height]
                     duration-300 ease-out motion-reduce:transition-none
user attachments     mb-2 flex max-w-xl flex-col items-end gap-2
file pill            rounded-full border-0 bg-surface px-3 py-1.5 hover:bg-surface-hover
media thumbnail      relative size-20 overflow-hidden rounded-xl bg-surface p-0
assistant row        group/assistant-row  /  w-full text-ui-base
markdown body        size-full text-ui-base leading-[1.75] tracking-wide
                     [&>*:first-child]:mt-0 [&>*:last-child]:mb-0
inline code          rounded-md bg-markdown-inline-code/50 mx-0.5 px-1.5 py-0.5 font-mono text-ui-sm
code card            group relative w-full overflow-hidden rounded-xl bg-background text-foreground
code header          flex items-center justify-between gap-3 px-3 py-2 text-ui-base text-muted-foreground
code body            p-2 pt-0 pb-3
reasoning trigger    summary-hover-text group/reasoning inline-flex max-w-full min-w-0 items-center gap-2
                     self-start text-ui-base transition-colors
reasoning body       max-h-60 space-y-2 overflow-auto text-ui-base text-foreground-subtlest
                     ml-2 border-border border-l pl-3.5
tool summary         summary-hover-text group/tool-summary inline-flex max-w-full cursor-pointer items-center
                     gap-2 self-start text-left text-ui-base transition-colors
tool body            text-popover-foreground outline-none  +  pt-2
tool exec card       space-y-3 mb-2 rounded-xl border border-border bg-panel px-4 py-3
terminal output      min-w-0 max-w-full max-h-[5lh] flex-none overflow-auto leading-5
terminal pre         whitespace-pre-wrap break-words font-mono text-ui-base leading-5 text-foreground-subtle
chat loading         inline-flex w-fit items-center gap-2
loading label        animated-gradient-text animated-gradient-text-foreground text-ui-base font-normal
loading elapsed      font-mono text-ui-caption tabular-nums text-foreground-subtle
jump to bottom       rounded-full border-[0.5px] border-input-border bg-input bg-clip-border backdrop-blur-md
                     shadow-(--shadow-composer-soft)   (size-7)
composer dock        pointer-events-none z-20 flex w-full justify-center sticky bottom-0 pb-4
queue panel          relative z-0 w-full overflow-hidden rounded-t-2xl border-[0.5px] border-border bg-surface
                     p-1 backdrop-blur-md -mb-7 pb-7
status capsule       relative grid h-8 min-w-min max-w-64 shrink gap-1.5 rounded-full border-[0.5px]
                     border-input-border bg-input bg-clip-border backdrop-blur-md pl-2 pr-2.5 text-ui-base
permission card      w-full rounded-2xl border border-border bg-popover shadow-xs overflow-hidden
permission option    flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left outline-none transition-colors
draft empty          relative mb-10 flex w-full max-w-2xl flex-col items-center justify-center gap-6
                     text-foreground sm:mb-8
draft logo           pointer-events-none absolute left-1/2 top-1/2 aspect-[5/4] w-[min(72vw,25rem)] -mt-10
                     -translate-x-1/2 -translate-y-1/2 text-foreground-subtlest
draft greeting       relative z-10 w-full px-4 text-center font-medium text-foreground
                     text-[length:var(--v4-draft-greeting-font-size,30px)]/[1.2]
suggestion chip      zcode-draft-prompt-waterfall h-8 min-w-0 justify-start gap-1.5 overflow-hidden rounded-lg
                     px-3 text-left text-ui-caption font-normal leading-4.5 text-foreground
action buttons       flex items-center gap-1  (MessageAction = Button ghost size="icon-sm" => 24x24)
send button          cursor-pointer gap-1 rounded-full bg-brand text-ui-base text-foreground-inverse
                     hover:bg-brand/80  (size="icon-md" => 28x28)
stop button          rounded-full  (variant="secondary" size="icon-md" => 28x28)
```

### 9.3 Behaviour constants

| name | value | where |
|---|---|---|
| bottom epsilon | 48px | timelineScrollAnchor |
| unobserved-scroll epsilon | 2px | timelineScrollAnchor |
| user scroll intent TTL | 1200ms | ConversationTimeline |
| layout scroll guard | 250ms | ConversationTimeline |
| content-width settle | 120ms | ConversationTimeline |
| virtual overscan | 2 | ConversationTimeline |
| default row estimate | 72px | timelineRowHeightCache |
| older-history prefetch | max(64px, 2 × viewport) | timelineScrollAnchor |
| scroll memory tolerance | 1px | ConversationTimeline |
| reasoning unmount delay | 300ms | reasoning.tsx |
| tool content unmount delay | 300ms | ToolLayout.tsx |
| collapsed user text | 120px | ConversationUserInputBody |
| reasoning max height | 240px | reasoning.tsx |
| code preview max height | 200px intrinsic | code-block.tsx |
| terminal output max height | 5 lines (100px) | ExecuteOutput |
| command collapsed/expanded | 3 / 10 lines | ExecuteCommand |
| ChatLoading tick | 1000ms | chat-loading.tsx |
| orbs cycle | 8240ms | chat-loading.tsx |
| reveal duration / ease | 300ms ease-out | styles.css |
| enter animation | 260ms cubic-bezier(0.16,1,0.3,1) | styles.css |
| shimmer sweep | 4s linear infinite, 300% bg | styles.css |
| copy feedback | 1200ms | ConversationRowView / code-block |
| permission error copy feedback | 1500ms | ToolLayout |
| draft chip stagger | 65ms | ConversationDraftSuggestedPrompts |
| rail min container width | 800px | conversationTurnNavigatorHelpers |
| rail geometry | `absolute inset-y-0 left-3 w-6`, items `h-2.5 w-6`, bar `h-0.5 w-2` | ConversationTurnNavigator |

---

## 10. Port notes (Tauri + React)

1. **Tokens first.** Recreate the `--text-ui-*`, colour and radius variables above; nearly every class string in
   this document depends on them. Without `--text-ui-base` the whole chat collapses to browser defaults.
2. **Reading column**: `max-w-6xl` (1152px) + centred, `max-w-2xl` (672px) for the draft. The 48px left inset only
   applies when the question rail is shown and the container is >=800px. Do not invent a 720/760 column unless you
   intend to diverge.
3. **Container queries**: the responsive step at 768px (`@md/conversation`), the bubble cap at 624px, the rail at
   800px, and the 640px capsule breakpoint all key off the *conversation container*, not the viewport. In a Tauri
   window with a side pane, viewport media queries will give the wrong result.
4. **Scroll engine** is the highest-risk part: virtualized whole turns, a live tail outside the virtualizer,
   measurement-driven bottom following with a 48px epsilon, user-intent arbitration (wheel/touch/keyboard/
   pointerdown), prepend anchoring, per-session memory, and prefetch at 2 viewports. Plan for `@tanstack/react-virtual`
   plus a custom following state machine; `overflow-anchor: none` is mandatory.
5. **Streaming text** should be a real-text + opacity reveal, not a second growing string; any growing text will
   fight the virtualizer's measurement and the bottom-follow logic. If you skip the scheduler, at minimum fade in
   new spans with the 300ms ease-out transition and skip `pre`/`svg`.
6. **Tool cards** are one-line summaries by default; keep per-tool open state keyed by `toolId` outside the row so
   virtualization does not reset it, and keep children mounted 300ms after collapse if you animate height.
7. **Approvals live in the composer slot** and hide the composer with `display:none` (not unmount). Preserve drafts
   and editor state across permission/question dialogs.
8. **Do not add**: text caret, token/cost footer, assistant name/avatar, per-message bubbles for assistant text,
   status dots for tools, code-block collapse.
9. **Reduced motion** must disable: word reveal transitions, shimmer sweeps, the loading orb animation (render the
   static Z), the jump-to-bottom ring spin, chip waterfall, and collapsible close animations.

### 10.1 What the extra requested folders actually contain

- `packages/stream-animate` — a standalone **SSE frame-pacing profiler** dev app (`App.tsx`, `FrameChart`,
  `RunForm`, Express-ish server in `src/server/*`, own `styles.css`). It measures chars/frame for 60/120 fps and
  draws charts; it is **not** part of the chat renderer and has no chat components to port.
- `presentation/` — PPTX preview/export utilities (`pptxRendererPreviewEngine`, `presentationElementModel`,
  `presentationPdfPrintExport`, `presentationPreviewControls`, `presentationTextSelection`, `types`); no chat
  surface.
- `conversation-user-input-presentation/` — contract-only module: re-exports the prop type of
  `v4/ConversationUserInputBubble` (CONTRACT.md: bubble = body + channel mentions + attachment hints + epilogue;
  no bubble when there is neither text nor epilogue; row status stays in the row, not the bubble).
- `conversation-workspace-target/` — contract-only module that resolves which workspace/project a "create in
  conversation" action targets (workbench focus vs tab store vs remote source); no chat rendering.
- `selection-comment/` — selection-annotation feature: floating editor + numbered marks drawn on an overlay above
  the message layer (never mutates row components), gated by the CLI capability `conversationQuoteComment`.
- `ToolCallBlocks/session/` — `ToolDetailSection` + session tool card (`showStatusLabel`), used by fallback/MCP.

### 10.2 Source index (read for this spec)

```
v4/V4WorkspaceChatArea.tsx, v4/V4ChatPane.tsx, v4/SessionPane.tsx (6960-7240)
v4/ConversationTimeline.tsx (1-2247), v4/conversationLayout.ts, v4/timelineScrollAnchor.ts,
v4/timelineRowHeightCache.ts, v4/conversationTurnNavigatorHelpers.ts, v4/ConversationTurnNavigator.tsx
v4/ConversationTurnGroup.tsx, v4/ConversationTurnRow.tsx, v4/ConversationRowView.tsx
v4/ConversationUserInputBubble.tsx, ...Body.tsx, ...Content.tsx, ...Epilogue.tsx
v4/ConversationDraftEmptyState.tsx, v4/ConversationDraftSuggestedPrompts.tsx
v4/ConversationQueuePanel.tsx, v4/ConversationPendingGuideList.tsx, v4/ConversationStatusPanel.tsx
v4/ConversationHeader.tsx, v4/V4InteractionDialogs.tsx, PermissionDialog.tsx, ElicitationDialog.tsx
v4/messageTimeLabel.ts, v4/conversationRowContext.ts
components/ai-elements/message.tsx, reasoning.tsx, chat-loading.tsx, shimmer.tsx, code-block.tsx, conversation.tsx,
  markdown-list.tsx, markdown-blockquote.tsx, markdown-table.tsx, tool.tsx, plan.tsx
ToolCallBlocks.tsx, ToolCallBlocks/ToolLayout.tsx, ToolSummaryRow.tsx, ToolCallBody.tsx,
  ToolCallProgressIndicator.tsx, ToolSnapshotFieldNotice.tsx, renderers.tsx, shared.tsx, resolveRenderer.ts,
  renderers/{execute,edit,fallback,agent}.tsx, ExecuteCommand.tsx, ExecuteOutput.tsx, EditInlineDiffContent.tsx
components/ui/button.tsx, collapsible.tsx; styles.css (245-305, 930-1140, 1188-1290)
packages/stream-animate/**, presentation/**, conversation-*-presentation/**, conversation-workspace-target/**,
  selection-comment/** (structure)
```
