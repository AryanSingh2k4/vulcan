import { useEffect, useRef } from "react"
import { cn } from "../lib/cn"

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  life: number
  maxLife: number
  phase: number
  warm: number
}

function makeSprite(color: string) {
  const sprite = document.createElement("canvas")
  sprite.width = 64
  sprite.height = 64
  const ctx = sprite.getContext("2d")
  if (!ctx) return sprite
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, "rgba(255,255,255,1)")
  gradient.addColorStop(0.18, color)
  gradient.addColorStop(0.5, "rgba(255,138,48,0.34)")
  gradient.addColorStop(1, "rgba(255,138,48,0)")
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 64, 64)
  return sprite
}

/**
 * Custom ember particle field for the hero. Canvas-only, DPR aware, pauses
 * under prefers-reduced-motion, and reacts gently to the pointer.
 */
export function EmberCanvas({
  className,
  density = 1,
}: {
  className?: string
  density?: number
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const warmSprite = makeSprite("rgba(255,196,120,0.95)")
    const coolSprite = makeSprite("rgba(255,138,48,0.95)")

    let width = 0
    let height = 0
    let particles: Particle[] = []
    let frame = 0
    let raf = 0
    let visible = true
    const pointer = { x: -9999, y: -9999, active: false }

    function spawn(initial: boolean): Particle {
      return {
        x: Math.random() * width,
        y: initial ? Math.random() * height : height + 12 + Math.random() * 30,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -(0.16 + Math.random() * 0.58),
        size: 4 + Math.random() * 13,
        life: 0,
        maxLife: 220 + Math.random() * 360,
        phase: Math.random() * Math.PI * 2,
        warm: Math.random(),
      }
    }

    function resize() {
      const rect = canvas!.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      canvas!.width = Math.round(width * dpr)
      canvas!.height = Math.round(height * dpr)
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
      const target = Math.round(Math.min(150, Math.max(36, (width * height) / 15000)) * density)
      if (particles.length === 0) {
        particles = Array.from({ length: target }, () => spawn(true))
      } else if (particles.length > target) {
        particles = particles.slice(0, target)
      } else {
        while (particles.length < target) particles.push(spawn(true))
      }
    }

    function onPointerMove(event: PointerEvent) {
      const rect = canvas!.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
      pointer.active =
        pointer.x > -120 && pointer.y > -120 && pointer.x < rect.width + 120 && pointer.y < rect.height + 120
    }

    function onPointerLeave() {
      pointer.active = false
    }

    function tick() {
      if (!visible) {
        raf = window.requestAnimationFrame(tick)
        return
      }
      frame += 1
      ctx!.clearRect(0, 0, width, height)
      ctx!.globalCompositeOperation = "lighter"

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i]
        p.life += 1
        const sway = Math.sin(p.phase + p.life * 0.012) * 0.2
        p.x += p.vx + sway
        p.y += p.vy
        p.vy *= 0.999

        if (pointer.active) {
          const dx = p.x - pointer.x
          const dy = p.y - pointer.y
          const dist2 = dx * dx + dy * dy
          if (dist2 < 24000 && dist2 > 1) {
            const force = (1 - dist2 / 24000) * 0.55
            const dist = Math.sqrt(dist2)
            p.x += (dx / dist) * force
            p.y += (dy / dist) * force
          }
        }

        if (p.y < -30 || p.life > p.maxLife || p.x < -40 || p.x > width + 40) {
          particles[i] = spawn(false)
          continue
        }

        const fadeIn = Math.min(1, p.life / 40)
        const fadeOut = Math.min(1, (p.maxLife - p.life) / 70)
        const alpha = fadeIn * fadeOut * (0.35 + p.warm * 0.45)
        const sprite = p.warm > 0.55 ? warmSprite : coolSprite
        const size = p.size * (0.7 + Math.sin(p.life * 0.04 + p.phase) * 0.15)
        ctx!.globalAlpha = alpha
        ctx!.drawImage(sprite, p.x - size / 2, p.y - size / 2, size, size)
      }

      // Faint drifting sparks
      if (frame % 4 === 0) {
        ctx!.globalAlpha = 0.22
        ctx!.fillStyle = "#ffd89a"
        for (let i = 0; i < 2; i += 1) {
          const sx = (Math.random() * width * 0.9 + width * 0.05) | 0
          const sy = (Math.random() * height * 0.75) | 0
          ctx!.fillRect(sx, sy, 1.5, 1.5)
        }
      }

      ctx!.globalAlpha = 1
      ctx!.globalCompositeOperation = "source-over"
      raf = window.requestAnimationFrame(tick)
    }

    resize()
    raf = window.requestAnimationFrame(tick)
    const observer = new ResizeObserver(() => resize())
    observer.observe(canvas)
    const io = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true
    })
    io.observe(canvas)
    window.addEventListener("pointermove", onPointerMove, { passive: true })
    window.addEventListener("pointerleave", onPointerLeave)

    return () => {
      window.cancelAnimationFrame(raf)
      observer.disconnect()
      io.disconnect()
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerleave", onPointerLeave)
    }
  }, [density])

  return <canvas ref={canvasRef} aria-hidden="true" className={cn("ember-canvas", className)} />
}
