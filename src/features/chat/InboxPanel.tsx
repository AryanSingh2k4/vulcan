import { ArrowUp, Clock, RefreshCw, X } from "lucide-react"
import { useState } from "react"
import type { Task } from "../../lib/data/types"
import type { EngineInboxItem } from "../../lib/engine/extras"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { inboxDeliveryLabel, inboxItemText, toggleDelivery } from "./chatExtras"

const EMPTY_INBOX: EngineInboxItem[] = []

export function InboxPanel({ task }: { task: Task }) {
  const items = useVulcanStore((state) => state.inboxes[task.id] ?? EMPTY_INBOX)
  const connected = useVulcanStore((state) => state.engine.connected)
  const refreshInbox = useVulcanStore((state) => state.refreshInbox)
  const cancelInboxItem = useVulcanStore((state) => state.cancelInboxItem)
  const setInboxDelivery = useVulcanStore((state) => state.setInboxDelivery)
  const [pendingId, setPendingId] = useState<string | null>(null)

  async function handleCancel(inboxID: string) {
    setPendingId(inboxID)
    try {
      await cancelInboxItem(task.id, inboxID)
    } finally {
      setPendingId((current) => (current === inboxID ? null : current))
    }
  }

  async function handleToggle(item: EngineInboxItem) {
    const next = toggleDelivery(item.delivery)
    setPendingId(item.id)
    try {
      await setInboxDelivery(task.id, item.id, next)
    } finally {
      setPendingId((current) => (current === item.id ? null : current))
    }
  }

  if (items.length === 0) return null

  return (
    <section
      aria-label="Prompt inbox"
      className="mb-1 overflow-hidden rounded-xl border border-border bg-surface/80"
    >
      <div className="flex items-center gap-2 px-2.5 py-1.5">
        <span className="text-ui-xs font-medium text-foreground-subtle">
          Pending prompts
        </span>
        <span className="rounded-md bg-surface-hover px-1.5 py-0.5 font-mono text-ui-xs tabular-nums text-foreground-subtle">
          {items.length}
        </span>
        <button
          type="button"
          onClick={() => void refreshInbox(task.id)}
          disabled={!connected}
          aria-label="Refresh inbox"
          title="Refresh inbox"
          className="ml-auto grid size-6 shrink-0 place-items-center rounded-md text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused disabled:cursor-default disabled:opacity-50"
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
        </button>
      </div>

      <ul className="flex max-h-36 flex-col gap-0.5 overflow-y-auto border-t border-border/60 p-1">
        {items.map((item) => {
          const delivery = item.delivery === "queue" ? "queue" : "steer"
          const nextDelivery = toggleDelivery(item.delivery)
          const label = inboxItemText(item)
          const busy = pendingId === item.id
          return (
            <li
              key={item.id}
              className="flex items-center gap-2 rounded-lg px-1.5 py-1"
            >
              <span
                className={cn(
                  "inline-flex h-5 shrink-0 items-center gap-1 rounded-md px-1.5 text-ui-xs",
                  delivery === "steer"
                    ? "bg-icon-blue/10 text-icon-blue"
                    : "bg-surface-hover text-foreground-subtle",
                )}
              >
                {delivery === "steer" ? (
                  <ArrowUp className="size-3" aria-hidden="true" />
                ) : (
                  <Clock className="size-3" aria-hidden="true" />
                )}
                {inboxDeliveryLabel(delivery)}
              </span>
              <span
                className="min-w-0 flex-1 truncate text-ui-sm text-foreground"
                title={label}
              >
                {label}
              </span>
              <button
                type="button"
                onClick={() => void handleToggle(item)}
                disabled={busy || !connected}
                aria-label={`Switch delivery to ${inboxDeliveryLabel(nextDelivery)}`}
                title={`Switch delivery to ${inboxDeliveryLabel(nextDelivery)}`}
                className="inline-flex h-6 shrink-0 items-center rounded-md border border-border px-1.5 text-ui-xs text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused disabled:cursor-default disabled:opacity-50"
              >
                {inboxDeliveryLabel(nextDelivery)}
              </button>
              <button
                type="button"
                onClick={() => void handleCancel(item.id)}
                disabled={busy || !connected}
                aria-label={`Cancel pending prompt: ${label}`}
                title="Cancel pending prompt"
                className="grid size-6 shrink-0 place-items-center rounded-md text-foreground-subtle transition-colors hover:bg-hover hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused disabled:cursor-default disabled:opacity-50"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
