import { History } from "lucide-react"
import type { GitCommitInfo } from "../../../lib/data/types"
import { cn } from "../../../lib/utils"
import { shortHash } from "./reviewHelpers"

interface CommitHistoryProps {
  commits: readonly GitCommitInfo[]
  className?: string
}

export function CommitHistory({ commits, className }: CommitHistoryProps) {
  if (commits.length === 0) return null

  return (
    <section aria-label="Recent commits" className={cn("min-w-0", className)}>
      <h3 className="flex items-center gap-1.5 text-ui-sm font-medium text-foreground-subtle">
        <History aria-hidden="true" className="size-3.5 shrink-0 text-foreground-subtlest" />
        Recent commits
      </h3>
      <ul className="mt-1.5 space-y-1">
        {commits.map((commit, index) => (
          <li
            key={`${commit.hash}-${index}`}
            className="flex min-w-0 items-baseline gap-2 text-ui-sm"
          >
            <code className="shrink-0 rounded bg-surface px-1.5 py-0.5 font-mono text-ui-sm text-foreground-subtle">
              {shortHash(commit.hash)}
            </code>
            <span
              className="min-w-0 flex-1 truncate text-foreground-subtle"
              title={commit.message}
            >
              {commit.message}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
