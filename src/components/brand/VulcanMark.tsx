import { Anvil } from "lucide-react"
import { cn } from "../../lib/utils"

export function VulcanMark({
  size = "md",
  withWordmark = true,
  className,
}: {
  size?: "sm" | "md" | "lg"
  withWordmark?: boolean
  className?: string
}) {
  const box =
    size === "sm" ? "size-6 rounded-[6px]" : size === "lg" ? "size-9 rounded-[10px]" : "size-7 rounded-[8px]"
  const icon = size === "sm" ? "size-3" : size === "lg" ? "size-4" : "size-3.5"

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div
        className={cn(
          "grid shrink-0 place-items-center border border-border-strong bg-surface text-foreground",
          box,
        )}
      >
        <Anvil className={icon} strokeWidth={2} />
      </div>
      {withWordmark && (
        <span className="text-ui-base font-medium tracking-[-0.01em] text-foreground">Vulcan</span>
      )}
    </div>
  )
}
