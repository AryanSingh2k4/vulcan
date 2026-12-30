const el = (id: string) => document.getElementById(id)!
const desktop = el("desktop")
const frame = desktop.querySelector("iframe")!
const send = (value: string) => frame.contentWindow?.postMessage(value, location.origin)
const sync = () => send(document.documentElement.dataset.theme || "dark")
frame.onload = sync
new MutationObserver(sync).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["data-theme"],
})
sync()
function expand() {
  document.body.classList.toggle("theater")
  const full = document.body.classList.contains("theater")
  el("wide").setAttribute("aria-label", full ? "Restore preview" : "Expand preview")
}
function minimize(state: boolean) {
  if (document.body.classList.contains("theater")) expand()
  desktop.classList.toggle("minimized", state)
  el("wide").setAttribute("aria-label", state ? "Reopen preview" : "Expand preview")
}
el("wide").onclick = () => (desktop.classList.contains("minimized") ? minimize(false) : expand())
el("samples").onclick = () => {
  minimize(false)
  send("samples")
}
window.addEventListener("message", (e) => {
  if (e.origin !== location.origin || e.source !== frame.contentWindow) return
  switch (e.data) {
    case "theme":
      el("theme").click()
      break
    case "max":
      expand()
      break
    case "escape":
      if (document.body.classList.contains("theater")) expand()
      break
    case "min":
      minimize(true)
      break
    case "exit":
      minimize(true)
      frame.src = "/preview/"
      el("samples").textContent = "Load sample sessions"
      break
    case "loaded":
      el("samples").textContent = "Show first launch"
      break
    case "empty":
      el("samples").textContent = "Load sample sessions"
      break
  }
})
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.body.classList.contains("theater")) expand()
})
const tabs = document.querySelectorAll<HTMLButtonElement>(".choices button")
tabs.forEach(
  (b, i) =>
    (b.onclick = () => {
      tabs.forEach((t) => t.setAttribute("aria-pressed", String(t === b)))
      document.querySelectorAll<HTMLElement>(".phase").forEach((p, j) => (p.hidden = i !== j))
    }),
)
const reads = el("reads") as HTMLInputElement
function cache() {
  const n = reads.valueAsNumber
  el("rate").textContent = n / 100 + "%"
  el("hits").textContent = n.toLocaleString("en-US")
  el("fresh").textContent = (10000 - n).toLocaleString("en-US")
  document.querySelector<HTMLElement>(".ticks")!.style.setProperty("--read", n / 100 + "%")
}
reads.oninput = cache
cache()
const motion = matchMedia("(prefers-reduced-motion: reduce)")
const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        const section = entry.target
        section.classList.add("seen")
        if (!motion.matches)
          section.querySelectorAll(":scope > *, .trio > div, .permissions > div").forEach((part, i) => {
            part.animate(
              [
                { opacity: 0, transform: "translateY(24px)" },
                { opacity: 1, transform: "none" },
              ],
              {
                duration: 740,
                delay: Math.min(i, 4) * 85,
                fill: "backwards",
                easing: "cubic-bezier(.19,1,.22,1)",
              },
            )
          })
        observer.unobserve(section)
      }
  },
  { rootMargin: "0px 0px -5%" },
)
document.querySelectorAll(".chapter").forEach((s) => observer.observe(s))
let scheduled = false
const ridge = document.querySelector<HTMLElement>(".relief")!
function draw() {
  scheduled = false
  if (motion.matches || document.body.classList.contains("theater")) return
  const y = Math.min(900, Math.max(0, scrollY))
  ridge.style.transform = "translate3d(0," + y * 0.18 + "px,0)"
  desktop.style.setProperty("--depth", Math.max(0, 1 - y / 400) * 4 + "deg")
}
window.addEventListener(
  "scroll",
  () => {
    if (!scheduled) {
      scheduled = true
      requestAnimationFrame(draw)
    }
  },
  { passive: true },
)
draw()
