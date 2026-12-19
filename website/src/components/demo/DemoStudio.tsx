import {
  Activity,
  AlertCircle,
  Check,
  Circle,
  Clock3,
  FileText,
  Folder,
  GitBranch,
  ListChecks,
  LoaderCircle,
  Lock,
  MessageSquarePlus,
  Play,
  RotateCcw,
  Send,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  SquareTerminal,
  X,
} from "lucide-react"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { cn } from "../../lib/cn"
import { VulcanTile } from "../Logo"

type Phase = "idle" | "running" | "approval" | "testing" | "review" | "done" | "denied"
type DemoTab = "plan" | "diff" | "jobs" | "terminal"
type JobStatus = "idle" | "running" | "passed" | "skipped"

const DEFAULT_PROMPT = "Add rate limiting to the orders API"

const REASONING_LINES = [
  "Reading src/routes/orders.ts and the existing middleware chain.",
  "Checking whether a limiter already exists in src/server.",
]

const DIFF_FILES = [
  {
    path: "src/server/rateLimit.ts",
    status: "added",
    additions: 42,
    deletions: 0,
    lines: [
      { kind: "add", old: null, next: 1, text: "type Bucket = { tokens: number; updatedAt: number }" },
      { kind: "add", old: null, next: 2, text: "" },
      { kind: "add", old: null, next: 3, text: "export function createRateLimiter(options: {" },
      { kind: "add", old: null, next: 4, text: "  capacity: number" },
      { kind: "add", old: null, next: 5, text: "  refillPerSecond: number" },
      { kind: "add", old: null, next: 6, text: "}) {" },
      { kind: "add", old: null, next: 7, text: "  const buckets = new Map<string, Bucket>()" },
      { kind: "context", old: 8, next: 8, text: "  // … token bucket implementation" },
    ],
  },
  {
    path: "src/routes/orders.ts",
    status: "modified",
    additions: 6,
    deletions: 1,
    lines: [
      { kind: "context", old: 12, next: 12, text: "import { Router } from \"express\"" },
      { kind: "remove", old: 13, next: null, text: "import { listOrders } from \"../db/orders\"" },
      { kind: "add", old: null, next: 13, text: "import { listOrders } from \"../db/orders\"" },
      { kind: "add", old: null, next: 14, text: "import { createRateLimiter } from \"../server/rateLimit\"" },
      { kind: "add", old: null, next: 15, text: "" },
      { kind: "add", old: null, next: 16, text: "const limiter = createRateLimiter({ capacity: 60, refillPerSecond: 1 })" },
      { kind: "add", old: null, next: 17, text: "" },
      { kind: "add", old: null, next: 18, text: "router.get(\"/orders\", limiter, async (req, res) => {" },
    ],
  },
] as const

const TEST_LINES = [
  "$ npm test -- rateLimit",
  "",
  "> api@0.4.0 test",
  "> vitest run --grep rateLimit",
  "",
  " ✓ src/server/rateLimit.test.ts (4 tests) 38ms",
  "   ✓ allows burst up to capacity",
  "   ✓ refills tokens over time",
  "   ✓ isolates buckets per client key",
  "   ✓ returns 429 with Retry-After",
  " ✓ src/routes/orders.test.ts (2 tests) 61ms",
  "",
  " Test Files  2 passed (2)",
  "      Tests  6 passed (6)",
  "   Duration  1.12s",
]

function useDemoStartOnView(onStart: () => void) {
  const ref = useRef<HTMLDivElement | null>(null)
  const fired = useRef(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !fired.current) {
          fired.current = true
          const timer = window.setTimeout(onStart, 450)
          io.disconnect()
          return () => window.clearTimeout(timer)
        }
      },
      { threshold: 0.28 },
    )
    io.observe(node)
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return ref
}

