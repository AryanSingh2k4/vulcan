# Vulcan website

Static Astro site. Use Node 24 and Bun from this directory.

```sh
bun install --frozen-lockfile
bun run dev
bun test
bun run check
bun run build
bun run preview
```

On Vercel, select the Vulcan repository, main branch and **Root Directory** `website`.
Use the Astro preset with Node 24. Clear any build or output overrides from the previous site.
The local vercel.json uses this directory's lockfile and outputs dist. No API key is needed.

The build fetches stable release metadata from GitHub. Pages with release information also refresh
in the browser so new builds appear without redeploying. If GitHub is unavailable, the browser
keeps the static build data. If the build cannot reach GitHub either, it uses src/snapshot.json.
Refresh that snapshot from published Vulcan releases when changing the packaging format.

The root route embeds /preview/, which mirrors packages/desktop/apps/desktop/src/shell/view/home.rs and
shell/navigation/list.rs. Home uses local sample sessions, the desktop wordmark
and the bundled Inter font. No provider calls or desktop runtime are needed.

Update src/pages/changelog.astro for each desktop release. Group user-visible changes by
Added, Changed, Fixed and Removed. Keep the matching OpenCode notes in src/upstream.json,
sourced from https://opencode.ai/changelog.json and keyed by the engine tag.
