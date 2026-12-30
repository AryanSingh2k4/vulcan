const hero = document.querySelector<HTMLElement>(".hero")!
const terrain = hero.querySelector<HTMLElement>(".terrain")!
const images = [...terrain.querySelectorAll("img")]
const message = hero.querySelector<HTMLElement>("#message")!
const slides = [
  ["Code with", "clarity.", message.querySelector("p")!.textContent!],
  [
    "Track every",
    "token.",
    "Explore a year of usage by project and model. Inspect cache reads, writes and reasoning as you work.",
  ],
  [
    "Speak your",
    "prompt.",
    "Dictate in English with your own Smallest.ai key. Add coding terms and edit your words before sending.",
  ],
]
const reduced = matchMedia("(prefers-reduced-motion: reduce)")
let paused = reduced.matches
let index = 0
let anim: Animation | undefined
async function slide(delta: number) {
  index = (index + delta + slides.length) % slides.length
  const next = images[index]
  if (!next.src) next.src = next.dataset.src!
  await next.decode().catch(() => {})
  if (next !== images[index]) return
  if (next.naturalWidth) images.forEach((img) => img.classList.toggle("visible-scene", img === next))
  const [top, bottom, description] = slides[index]
  message.querySelector("h1")!.replaceChildren(top, document.createElement("br"), bottom)
  message.querySelector("p")!.textContent = description
  hero.querySelector("#current")!.textContent = "0" + (index + 1)
  hero.style.setProperty("--slide", String(index))
  anim?.cancel()
  if (!paused)
    anim = message.animate(
      [
        { opacity: 0, transform: "translateY(16px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 520, easing: "cubic-bezier(.2,.75,.3,1)" },
    )
}
hero.querySelector("#prev")!.addEventListener("click", () => slide(-1))
hero.querySelector("#next")!.addEventListener("click", () => slide(1))
hero.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight") slide(1)
  if (event.key === "ArrowLeft") slide(-1)
})
let touch: Touch | undefined
hero.addEventListener("touchstart", (event) => (touch = event.touches[0]), { passive: true })
hero.addEventListener(
  "touchend",
  (event) => {
    if (!touch) return
    const dx = event.changedTouches[0].clientX - touch.clientX
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(event.changedTouches[0].clientY - touch.clientY) * 2)
      slide(dx < 0 ? 1 : -1)
  },
  { passive: true },
)

// Keep particles on a single low-resolution layer. No simulation while hidden.
const canvas = hero.querySelector("canvas")!
const ctx = canvas.getContext("2d")!
const points = Array.from({ length: 175 }, () => ({
  x: Math.random(),
  y: Math.random(),
  speed: 0.018 + Math.random() * 0.06,
  size: 0.25 + Math.random() ** 3 * 1.3,
}))
let x = 0,
  y = 0,
  tx = 0,
  ty = 0,
  time = 0,
  last = 0,
  frame = 0,
  visible = false
hero.addEventListener("pointermove", (event) => {
  tx = event.clientX / window.innerWidth - 0.5
  ty = event.clientY / window.innerHeight - 0.5
})
hero.addEventListener("pointerleave", () => {
  tx = ty = 0
})
new ResizeObserver(() => {
  canvas.width = terrain.clientWidth
  canvas.height = terrain.clientHeight
}).observe(terrain)
function draw(now: number) {
  frame = requestAnimationFrame(draw)
  if (now - last < 30) return
  time += Math.min(60, now - last) / 1000
  last = now
  x += (tx - x) * 0.07
  y += (ty - y) * 0.07
  terrain.style.transform =
    "translate3d(" +
    -x * 24 +
    "px," +
    (-y * 15 + Math.max(0, -hero.getBoundingClientRect().top) * 0.14) +
    "px,0)"
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = "#f6f5ef"
  for (const p of points) {
    const t = (time * p.speed + p.y) % 1
    const px = (p.x + 0.045 * Math.sin(t * 5 + p.x * 35)) * canvas.width
    const py = (index === 1 ? t : 1 - t) * canvas.height
    const d = Math.hypot(px - (x + 0.5) * canvas.width, py - (y + 0.5) * canvas.height)
    ctx.globalAlpha = Math.min(
      1,
      (0.28 + 0.18 * Math.sin(time * 2 + p.x * 90) + Math.max(0, 1 - d / 180)) * Math.sin(t * Math.PI),
    )
    ctx.beginPath()
    ctx.arc(px + x * p.size * 44, py + y * p.size * 30, p.size, 0, Math.PI * 2)
    ctx.fill()
  }
}
const motion = hero.querySelector("button.motion")!
function update() {
  cancelAnimationFrame(frame)
  hero.classList.toggle("paused", paused)
  motion.setAttribute("aria-label", paused ? "Enable motion" : "Pause motion")
  if (visible && !paused && !document.hidden) frame = requestAnimationFrame(draw)
  if (paused) {
    anim?.cancel()
    terrain.style.transform = "none"
  }
}
motion.addEventListener("click", () => {
  paused = !paused
  update()
})
reduced.addEventListener("change", () => {
  paused = reduced.matches
  update()
})
document.addEventListener("visibilitychange", update)
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
  update()
}).observe(hero)
const observer = new IntersectionObserver((entries) =>
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("arrived")
      observer.unobserve(entry.target)
    }
  }),
)
document.querySelectorAll(".reveal").forEach((section) => observer.observe(section))
