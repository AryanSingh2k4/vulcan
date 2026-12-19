import { useId } from "react"
import { cn } from "../../lib/utils"

/**
 * Vulcan symbol mark. Symbol only — never render a wordmark next to it.
 * Source of truth: /public/brand/vulcan-mark.svg (same paths and gradients).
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
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const forgeId = `vulcan-forge-${uid}`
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
      className={cn(
        "shrink-0 drop-shadow-[0_0_6px_rgba(255,138,48,0.35)]",
        box,
        className,
      )}
      fill="none"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient
          id={forgeId}
          x1="100"
          y1="36"
          x2="100"
          y2="184"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#ff8a30" />
          <stop offset="0.48" stopColor="#ffb45c" />
          <stop offset="1" stopColor="#fff1d6" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${forgeId})`}
        d="M18 36H62L97 126V184ZM182 36H138L103 126V184Z"
      />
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
