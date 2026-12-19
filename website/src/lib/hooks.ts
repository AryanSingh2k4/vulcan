import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"

/** Adds `is-visible` once an element enters the viewport. */
export function useInViewOnce<T extends HTMLElement>(threshold = 0.16) {
  const ref = useRef<T | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true)
            observer.disconnect()
            break
          }
        }
      },
      { threshold, rootMargin: "0px 0px -6% 0px" },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [threshold])

  return { ref, visible }
}

/** Tracks scroll progress from 0 to 1 across the document. */
export function useScrollProgress() {
  const [progress, setProgress] = useState(0)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const doc = document.documentElement
      const max = doc.scrollHeight - window.innerHeight
      const y = window.scrollY
      setProgress(max > 0 ? Math.min(1, Math.max(0, y / max)) : 0)
      setScrolled(y > 18)
    }
    const onScroll = () => {
      if (frame) return
      frame = window.requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  return { progress, scrolled }
}

/** Pointer-driven 3D tilt for hero cards and visual panels. */
export function useTilt<T extends HTMLElement>(maxDeg = 5) {
  const ref = useRef<T | null>(null)

  function onPointerMove(event: ReactPointerEvent<T>) {
    const node = ref.current
    if (!node) return
    const rect = node.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width - 0.5
    const py = (event.clientY - rect.top) / rect.height - 0.5
    node.style.setProperty("--ry", `${(px * maxDeg * 2).toFixed(2)}deg`)
    node.style.setProperty("--rx", `${(-py * maxDeg * 2).toFixed(2)}deg`)
  }

  function onPointerLeave() {
    const node = ref.current
    if (!node) return
    node.style.setProperty("--ry", "0deg")
    node.style.setProperty("--rx", "0deg")
  }

  return { ref, onPointerMove, onPointerLeave }
}

/** Moves a radial spotlight inside a card as the pointer moves. */
export function useSpotlight<T extends HTMLElement>() {
  const ref = useRef<T | null>(null)

  function onPointerMove(event: ReactPointerEvent<T>) {
    const node = ref.current
    if (!node) return
    const rect = node.getBoundingClientRect()
    node.style.setProperty("--mx", `${event.clientX - rect.left}px`)
    node.style.setProperty("--my", `${event.clientY - rect.top}px`)
  }

  return { ref, onPointerMove }
}

/** Counts up to a target once visible. */
export function useCountUp(target: number, active: boolean, duration = 1400) {
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!active) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target)
      return
    }
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 4)
      setValue(Math.round(target * eased))
      if (t < 1) frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [active, target, duration])

  return value
}
