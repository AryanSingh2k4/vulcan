import type { Approval, Message, Need } from "../../lib/data/types"

/**
 * Resolve the pending engine approval that belongs to an approval need.
 * `need.messageId` points at the transcript message carrying the approval;
 * older or reconstructed needs fall back to matching pending approvals.
 */
export function findPendingApproval(
  messages: Message[] | undefined,
  need: Need,
): Approval | undefined {
  const list = messages ?? []

  if (need.messageId) {
    const byMessage = list.find((message) => message.id === need.messageId)
    if (byMessage) {
      return byMessage.approval?.status === "pending" ? byMessage.approval : undefined
    }
    const byApproval = list.find((message) => message.approval?.id === need.messageId)
    if (byApproval) {
      return byApproval.approval?.status === "pending" ? byApproval.approval : undefined
    }
  }

  const pending = list.flatMap((message) =>
    message.approval && message.approval.status === "pending" ? [message.approval] : [],
  )
  if (pending.length <= 1) return pending[0]

  const title = need.title.toLowerCase()
  return (
    pending.find(
      (approval) =>
        title.includes(approval.target.toLowerCase()) ||
        approval.title.toLowerCase() === title,
    ) ?? pending[0]
  )
}

const EXTERNAL_PROTOCOLS = new Set(["http:", "https:", "mailto:"])

/** Return the trimmed URL when it is safe to hand to the OS opener. */
export function safeExternalUrl(raw: string | undefined): string | null {
  const value = raw?.trim()
  if (!value) return null
  try {
    const parsed = new URL(value)
    return EXTERNAL_PROTOCOLS.has(parsed.protocol) ? value : null
  } catch {
    return null
  }
}
