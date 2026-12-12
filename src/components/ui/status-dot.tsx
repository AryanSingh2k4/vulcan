import { cn } from "../../lib/utils"

export type DotTone = "neutral" | "running" | "success" | "warning" | "danger" | "info" | "brand"

const toneClasses: Record<DotTone, string> = {
  neutral: "bg-foreground-subtlest",
  running: "bg-info",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-destructive",
  info: "bg-info",
  brand: "bg-brand",
}

export function StatusDot({
  tone = "neutral",
  pulse = false,
  className,
}: {
  tone?: DotTone
  pulse?: boolean
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-block size-1.5 shrink-0 rounded-full",
        toneClasses[tone],
        pulse && "animate-vulcan-pulse",
        className,
      )}
    />
  )
}
