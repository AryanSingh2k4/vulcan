import snapshot from "./snapshot.json"

export const repo = "https://github.com/AryanSingh2k4/vulcan"
export const releases = repo + "/releases"
export const endpoint = "https://api.github.com/repos/AryanSingh2k4/vulcan/releases?per_page=10"

export function parse(data: unknown) {
  if (!Array.isArray(data)) return []
  return data.flatMap((item) => {
    if (
      item?.draft ||
      item?.prerelease ||
      typeof item?.tag_name !== "string" ||
      !/^v[\d.]+(-vulcan\.[\d.]+)?$/.test(item.tag_name) ||
      typeof item.published_at !== "string" ||
      !Array.isArray(item.assets)
    )
      return []
    const files: string[] = item.assets.map((a: { name: string }) => a.name)
    return [
      {
        tag: item.tag_name as string,
        date: item.published_at.slice(0, 10) as string,
        build: String(item.body).match(/Vulcan build [\d.]+/)?.[0] ?? "Stable release",
        files,
      },
    ]
  })
}

export const fallback = snapshot
export function links(release: (typeof snapshot)[number]) {
  const page = releases + "/tag/" + release.tag
  function download(pattern: RegExp) {
    const file = release.files.find((name) => pattern.test(name))
    return file ? releases + "/download/" + release.tag + "/" + encodeURIComponent(file) : page
  }
  return {
    version: release.tag.split("-")[0],
    page,
    installer: download(/-windows-x64-setup\.exe$/i),
    portable: download(/-windows-x64\.zip$/i),
    checksums: download(/^SHA256SUMS$/),
  }
}
