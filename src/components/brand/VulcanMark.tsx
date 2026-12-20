import { cn } from "../../lib/utils"

/**
 * Vulcan symbol mark. Symbol only — never render a wordmark next to it.
 * Flat monochrome mark using the app's foreground colour; the tile around it
 * uses the app panel surface (see /public/brand/vulcan-icon.svg).
 */
export function VulcanMark({
  size = "md",
  className,
  title,
}: {
  size?: "sm" | "md" | "lg" | "xl"
  className?: string
  title?: string
}) {
  const box =
    size === "sm"
      ? "size-5"
      : size === "lg"
        ? "size-9"
        : size === "xl"
          ? "size-12"
          : "size-7"

  return (
    <svg
      viewBox="0 0 200 200"
      className={cn("shrink-0 text-current", box, className)}
      fill="none"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path
        fill="currentColor"
        d="M18 36H62L97 126V184ZM182 36H138L103 126V184Z"
      />
      <path
        fill="currentColor"
        d="M100 14C103 46 109 60 122 68C108 76 103 90 100 116C97 90 92 76 78 68C91 60 97 46 100 14Z"
      />
    </svg>
  )
}
