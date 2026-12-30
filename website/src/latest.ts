import { endpoint, fallback, parse, links } from "./releases"

const live = await fetch(endpoint, { signal: AbortSignal.timeout(4000) })
  .then((response) => response.json())
  .then(parse)
  .catch(() => [])
export const history = live.length ? live : fallback
export const latest = links(history[0])