export function DemoStudio() {
  const [phase, setPhase] = useState<Phase>("idle")
  const [stage, setStage] = useState(0)
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT)
  const [draft, setDraft] = useState("")
  const [approval, setApproval] = useState<"pending" | "allowed" | "denied">("pending")
  const [tab, setTab] = useState<DemoTab>("plan")
  const [jobStatus, setJobStatus] = useState<JobStatus>("idle")
  const [terminalLines, setTerminalLines] = useState<string[]>([])
  const [toast, setToast] = useState<string | null>(null)
  const jobRef = useRef<HTMLDivElement | null>(null)

  function startDemo(nextPrompt?: string) {
    if (nextPrompt !== undefined) setPrompt(nextPrompt.trim() || DEFAULT_PROMPT)
    setPhase("running")
    setStage(1)
    setApproval("pending")
    setTab("plan")
    setJobStatus("idle")
    setTerminalLines([])
    setToast(null)
  }

  const containerRef = useDemoStartOnView(() => {
    if (phase === "idle") startDemo()
  })

  // Advance the scripted "thinking + editing" stages.
  useEffect(() => {
    if (phase !== "running") return
    const delays: Record<number, number> = { 1: 950, 2: 1250, 3: 700 }
    const delay = delays[stage]
    if (!delay) return
    const timer = window.setTimeout(() => {
      if (stage === 1) setStage(2)
      else if (stage === 2) setStage(3)
      else if (stage === 3) setPhase("approval")
    }, delay)
    return () => window.clearTimeout(timer)
  }, [phase, stage])

  // Stream the test command after approval.
  useEffect(() => {
    if (phase !== "testing") return
    setJobStatus("running")
    const timers: number[] = []
    TEST_LINES.forEach((line, index) => {
      timers.push(
        window.setTimeout(() => {
          setTerminalLines((current) => [...current, line])
        }, 260 + index * 170),
      )
    })
    timers.push(
      window.setTimeout(() => {
        setJobStatus("passed")
        setPhase("review")
      }, 260 + TEST_LINES.length * 170 + 380),
    )
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [phase])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  function allowOnce() {
    if (approval !== "pending") return
    setApproval("allowed")
    setPhase("testing")
    setTab("jobs")
  }

  function deny() {
    if (approval !== "pending") return
    setApproval("denied")
    setPhase("denied")
    setJobStatus("skipped")
  }

  function askAgain() {
    setApproval("pending")
    setPhase("approval")
  }

  function acceptReview() {
    setPhase("done")
    setToast("Review accepted — changes are ready to commit.")
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = draft.trim()
    if (!value) return
    setDraft("")
    startDemo(value)
  }

  const isBusy = phase === "running" || phase === "testing"
  const showUserMessage = phase !== "idle"
  const showReadStep = stage >= 1
  const showEdits = stage >= 2
  const showApproval = stage >= 3
  const showTests = approval === "allowed"
  const testPassed = jobStatus === "passed"
  const canPrompt = phase === "idle" || phase === "review" || phase === "done" || phase === "denied"

  const planSteps = [
    {
      label: "Read the route handlers",
      detail: "src/routes/orders.ts",
      status: stage >= 2 ? "done" : showReadStep ? "running" : "pending",
    },
    {
      label: "Add the token bucket limiter",
      detail: "src/server/rateLimit.ts",
      status: showEdits ? (phase === "running" ? "running" : "done") : showReadStep ? "waiting" : "pending",
    },
    {
      label: "Run the rate-limit tests",
      detail: "npm test -- rateLimit",
      status: testPassed
        ? "done"
        : phase === "denied"
          ? "skipped"
          : phase === "testing"
            ? "running"
            : "pending",
    },
  ] as const

  const diffCount = showEdits ? 2 : 0
  const jobCount = approval === "allowed" ? 1 : 0
  const tabs: Array<{ id: DemoTab; label: string; icon: typeof ListChecks; count?: number }> = [
    { id: "plan", label: "Plan", icon: ListChecks, count: showUserMessage ? 3 : undefined },
    { id: "diff", label: "Diff", icon: GitBranch, count: diffCount || undefined },
    { id: "jobs", label: "Jobs", icon: Activity, count: jobCount || undefined },
    { id: "terminal", label: "Terminal", icon: SquareTerminal },
  ]

  const customPrompt = prompt.trim().toLowerCase() !== DEFAULT_PROMPT.toLowerCase()

  return (
    <div ref={containerRef} className="demo-shell">
      <div className="demo-window">
        {/* title bar */}
        <div className="flex h-10 items-center gap-3 border-b border-line bg-white/[0.02] px-3.5">
          <div className="flex items-center gap-1.5">
            <span className="traffic-dot" />
            <span className="traffic-dot" />
            <span className="traffic-dot" />
          </div>
          <div className="mx-auto flex items-center gap-2 rounded-md border border-line bg-black/25 px-2.5 py-1 font-mono text-[10.5px] text-muted">
            <VulcanTile className="size-4 rounded-[5px]" />
            Rate limit the orders API
            <span className="hidden rounded bg-white/[0.06] px-1.5 py-0.5 text-[9.5px] uppercase tracking-wider text-faint sm:inline">
              simulated
            </span>
          </div>
          <button
            type="button"
            onClick={() => startDemo()}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-muted transition-colors hover:bg-white/5 hover:text-cream"
            aria-label="Restart interactive demo"
          >
            <RotateCcw className="size-3" />
            <span className="hidden sm:inline">Replay</span>
          </button>
        </div>

        <div className="grid min-h-[540px] grid-cols-1 md:grid-cols-[168px_minmax(0,1fr)] xl:grid-cols-[168px_minmax(0,1fr)_286px]">
          {/* demo sidebar */}
          <aside className="hidden flex-col border-r border-line bg-[#0f0e0c] md:flex">
            <div className="flex items-center gap-2 px-3 pb-2 pt-3.5">
              <VulcanTile className="size-7 rounded-[8px]" />
              <span className="font-display text-[14px] font-semibold tracking-[-0.02em] text-cream">
                Vulcan
              </span>
            </div>
            <div className="px-2 pt-2">
              <button
                type="button"
                onClick={() => startDemo()}
                className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-[12px] text-[#d8cec0] transition-colors hover:bg-white/[0.05]"
              >
                <MessageSquarePlus className="size-3.5 text-[#a89c8c]" />
                New task
                <span className="ml-auto font-mono text-[9.5px] text-[#6e655a]">Ctrl+N</span>
              </button>
              <div className="demo-sidebar-row mt-0.5">
                <Clock3 className="size-3.5 text-[#8d8172]" />
                Automations
              </div>
              <div className="demo-sidebar-row mt-0.5">
                <Sparkles className="size-3.5 text-[#8d8172]" />
                Plugins
              </div>
            </div>
            <div className="mx-3 my-3 h-px bg-line" />
            <div className="flex items-center justify-between px-3.5 pb-1.5">
              <span className="text-[11.5px] text-[#9e9284]">Task list</span>
              <span className="flex gap-1 text-[#6f665b]">
                <span className="size-1.5 rounded-full bg-current" />
                <span className="size-1.5 rounded-full bg-current" />
              </span>
            </div>
            <div className="flex-1 overflow-hidden px-2 pt-1">
              <div className="mb-1 flex items-center gap-1.5 px-2 py-1 text-[10px] uppercase tracking-[0.12em] text-[#6d6458]">
                <Folder className="size-3" />
                Projects
              </div>
              <div className="mb-1 flex items-center gap-2 rounded-md px-2 py-1 text-[12px] text-[#93887a]">
                <Folder className="size-3.5" />
                checkout-api
              </div>
              <button
                type="button"
                onClick={() => {
                  setTab("diff")
                  if (phase === "idle") startDemo()
                }}
                className="demo-sidebar-row is-active ml-3 w-[calc(100%-12px)] text-left"
              >
                <LoaderCircle
                  className={cn(
                    "size-3.5 shrink-0 text-ember",
                    phase === "running" || phase === "testing"
                      ? "animate-spin"
                      : phase === "approval"
                        ? "hidden"
                        : "hidden",
                  )}
                />
                {phase === "approval" ? (
                  <Clock3 className="size-3.5 shrink-0 text-amber" />
                ) : null}
                {(phase === "review" || phase === "done") && (
                  <Check className="size-3.5 shrink-0 text-mint" />
                )}
                {phase === "denied" && <X className="size-3.5 shrink-0 text-coral" />}
                <span className="truncate">Rate limit the orders API</span>
              </button>
              <div className="demo-sidebar-row ml-3 w-[calc(100%-12px)] opacity-70">
                <Circle className="size-3 shrink-0 text-[#6f665b]" />
                <span className="truncate">Explain the last diff</span>
              </div>
              <div className="demo-sidebar-row ml-3 w-[calc(100%-12px)] opacity-70">
                <Circle className="size-3 shrink-0 text-[#6f665b]" />
                <span className="truncate">Audit bundle size</span>
              </div>
              <p className="mt-4 px-2 text-[10.5px] leading-relaxed text-[#6d6458]">
                This is a scripted preview. Only the active task runs locally in your browser — no
                network, no API key.
              </p>
            </div>
            <div className="flex items-center gap-2 border-t border-line px-3 py-2.5">
              <VulcanTile className="size-6 rounded-[7px]" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11.5px] font-medium text-cream">Vulcan</div>
                <div className="truncate text-[9.5px] text-[#7f7568]">Local workspace</div>
              </div>
              <Settings2 className="size-3.5 text-[#8d8172]" />
            </div>
          </aside>

          {/* chat column */}
          <section className="flex min-w-0 flex-col border-line xl:border-r">
            <div className="flex h-10 shrink-0 items-center gap-2 border-b border-line px-3.5">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  phase === "approval"
                    ? "bg-amber"
                    : phase === "denied"
                      ? "bg-coral"
                      : phase === "review" || phase === "done"
                        ? "bg-mint"
                        : phase === "idle"
                          ? "bg-faint"
                          : "animate-pulse bg-ember",
                )}
              />
              <span className="truncate text-[12.5px] font-medium text-cream">
                Rate limit the orders API
              </span>
              <span className="ml-auto hidden items-center gap-2 font-mono text-[10px] text-[#7d7367] sm:flex">
                <span className="rounded border border-line px-1.5 py-0.5">build</span>
                <span className="rounded border border-line px-1.5 py-0.5">big-pickle</span>
              </span>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
              {phase === "idle" ? (
                <div className="flex h-full min-h-[380px] flex-col items-center justify-center text-center">
                  <VulcanTile className="size-11 rounded-[13px]" />
                  <h3 className="mt-4 font-display text-[19px] font-semibold tracking-[-0.02em] text-cream">
                    What should we build?
                  </h3>
                  <p className="mt-1 max-w-[300px] text-[12.5px] leading-relaxed text-[#9d9284]">
                    Describe the outcome. Vulcan will plan, edit, test, and stop at anything that
                    needs you.
                  </p>
                  <button
                    type="button"
                    onClick={() => startDemo()}
                    className="btn btn-primary btn-sm mt-4"
                  >
                    <Play className="size-3.5" />
                    Run the guided prompt
                  </button>
                </div>
              ) : (
                <div className="mx-auto flex max-w-[620px] flex-col gap-4">
                  {showUserMessage ? (
                    <div className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-br-md border border-line bg-white/[0.055] px-3.5 py-2 text-[12.5px] leading-relaxed text-cream">
                        {prompt}
                      </div>
                    </div>
                  ) : null}

                  {showUserMessage ? (
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center gap-2 text-[11px] text-[#9d9284]">
                        <span className="flex size-5 items-center justify-center rounded-md bg-[#ff8a30]/15 text-ember">
                          <Sparkles className="size-3" />
                        </span>
                        {phase === "running"
                          ? stage === 1
                            ? "Thinking…"
                            : "Applying edits…"
                          : phase === "approval"
                            ? "Waiting for your approval"
                            : phase === "testing"
                              ? "Running tests…"
                              : phase === "denied"
                                ? "Paused"
                                : "Ready for review"}
                      </div>

                      {stage >= 1 ? (
                        <div className="stream-line rounded-xl border border-line bg-white/[0.025] px-3.5 py-2.5">
                          <div className="mb-1.5 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-[#8d8172]">
                            <span className="size-1.5 rotate-45 bg-ember" />
                            Reasoning
                          </div>
                          <div className="space-y-1 text-[11.5px] leading-relaxed text-[#a99d8e]">
                            {REASONING_LINES.map((line, index) => (
                              <div key={line} className="flex gap-2">
                                <span className="font-mono text-[10px] text-[#6f665b]">0{index + 1}</span>
                                <span className={index === 0 && stage === 1 ? "typing-caret" : undefined}>
                                  {line}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      {stage >= 1 ? (
                        <div className="stream-line flex items-center gap-2 rounded-lg border border-line bg-black/20 px-3 py-1.5 font-mono text-[11px] text-[#c5b9a8]">
                          <FileText className="size-3.5 shrink-0 text-[#8d8172]" />
                          <span className="truncate">read</span>
                          <span className="truncate text-[#8d8172]">src/routes/orders.ts</span>
                          <span className="ml-auto text-[10px] text-mint">done</span>
                        </div>
                      ) : null}

                      {stage >= 2 ? (
                        <>
                          <p className="stream-line text-[12.5px] leading-relaxed text-[#d7ccbd]">
                            No limiter exists yet. I&apos;m adding a small token-bucket limiter and
                            wiring it onto <code className="font-mono text-[11.5px] text-gold">GET /orders</code>.
                            {customPrompt ? " (This scripted preview walks through the rate-limit task.)" : ""}
                          </p>
                          <div className="stream-line grid gap-1.5">
                            <div className="flex items-center gap-2 rounded-lg border border-line bg-black/20 px-3 py-1.5 font-mono text-[11px] text-[#c5b9a8]">
                              <FileText className="size-3.5 shrink-0 text-[#8d8172]" />
                              <span>write</span>
                              <span className="truncate text-[#8d8172]">src/server/rateLimit.ts</span>
                              <span className="ml-auto shrink-0 text-mint">+42</span>
                            </div>
                            <div className="flex items-center gap-2 rounded-lg border border-line bg-black/20 px-3 py-1.5 font-mono text-[11px] text-[#c5b9a8]">
                              <FileText className="size-3.5 shrink-0 text-[#8d8172]" />
                              <span>edit</span>
                              <span className="truncate text-[#8d8172]">src/routes/orders.ts</span>
                              <span className="ml-auto shrink-0 text-mint">+6</span>
                              <span className="shrink-0 text-coral">-1</span>
                            </div>
                          </div>
                        </>
                      ) : null}

                      {showApproval ? (
                        <div
                          className={cn(
                            "stream-line rounded-xl border p-3.5",
                            approval === "pending"
                              ? "border-amber/30 bg-[#ff8a30]/[0.07]"
                              : approval === "allowed"
                                ? "border-mint/25 bg-mint/[0.06]"
                                : "border-coral/25 bg-coral/[0.06]",
                          )}
                        >
                          <div className="flex items-start gap-2.5">
                            <span
                              className={cn(
                                "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border",
                                approval === "pending"
                                  ? "approval-ring border-amber/30 bg-amber/10 text-amber"
                                  : approval === "allowed"
                                    ? "border-mint/25 bg-mint/10 text-mint"
                                    : "border-coral/25 bg-coral/10 text-coral",
                              )}
                            >
                              {approval === "pending" ? (
                                <ShieldAlert className="size-3.5" />
                              ) : approval === "allowed" ? (
                                <ShieldCheck className="size-3.5" />
                              ) : (
                                <X className="size-3.5" />
                              )}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[12px] font-medium text-cream">
                                  {approval === "pending"
                                    ? "Approval needed — run a shell command"
                                    : approval === "allowed"
                                      ? "Approved once"
                                      : "Denied"}
                                </span>
                                <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-[#a99d8e]">
                                  shell
                                </span>
                              </div>
                              <code className="mt-1.5 block break-all rounded-md bg-black/35 px-2 py-1.5 font-mono text-[11px] text-gold">
                                npm test -- rateLimit
                              </code>
                              {approval === "pending" ? (
                                <div className="mt-2.5 flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={allowOnce}
                                    className="btn btn-primary btn-sm h-8 px-3 text-[11.5px]"
                                  >
                                    Allow once
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => startDemo()}
                                    className="btn btn-ghost btn-sm h-8 px-3 text-[11.5px]"
                                  >
                                    Always allow
                                  </button>
                                  <button
                                    type="button"
                                    onClick={deny}
                                    className="btn btn-ghost btn-sm h-8 border-coral/25 px-3 text-[11.5px] text-coral"
                                  >
                                    Deny
                                  </button>
                                </div>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      ) : null}

                      {showTests ? (
                        <div className="stream-line flex items-center gap-2 rounded-lg border border-line bg-black/20 px-3 py-1.5 font-mono text-[11px] text-[#c5b9a8]">
                          <SquareTerminal className="size-3.5 shrink-0 text-[#8d8172]" />
                          <span>shell</span>
                          <span className="truncate text-[#8d8172]">npm test -- rateLimit</span>
                          <span
                            className={cn(
                              "ml-auto flex shrink-0 items-center gap-1 text-[10px]",
                              testPassed ? "text-mint" : "text-amber",
                            )}
                          >
                            {testPassed ? (
                              <Check className="size-3" />
                            ) : (
                              <LoaderCircle className="size-3 animate-spin" />
                            )}
                            {testPassed ? "passed" : "running"}
                          </span>
                        </div>
                      ) : null}

                      {phase === "review" || phase === "done" ? (
                        <div className="stream-line space-y-2">
                          <p className="text-[12.5px] leading-relaxed text-[#d7ccbd]">
                            {phase === "done"
                              ? "Review accepted. The working tree is ready for your commit."
                              : "Tests pass — 6 green. 2 files changed (+48 −1). Review the diff before this lands."}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-mint/20 bg-mint/[0.05] px-3 py-2.5">
                            <FileText className="size-4 text-mint" />
                            <span className="text-[12px] font-medium text-cream">2 files changed</span>
                            <span className="font-mono text-[11px] text-mint">+48</span>
                            <span className="font-mono text-[11px] text-coral">−1</span>
                            <div className="ml-auto flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setTab("diff")}
                                className="btn btn-ghost btn-sm h-8 px-3 text-[11.5px]"
                              >
                                Review diff
                              </button>
                              {phase === "review" ? (
                                <button
                                  type="button"
                                  onClick={acceptReview}
                                  className="btn btn-primary btn-sm h-8 px-3 text-[11.5px]"
                                >
                                  Accept changes
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11.5px] text-mint">
                                  <Check className="size-3.5" /> Accepted
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : null}

                      {phase === "denied" ? (
                        <div className="stream-line space-y-2">
                          <p className="text-[12.5px] leading-relaxed text-[#d7ccbd]">
                            Understood — I won&apos;t run the tests. The two edits are still in the
                            working tree for you to inspect, and the third plan step is paused.
                          </p>
                          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-coral/20 bg-coral/[0.05] px-3 py-2.5">
                            <AlertCircle className="size-4 text-coral" />
                            <span className="text-[12px] text-cream">Tests skipped</span>
                            <div className="ml-auto flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setTab("diff")}
                                className="btn btn-ghost btn-sm h-8 px-3 text-[11.5px]"
                              >
                                Review diff
                              </button>
                              <button
                                type="button"
                                onClick={askAgain}
                                className="btn btn-primary btn-sm h-8 px-3 text-[11.5px]"
                              >
                                Ask again
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : null}

                      {isBusy ? (
                        <div className="flex items-center gap-2 text-[11px] text-[#8d8172]">
                          <span className="size-2 animate-pulse rounded-full bg-ember" />
                          {phase === "testing" ? "Streaming test output in Jobs…" : "Engine stream active…"}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            {/* composer */}
            <div className="shrink-0 border-t border-line px-3.5 py-3">
              <form
                onSubmit={handleSubmit}
                className="rounded-xl border border-line bg-white/[0.035] p-2.5 transition-colors focus-within:border-ember/35"
              >
                <div className="flex items-end gap-2">
                  <span className="mb-0.5 grid size-6 shrink-0 place-items-center rounded-md text-[#8d8172]">
                    <Lock className="size-3.5" />
                  </span>
                  <input
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    disabled={!canPrompt}
                    aria-label="Demo prompt"
                    placeholder={
                      phase === "approval"
                        ? "Respond to the approval card above…"
                        : phase === "running" || phase === "testing"
                          ? "The agent is working…"
                          : "Send another prompt to replay the demo"
                    }
                    className="h-7 min-w-0 flex-1 bg-transparent text-[12.5px] text-cream outline-none placeholder:text-[#6f665b] disabled:cursor-default"
                  />
                  <button
                    type="submit"
                    disabled={!canPrompt || !draft.trim()}
                    aria-label="Send demo prompt"
                    className="grid size-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-amber to-ember text-[#1b0d04] transition-transform hover:scale-105 disabled:cursor-default disabled:opacity-30"
                  >
                    <Send className="size-3.5" />
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-2 pl-8 text-[10.5px] text-[#7d7367]">
                  <span className="inline-flex items-center gap-1 rounded border border-line px-1.5 py-0.5">
                    <ShieldCheck className="size-3" /> Ask before changes
                  </span>
                  <span className="hidden sm:inline">Scripted locally · no network</span>
                </div>
              </form>
            </div>
          </section>

          {/* side pane */}
          <aside className="flex min-w-0 flex-col border-t border-line bg-[#0f0e0c] md:col-span-2 xl:col-span-1 xl:border-l xl:border-t-0">
            <div className="flex h-10 shrink-0 items-center gap-0.5 overflow-x-auto border-b border-line px-2 scrollbar-none">
              {tabs.map((item) => {
                const Icon = item.icon
                const active = tab === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={cn("demo-tab", active && "is-active")}
                  >
                    <Icon className="size-3.5" />
                    {item.label}
                    {item.count ? (
                      <span className="font-mono text-[9.5px] text-[#8d8172]">{item.count}</span>
                    ) : null}
                  </button>
                )
              })}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
              {tab === "plan" ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8d8172]">
                      Plan
                    </span>
                    <span className="font-mono text-[10px] text-[#8d8172]">
                      {planSteps.filter((step) => step.status === "done").length}/3
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {planSteps.map((step) => (
                      <div
                        key={step.label}
                        className="flex items-start gap-2 rounded-lg border border-line bg-white/[0.025] px-2.5 py-2"
                      >
                        <span className="mt-0.5 shrink-0">
                          {step.status === "done" ? (
                            <Check className="size-3.5 text-mint" />
                          ) : step.status === "running" ? (
                            <LoaderCircle className="size-3.5 animate-spin text-ember" />
                          ) : step.status === "skipped" ? (
                            <X className="size-3.5 text-coral" />
                          ) : (
                            <Circle className="size-3 text-[#6f665b]" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[11.5px] leading-snug text-cream">
                            {step.label}
                          </span>
                          <span className="mt-0.5 block truncate font-mono text-[10px] text-[#7d7367]">
                            {step.detail}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="text-[10.5px] leading-relaxed text-[#7d7367]">
                    Plan steps come from the agent&apos;s todo tool calls — they update as work
                    moves, not from a separate checklist.
                  </p>
                </div>
              ) : null}

              {tab === "diff" ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8d8172]">
                      Working tree
                    </span>
                    {diffCount > 0 ? (
                      <span className="font-mono text-[10px] text-mint">+48</span>
                    ) : null}
                  </div>
                  {diffCount === 0 ? (
                    <div className="rounded-lg border border-line bg-white/[0.02] px-3 py-5 text-center text-[11px] text-[#7d7367]">
                      {phase === "idle"
                        ? "Start the demo to see the diff."
                        : "No edits yet — the agent is still reading."}
                    </div>
                  ) : (
                    DIFF_FILES.map((file) => (
                      <div key={file.path} className="overflow-hidden rounded-lg border border-line bg-black/20">
                        <div className="flex items-center gap-2 border-b border-line px-2.5 py-1.5">
                          <FileText className="size-3 text-[#8d8172]" />
                          <span className="truncate font-mono text-[10.5px] text-[#d7ccbd]">
                            {file.path}
                          </span>
                          <span className="ml-auto shrink-0 font-mono text-[9.5px] text-mint">
                            +{file.additions}
                          </span>
                          {file.deletions > 0 ? (
                            <span className="shrink-0 font-mono text-[9.5px] text-coral">
                              −{file.deletions}
                            </span>
                          ) : null}
                        </div>
                        <div className="overflow-x-auto py-1 font-mono text-[10px] leading-[1.65]">
                          {file.lines.map((line, index) => (
                            <div
                              key={`${file.path}-${index}`}
                              className={cn(
                                "flex whitespace-pre px-2",
                                line.kind === "add" && "diff-line-added text-[#c8e8d6]",
                                line.kind === "remove" && "diff-line-removed text-[#f2c1c1]",
                                line.kind === "context" && "text-[#8f8578]",
                              )}
                            >
                              <span className="mr-2 inline-block w-4 shrink-0 select-none text-right text-[#5f574d]">
                                {line.kind === "add" ? "+" : line.kind === "remove" ? "−" : " "}
                              </span>
                              <span>{line.text || " "}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : null}

              {tab === "jobs" ? (
                <div ref={jobRef} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8d8172]">
                      Background jobs
                    </span>
                    <span className="font-mono text-[10px] text-[#8d8172]">
                      {jobCount}/1
                    </span>
                  </div>
                  {jobStatus === "idle" ? (
                    <div className="rounded-lg border border-line bg-white/[0.02] px-3 py-5 text-center text-[11px] leading-relaxed text-[#7d7367]">
                      {phase === "approval"
                        ? "A shell job is waiting on your approval in the chat."
                        : phase === "idle"
                          ? "No background jobs yet."
                          : "No jobs running for this task."}
                    </div>
                  ) : (
                    <div className="overflow-hidden rounded-lg border border-line bg-black/25">
                      <div className="flex items-center gap-2 border-b border-line px-2.5 py-2">
                        <SquareTerminal className="size-3.5 text-[#8d8172]" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-mono text-[10.5px] text-cream">
                            npm test -- rateLimit
                          </div>
                          <div className="text-[9.5px] text-[#7d7367]">shell · this task</div>
                        </div>
                        <span
                          className={cn(
                            "inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[9.5px] uppercase",
                            jobStatus === "running"
                              ? "bg-amber/15 text-amber"
                              : jobStatus === "passed"
                                ? "bg-mint/15 text-mint"
                                : "bg-coral/10 text-coral",
                          )}
                        >
                          {jobStatus === "running" ? (
                            <LoaderCircle className="size-2.5 animate-spin" />
                          ) : jobStatus === "passed" ? (
                            <Check className="size-2.5" />
                          ) : (
                            <X className="size-2.5" />
                          )}
                          {jobStatus}
                        </span>
                      </div>
                      {jobStatus === "skipped" ? (
                        <div className="px-2.5 py-2 text-[10.5px] text-[#8d8172]">
                          Not started — the approval was denied.
                        </div>
                      ) : (
                        <div className="demo-scan max-h-48 overflow-y-auto px-2.5 py-2 font-mono text-[10px] leading-[1.7] text-[#b8ad9f]">
                          {terminalLines.map((line, index) => (
                            <div
                              key={`${line}-${index}`}
                              className={cn(
                                line.startsWith(" ✓") && "text-mint",
                                line.startsWith(" Test") || line.includes("Tests") ? "text-cream" : "",
                                !line && "h-2",
                              )}
                            >
                              {line || "\u00a0"}
                            </div>
                          ))}
                          {jobStatus === "running" ? (
                            <span className="inline-block h-3 w-1.5 animate-pulse bg-ember align-middle" />
                          ) : null}
                        </div>
                      )}
                    </div>
                  )}
                  <p className="text-[10.5px] leading-relaxed text-[#7d7367]">
                    Jobs stream shell output live, support cancellation, and can open subagent
                    child sessions.
                  </p>
                </div>
              ) : null}

              {tab === "terminal" ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8d8172]">
                      Terminal
                    </span>
                    <span className="inline-flex items-center gap-1 text-[9.5px] text-[#7d7367]">
                      <span className="status-dot" /> PTY ready
                    </span>
                  </div>
                  <div className="min-h-[230px] rounded-lg border border-line bg-black/33 p-3 font-mono text-[10.5px] leading-[1.75] text-[#c5b9a8]">
                    {terminalLines.length === 0 ? (
                      <div className="space-y-1 text-[#7d7367]">
                        <div>Vulcan terminal · checkout-api</div>
                        <div>
                          <span className="text-mint">➜</span>{" "}
                          <span className="text-blue">checkout-api</span> git status
                        </div>
                        <div className="text-[#b8ad9f]">On branch feat/rate-limit</div>
                        <div className="text-[#b8ad9f]">nothing to commit, working tree clean</div>
                        <div>
                          <span className="text-mint">➜</span>{" "}
                          <span className="text-blue">checkout-api</span>{" "}
                          <span className="typing-caret text-cream" />
                        </div>
                      </div>
                    ) : (
                      <>
                        {terminalLines.map((line, index) => (
                          <div
                            key={`${line}-${index}`}
                            className={cn(
                              line.startsWith(" ✓") && "text-mint",
                              line.startsWith("$") && "text-gold",
                              !line && "h-2",
                            )}
                          >
                            {line || "\u00a0"}
                          </div>
                        ))}
                        {jobStatus === "passed" ? (
                          <div className="mt-1">
                            <span className="text-mint">➜</span>{" "}
                            <span className="text-blue">checkout-api</span>{" "}
                            <span className="typing-caret" />
                          </div>
                        ) : null}
                      </>
                    )}
                  </div>
                  <p className="text-[10.5px] leading-relaxed text-[#7d7367]">
                    A real PTY lives in the Terminal tab and bottom panel; closing the panel keeps
                    the shell alive.
                  </p>
                </div>
              ) : null}
            </div>
          </aside>
        </div>

        {toast ? (
          <div className="route-fade pointer-events-none absolute inset-x-0 bottom-5 z-10 mx-auto flex w-fit items-center gap-2 rounded-full border border-mint/25 bg-[#121b15]/95 px-4 py-2 text-[12px] text-mint shadow-lg">
          <Check className="size-3.5" />
          {toast}
        </div>
        ) : null}
      </div>
    </div>
  )
}
