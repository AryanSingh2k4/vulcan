# Browser — ZCode / OpenCode review and Vulcan implementation

Sources: `ZCode/packages/ui/src/browser-use/*`,
`ZCode/packages/ui/src/EmbeddedBrowserPaneParts.tsx`,
`opencode/packages/desktop/src/main/plugin/embeds.ts`,
`opencode/packages/app/src/runtime/plugin/embed-geometry.ts`.

## How the references do it

- **ZCode** renders an Electron `<webview>` guest inside the DOM
  (`partition="persist:zcode-embedded-browser"`). Because the page is in the DOM
  layer, app popovers and permission bubbles can paint above it. The main
  process attaches CDP for automation.
- **OpenCode** creates a native `WebContentsView` and streams DOM-measured
  `{ bounds, clip, viewport, radius }` to the main process. A native view always
  paints above the DOM, so OpenCode hides it and shows a captured still while
  any menu, popover, or dialog overlaps the page.

## Vulcan now

`src/features/workbench/browser/BrowserPanel.tsx` implements the ZCode chrome:

- 48px toolbar: back, forward, reload (28px ghost buttons), pill address input
  (`h-8 rounded-full`), open-external.
- Sandboxed `<iframe>` page surface, URL stack for history, reload key.
- 28px footer with the committed URL and a reload action.
- Empty state with local-preview shortcuts.

Limitations, by design of the iframe fallback:

- Sites that send `X-Frame-Options: DENY` or CSP `frame-ancestors` cannot be
  embedded. They render blank; use "Open in browser".
- Cross-origin pages cannot be read: no title/favicon, no DOM automation, no
  element picking.
- Local dev servers that do not send those headers work normally.

## Next step (native)

Tauri 2 can reproduce the OpenCode shape with a child `Webview`:

1. Enable the `unstable` Cargo feature.
2. Add `core:webview:allow-*` capabilities for position, size, show/hide,
   focus, zoom, and close.
3. Measure a placeholder rect with `ResizeObserver` and push
   `setPosition`/`setSize` at most once per animation frame.
4. Hide the child and paint the last screenshot while a Radix popper or dialog
   overlaps the rect.
5. Route `on_navigation` through a scheme allow-list and deny popups.

The current iframe backend is kept as the browser-dev fallback.
