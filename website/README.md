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

The desktop screenshots are WebP copies from packages/desktop/docs with sample data.
The three landscapes are original generated artwork. No external fonts, video or tracking scripts
are required. This directory is excluded from the upstream patch and Windows-only release checks.
