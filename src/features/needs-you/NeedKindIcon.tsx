import {
  AlertTriangle,
  Clock,
  GitPullRequest,
  MessageCircleQuestion,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react"
import { cn } from "../../lib/utils"
import type { NeedKind } from "../../lib/data/types"

interface KindMeta {
  label: string
  icon: LucideIcon
  iconClass: string
}

const needKindMeta: Record<NeedKind, KindMeta> = {
  approval: { label: "Approval", icon: ShieldCheck, iconClass: "text-warning" },
  review: { label: "Review", icon: GitPullRequest, iconClass: "text-info" },
  failed: { label: "Failed", icon: AlertTriangle, iconClass: "text-destructive" },
  question: { label: "Question", icon: MessageCircleQuestion, iconClass: "text-foreground-subtle" },
  stalled: { label: "Stalled", icon: Clock, iconClass: "text-foreground-subtle" },
}

export function NeedKindIcon({ kind, className }: { kind: NeedKind; className?: string }) {
  const meta = needKindMeta[kind]
  const Icon = meta.icon

  return (
    <span aria-hidden="true" className={cn("mt-0.5 grid size-3.5 shrink-0 place-items-center", className)}>
      <Icon className={cn("size-3.5", meta.iconClass)} strokeWidth={1.9} />
    </span>
  )
}

export function NeedKindLabel({ kind, className }: { kind: NeedKind; className?: string }) {
  return (
    <span
      className={cn(
        "text-ui-2xs font-medium uppercase tracking-[0.1em] text-foreground-subtlest",
        className,
      )}
    >
      {needKindMeta[kind].label}
    </span>
  )
}
