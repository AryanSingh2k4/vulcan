/** Browser fallbacks used when Vulcan runs outside the Tauri desktop shell. */

/** Downloads the exported session JSON through a temporary object URL link. */
export function downloadSessionExportInBrowser(filename: string, json: string): void {
  const blob = new Blob([json], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  anchor.rel = "noopener"
  anchor.style.display = "none"
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Opens a hidden file input and resolves with the chosen session file, or null if cancelled. */
export function pickSessionFileInBrowser(): Promise<File | null> {
  if (typeof document === "undefined") return Promise.resolve(null)
  return new Promise((resolve) => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = ".json,application/json"
    input.style.position = "fixed"
    input.style.left = "-9999px"
    let settled = false
    const finish = (file: File | null) => {
      if (settled) return
      settled = true
      window.removeEventListener("focus", handleFocus)
      input.remove()
      resolve(file)
    }
    const handleFocus = () => {
      window.setTimeout(() => {
        if (settled) return
        finish(input.files?.[0] ?? null)
      }, 400)
    }
    input.addEventListener("change", () => finish(input.files?.[0] ?? null), { once: true })
    input.addEventListener("cancel", () => finish(null), { once: true })
    window.addEventListener("focus", handleFocus, { once: true })
    document.body.appendChild(input)
    input.click()
  })
}
