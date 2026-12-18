import { useId, useState, type FormEvent } from "react"
import { GitCommit } from "lucide-react"
import { Button } from "../../../components/ui/button"
import type { DiffFile, GitCommitInfo } from "../../../lib/data/types"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"
import { CommitHistory } from "./CommitHistory"

interface CommitBoxProps {
  taskId: string
  files: DiffFile[]
  selectedPaths: string[]
  allSelected: boolean
  commits: readonly GitCommitInfo[]
  className?: string
}

export function CommitBox({
  taskId,
  files,
  selectedPaths,
  allSelected,
  commits,
  className,
}: CommitBoxProps) {
  const inputId = useId()
  const [message, setMessage] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const commitChanges = useVulcanStore((state) => state.commitChanges)
  const reviewBusy = useVulcanStore((state) => state.reviewBusy)

  const count = selectedPaths.length
  const trimmed = message.trim()
  const canCommit = trimmed.length > 0 && count > 0 && !reviewBusy && !submitting

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canCommit) return
    setSubmitting(true)
    try {
      await commitChanges(taskId, trimmed, allSelected ? undefined : [...selectedPaths])
      if (!useVulcanStore.getState().actionError) setMessage("")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className={cn("min-w-0 border-b border-border px-3 py-2.5", className)} aria-label="Commit changes">
      <form onSubmit={handleSubmit} className="min-w-0">
        <label
          htmlFor={inputId}
          className="block text-ui-sm font-medium text-foreground-subtle"
        >
          Commit message
        </label>
        <input
          id={inputId}
          type="text"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Describe the changes"
          autoComplete="off"
          spellCheck={false}
          className="mt-1.5 h-8 w-full min-w-0 rounded-lg border border-input-border bg-input px-2.5 text-ui-sm text-foreground placeholder:text-foreground-subtlest hover:border-input-border-hover focus-visible:border-input-border-focused focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-input-border-focused"
        />
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-ui-sm text-foreground-subtlest">
            {count} of {files.length} {files.length === 1 ? "file" : "files"} selected
          </span>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={!canCommit}
            className="h-7 shrink-0 px-2.5 text-ui-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
          >
            <GitCommit aria-hidden="true" className="size-3.5" />
            Commit {count} {count === 1 ? "file" : "files"}
          </Button>
        </div>
      </form>
      <CommitHistory commits={commits} className="mt-2.5" />
    </section>
  )
}
