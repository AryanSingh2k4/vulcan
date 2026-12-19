# Browser — OpenCode review and Vulcan implementation

Sources: reference UI `packages/ui/src/browser-use/*`,
`packages/ui/src/EmbeddedBrowserPaneParts.tsx`,
`opencode/packages/desktop/src/main/plugin/embeds.ts`,
`opencode/packages/app/src/runtime/plugin/embed-geometry.ts`.

## How the references do it

- The reference UI renders an Electron `<webview>` guest inside the DOM
  (`partition="persist:vulcan-embedded-browser"`). Because the page is in the DOM
  layer, app popovers and permission bubbles can paint above it. The main
  process attaches CDP for automation.
- **OpenCode** creates a native `WebContentsView` and streams DOM-measured
  `{ bounds, clip, viewport, radius }` to the main process. A native view always
  paints above the DOM, so OpenCode hides it and shows a captured still while
  any menu, popover, or dialog overlaps the page.

## Vulcan now

`src/features/workbench/browser/BrowserPanel.tsx` implements the reference browser chrome:

- 48px toolbar: back, forward, reload (28px ghost buttons), pill address input
  (`h-8 rounded-full`), open-external.
- URL stack for history and a 28px footer with the committed URL. The URL and
  history survive the panel unmounting, so switching tabs returns to the page.
- Empty state with local-preview shortcuts.

The page surface depends on the host:

- **Desktop (`npm run desktop`)**: a native Tauri child webview
  (`src-tauri/src/browser.rs`, label `vulcan-browser`). The renderer measures the
  content hole with `ResizeObserver` + `requestAnimationFrame` and sends CSS
  pixels to `browser_show` / `browser_set_bounds`; `browser_hide` preserves the
  page when the tab is not visible. Pages that reject framing render normally,
  because this is a real browser view rather than an iframe.
- **Browser preview (`npm run dev`)**: a sandboxed `<iframe>` fallback. Sites
  that send `X-Frame-Options: DENY` or a restrictive `frame-ancestors` CSP
  cannot be embedded there; use "Open in browser".

Known limits of the native backend:

- The child view always paints above the DOM, so a Vulcan popover that overlaps
  the page would appear underneath it. The side pane does not open menus over
  the page today.
- Cross-origin pages cannot be read, so there is no title/favicon/DOM
  automation or element picking.
- Only `http` and `https` URLs are allowed; the Rust side rejects other schemes.
- There is a single embedded browser view per window, reused across navigations.
