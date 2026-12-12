import { Minus, Square, X } from "lucide-react"
import { inTauri, windowControl } from "../../lib/tauri"
import { cn } from "../../lib/utils"

function WindowButton({
  label,
  onClick,
  children,
  danger,
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
  danger?: boolean
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        "grid size-7 place-items-center rounded-lg text-foreground-subtle transition-colors [app-region:no-drag]",
        danger
          ? "hover:bg-destructive hover:text-white"
          : "hover:bg-hover hover:text-foreground",
      )}
    >
      {children}
    </button>
  )
}

/**
 * Windows/Linux caption controls. ZCode draws its own 28px controls at the
 * trailing edge of the workspace header (or the side-pane tab bar when open).
 */
export function WindowControls({ className }: { className?: string }) {
  if (!inTauri()) return null

  return (
    <div className={cn("flex shrink-0 items-center gap-0.5 [app-region:no-drag]", className)}>
      <WindowButton label="Minimize" onClick={() => void windowControl("minimize")}>
        <Minus className="size-4" strokeWidth={1.6} />
      </WindowButton>
      <WindowButton label="Maximize" onClick={() => void windowControl("toggleMaximize")}>
        <Square className="size-3.5" strokeWidth={1.6} />
      </WindowButton>
      <WindowButton label="Close" danger onClick={() => void windowControl("close")}>
        <X className="size-4" strokeWidth={1.6} />
      </WindowButton>
    </div>
  )
}
