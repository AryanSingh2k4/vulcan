import { cn } from "../lib/cn"

export function VulcanGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" fill="none" aria-hidden="true" className={cn("shrink-0", className)}>
      <path fill="currentColor" d="M18 36H62L97 126V184ZM182 36H138L103 126V184Z" />
      <path
        fill="currentColor"
        d="M100 14C103 46 109 60 122 68C108 76 103 90 100 116C97 90 92 76 78 68C91 60 97 46 100 14Z"
      />
    </svg>
  )
}

/** Bright flat brand tile used across the site. */
export function VulcanTile({ className }: { className?: string }) {
  return (
    <span className={cn("logo-tile size-8", className)}>
      <VulcanGlyph />
    </span>
  )
}

export function LogoLockup({
  className,
  tileClassName = "size-8 rounded-[9px]",
}: {
  className?: string
  tileClassName?: string
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <VulcanTile className={tileClassName} />
      <span className="text-[18px] font-semibold tracking-[-0.035em]">Vulcan</span>
    </span>
  )
}
