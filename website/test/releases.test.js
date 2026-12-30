import { test, expect } from "bun:test"
import { parse, links, fallback, releases } from "../src/releases"

test("published assets use the full build tag but the badge uses the upstream version", () => {
  const row = fallback[0]
  const current = links(row)
  expect(current.version).toBe("v2.7.0")
  expect(current.installer).toBe(releases + "/download/" + row.tag + "/Vulcan-2.7.0-windows-x64-setup.exe")
  expect(current.portable).toEndWith("windows-x64.zip")
  expect(current.checksums).toEndWith("/SHA256SUMS")
})

test("a partial release sends missing downloads to the release page", () => {
  const release = { tag_name: "v2.8.0", published_at: "2026-12-30T00:00:00Z", assets: [] }
  const rows = parse([null, { ...release, draft: true }, { ...release, prerelease: true }, release])
  expect(rows).toHaveLength(1)
  expect(links(rows[0]).installer).toBe(releases + "/tag/v2.8.0")
})

test("rate limits keep the static data", () => {
  expect(parse({ message: "API rate limit exceeded" })).toEqual([])
})
