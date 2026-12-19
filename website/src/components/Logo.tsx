import { useId } from "react"
import { cn } from "../lib/cn"

export function VulcanGlyph({ className }: { className?: string }) {
  const rawId = useId()
  const id = rawId.replace(/[^a-zA-Z0-9]/g, "")
  return (
    <svg viewBox="0 0 200 200" fill="none" aria-hidden="true" className={cn("shrink-0", className)}>
      <defs>
        <linearGradient id={`ember-${id}`} x1="100" y1="36" x2="100" y2="184" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ff8a30" />
          <stop offset="0.48" stopColor="#ffb45c" />
          <stop offset="1" stopColor="#fff1d6" />
        </linearGradient>
      </defs>
      <path fill={`url(#ember-${id})`} d="M18 36H62L97 126V184ZM182 36H138L103 126V184Z" />
      <path
        fill="#fff7ea"
        stroke="#ffb45c"
        strokeOpacity="0.45"
        strokeWidth="2"
        d="M100 14C103 46 109 60 122 68C108 76 103 90 100 116C97 90 92 76 78 68C91 60 97 46 100 14Z"
      />
    </svg>
  )
}

export function VulcanTile({
  className,
  glyphClassName,
}: {
  className?: string
  glyphClassName?: string
}) {
  return (
    <span
      className={cn(
        "relative inline-flex items-center justify-center overflow-hidden rounded-[11px] border border-[#ffb45c]/40 bg-[radial-gradient(circle_at_50%_36%,#2d1d13,#1c1510_55%,#140f0d)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_8px_24px_-8px_rgba(255,138,48,0.55)]",
        "size-8",
        className,
      )}
    >
      <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_18%,rgba(255,180,92,0.35),transparent_60%)]" />
      <VulcanGlyph className={cn("relative size-[68%]", glyphClassName)} />
    </span>
  )
}

export function LogoLockup({
  className,
  compact = false,
}: {
  className?: string
  compact?: boolean
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <VulcanTile className={compact ? "size-7 rounded-[9px]" : "size-8"} />
      <span className="font-display text-[19px] font-semibold tracking-[-0.035em] text-cream">
        Vulcan
      </span>
    </span>
  )
}
