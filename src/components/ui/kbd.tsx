import { cn } from "../../lib/utils"

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-tag px-1 font-mono text-ui-2xs text-foreground-subtle",
        className,
      )}
    >
      {children}
    </kbd>
  )
}
