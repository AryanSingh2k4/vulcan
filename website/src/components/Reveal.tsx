import type { CSSProperties, ReactNode } from "react"
import { cn } from "../lib/cn"
import { useInViewOnce } from "../lib/hooks"

export function Reveal({
  children,
  className,
  delay = 0,
  variant,
}: {
  children: ReactNode
  className?: string
  delay?: number
  variant?: "left" | "scale"
}) {
  const { ref, visible } = useInViewOnce<HTMLDivElement>()
  const style = { "--reveal-delay": `${delay}ms` } as CSSProperties
  return (
    <div
      ref={ref}
      className={cn(
        "reveal",
        variant === "left" && "reveal-left",
        variant === "scale" && "reveal-scale",
        visible && "is-visible",
        className,
      )}
      style={style}
    >
      {children}
    </div>
  )
}
