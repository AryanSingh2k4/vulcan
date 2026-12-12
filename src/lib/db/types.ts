import type { Need } from "../data/types"

/**
 * The subset of a {@link Need} required to record a dismissal.
 *
 * A full `Need` satisfies this type, so callers can pass the object straight
 * from the store without adapting it.
 */
export type DismissibleNeed = Pick<
  Need,
  "id" | "taskId" | "kind" | "title" | "detail" | "createdAt"
>

/** A review comment anchored to a file (and optional line) in a task's diff. */
export interface ReviewComment {
  id: string
  taskId: string
  path: string
  /** 1-based line number inside `path`, omitted for file-level comments. */
  line?: number
  body: string
  createdAt: string
}
