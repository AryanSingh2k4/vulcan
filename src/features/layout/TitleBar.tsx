import { Minus, Square, X } from "lucide-react"
import { inTauri, windowControl } from "../../lib/tauri"
import { cn } from "../../lib/utils"

function WindowButton({
  label,
  onClick,
  danger,
  children,
}: {
  label: string
  onClick: () => void
  danger?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      onMouseDown={(event) => event.stopPropagation()}
      className={cn(
        "no-drag grid size-7 place-items-center rounded-[5px] text-foreground-subtle transition-colors hover:bg-surface hover:text-foreground",
        danger && "hover:bg-destructive hover:text-white",
      )}
    >
      {children}
    </button>
  )
}

export function TitleBar() {
  const desktop = inTauri()

  return (
    <header
      data-tauri-drag-region
      className="relative z-30 flex h-8 shrink-0 items-center justify-between bg-background px-2"
    >
      <div className="flex-1" data-tauri-drag-region />

      {desktop && (
        <div className="flex items-center gap-0.5">
          <WindowButton label="Minimize" onClick={() => void windowControl("minimize")}>
            <Minus className="size-3.5" />
          </WindowButton>
          <WindowButton label="Maximize" onClick={() => void windowControl("toggleMaximize")}>
            <Square className="size-3" />
          </WindowButton>
          <WindowButton label="Close" danger onClick={() => void windowControl("close")}>
            <X className="size-3.5" />
          </WindowButton>
        </div>
      )}
    </header>
  )
}
