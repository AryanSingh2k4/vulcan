# Composer — UI spec

Sources: reference UI `packages/ui/src/prompt-editor/ChatPromptEditor.tsx`,
`v4/ConversationComposer.tsx`, `v4/composer/V4ComposerToolbar.tsx`,
`chat-input-toolbar/ComposerModelMenu.tsx`, `ModelConfigSelect.tsx`.

## Shell

```
input surface  chat-composer-input-surface relative w-full
shell          relative flex flex-col gap-3 overflow-hidden rounded-2xl
               border-[0.5px] border-input-border bg-input p-3
               shadow-(--shadow-composer-soft) transition-colors
               hover:border-input-border-hover
               focus-within:border-input-border-focused focus-within:bg-input-focused
editor         min-h-10 max-h-40 resize-none overflow-y-auto
               text-ui-base leading-5 placeholder:text-foreground-subtlest
toolbar        flex items-end gap-3
```

Dock: `sticky bottom-0`, content column `max-w-[1152px] px-4 pb-4`.

## Toolbar order

Left cluster: `+` action menu (28px), permission/full-access chip (`h-7
rounded-lg px-2`; guarded icon blue, full access warning), optional plan marker.

Right cluster: context ring (28px, SVG r=10, stroke 4), model trigger, voice,
then a 28px circular send (`bg-brand`) or stop (`bg-secondary`, filled square)
when streaming with an empty draft.

## Model popover

`w-72`, `p-1`, `rounded-lg`, `bg-menu`, opens `side="top" align="end"`.
Header "Models" 12px, search field, divider, rows `min-h-8 rounded-md` with a
trailing check, provider pill `bg-surface text-ui-xs`.

## Permission chip

`h-7 rounded-lg px-2`, blue shield for **Ask before changes**, warning shield for
**Full access**. It opens a `w-80` menu above the composer with two explained
options:

- Ask before changes: every engine permission request becomes an approval card.
- Full access: Vulcan replies `always` to the engine's permission requests, so
  unattended runs continue; the approval card is still recorded in the
  transcript.

The choice is persisted in `localStorage` under `vulcan:access-mode` and is read
by the engine event handler, not just painted in the UI.

## Behaviour

Enter sends; Shift+Enter newlines; Escape blurs. Placeholder changes while
running to "Keep typing to queue follow-up changes". With no engine connected,
sending fails with a system notice instead of faking an assistant reply.
