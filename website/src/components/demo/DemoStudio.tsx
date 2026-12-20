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
    additions: 42,
    deletions: 0,
    lines: [
      { kind: "add", text: "type Bucket = { tokens: number; updatedAt: number }" },
      { kind: "add", text: "" },
      { kind: "add", text: "export function createRateLimiter(options: {" },
      { kind: "add", text: "  capacity: number" },
      { kind: "add", text: "  refillPerSecond: number" },
      { kind: "add", text: "}) {" },
      { kind: "add", text: "  const buckets = new Map<string, Bucket>()" },
      { kind: "context", text: "  // … token bucket implementation" },
    ],
  },
  {
    path: "src/routes/orders.ts",
    additions: 6,
    deletions: 1,
    lines: [
      { kind: "context", text: 'import { Router } from "express"' },
      { kind: "remove", text: 'import { listOrders } from "../db/orders"' },
      { kind: "add", text: 'import { listOrders } from "../db/orders"' },
      { kind: "add", text: 'import { createRateLimiter } from "../server/rateLimit"' },
      { kind: "add", text: "" },
      { kind: "add", text: "const limiter = createRateLimiter({ capacity: 60, refillPerSecond: 1 })" },
      { kind: "add", text: "" },
      { kind: "add", text: 'router.get("/orders", limiter, async (req, res) => {' },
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
  const rootRef = useRef<HTMLDivElement | null>(null)
  const startedRef = useRef(false)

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

  useEffect(() => {
    const node = rootRef.current
    if (!node) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !startedRef.current) {
          startedRef.current = true
          io.disconnect()
          window.setTimeout(() => {
            setPhase((current) => {
              if (current !== "idle") return current
              setStage(1)
              setApproval("pending")
              setTab("plan")
              setJobStatus("idle")
              setTerminalLines([])
              return "running"
            })
          }, 450)
        }
      },
      { threshold: 0.25 },
    )
    io.observe(node)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (phase !== "running") return
    const delays: Record<number, number> = { 1: 900, 2: 1150, 3: 650 }
    const delay = delays[stage]
    if (!delay) return
    const timer = window.setTimeout(() => {
      if (stage === 1) setStage(2)
      else if (stage === 2) setStage(3)
      else if (stage === 3) setPhase("approval")
    }, delay)
    return () => window.clearTimeout(timer)
  }, [phase, stage])

  useEffect(() => {
    if (phase !== "testing") return
    setJobStatus("running")
    const timers: number[] = []
    TEST_LINES.forEach((line, index) => {
      timers.push(
        window.setTimeout(() => setTerminalLines((current) => [...current, line]), 220 + index * 160),
      )
    })
    timers.push(
      window.setTimeout(() => {
        setJobStatus("passed")
        setPhase("review")
      }, 220 + TEST_LINES.length * 160 + 360),
    )
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [phase])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3000)
    return () => window.clearTimeout(timer)
  }, [toast])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = draft.trim()
    if (!value) return
    setDraft("")
    startDemo(value)
  }

  const isBusy = phase === "running" || phase === "testing"
  const canPrompt = phase === "idle" || phase === "review" || phase === "done" || phase === "denied"
  const showReadStep = stage >= 1
  const showEdits = stage >= 2
  const showApproval = stage >= 3
  const showTests = approval === "allowed"
  const testPassed = jobStatus === "passed"
  const diffCount = showEdits ? 2 : 0
  const jobCount = approval === "allowed" ? 1 : 0
  const customPrompt = prompt.trim().toLowerCase() !== DEFAULT_PROMPT.toLowerCase()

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

  const tabs: Array<{ id: DemoTab; label: string; icon: typeof ListChecks; count?: number }> = [
    { id: "plan", label: "Plan", icon: ListChecks, count: phase !== "idle" ? 3 : undefined },
    { id: "diff", label: "Diff", icon: GitBranch, count: diffCount || undefined },
    { id: "jobs", label: "Jobs", icon: Activity, count: jobCount || undefined },
    { id: "terminal", label: "Terminal", icon: SquareTerminal },
  ]

  return (
    <div ref={rootRef} className="demo-shell">
      <div className="demo-window">
        <div className="flex h-10 items-center gap-3 border-b border-white/10 bg-white/[0.02] px-3.5">
          <div className="flex gap-1.5">
            <span className="size-2 rounded-full bg-white/15" />
            <span className="size-2 rounded-full bg-white/15" />
            <span className="size-2 rounded-full bg-white/15" />
          </div>
          <div className="mx-auto flex items-center gap-2 rounded-md border border-white/10 bg-black/30 px-2.5 py-1 font-mono text-[10.5px] text-white/55">
            <VulcanTile className="size-4 rounded-[5px]" />
            Rate limit the orders API
            <span className="hidden rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-white/60 sm:inline">
              SIMULATED
            </span>
          </div>
          <button
            type="button"
            onClick={() => startDemo()}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11.5px] text-white/55 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Replay interactive demo"
          >
            <RotateCcw className="size-3" />
            Replay
          </button>
        </div>

        <div className="grid min-h-[540px] grid-cols-1 md:grid-cols-[168px_minmax(0,1fr)] xl:grid-cols-[168px_minmax(0,1fr)_286px]">
          {/* Sidebar */}
          <aside className="hidden flex-col border-r border-white/10 bg-[#0e0e0d] md:flex">
            <div className="flex items-center gap-2 px-3 pb-2 pt-3.5">
              <VulcanTile className="size-6 rounded-[7px]" />
              <span className="text-[14px] font-semibold tracking-[-0.02em] text-white/90">Vulcan</span>
            </div>
            <div className="px-2 pt-2">
              <button
                type="button"
                onClick={() => startDemo()}
                className="demo-sidebar-row w-full text-left"
              >
                <MessageSquarePlus className="size-3.5" />
                New task
                <span className="ml-auto font-mono text-[9.5px] text-white/30">Ctrl+N</span>
              </button>
              <div className="demo-sidebar-row">
                <Clock3 className="size-3.5" />
                Automations
              </div>
              <div className="demo-sidebar-row">
                <Sparkles className="size-3.5" />
                Plugins
              </div>
            </div>
            <div className="mx-3 my-3 h-px bg-white/10" />
            <div className="flex items-center justify-between px-3.5 pb-1.5 text-[11.5px] text-white/45">
              Task list
              <span className="flex gap-1 text-white/25">
                <Circle className="size-2.5" />
                <Circle className="size-2.5" />
              </span>
            </div>
            <div className="flex-1 overflow-hidden px-2 pt-1">
              <div className="mb-1 flex items-center gap-1.5 px-2 py-1 text-[10px] uppercase tracking-wider text-white/30">
                <Folder className="size-3" />
                Projects
              </div>
              <div className="flex items-center gap-2 rounded-md px-2 py-1 text-[12px] text-white/50">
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
                {isBusy ? (
                  <LoaderCircle className="size-3.5 shrink-0 animate-spin" />
                ) : phase === "approval" ? (
                  <Clock3 className="size-3.5 shrink-0 text-[#ffb45c]" />
                ) : phase === "review" || phase === "done" ? (
                  <Check className="size-3.5 shrink-0 text-[#6fd39a]" />
                ) : phase === "denied" ? (
                  <X className="size-3.5 shrink-0 text-[#ff7b7b]" />
                ) : (
                  <Circle className="size-3 shrink-0 text-white/30" />
                )}
                <span className="truncate">Rate limit the orders API</span>
              </button>
              <div className="demo-sidebar-row ml-3 w-[calc(100%-12px)] opacity-55">
                <Circle className="size-3 shrink-0" />
                <span className="truncate">Explain the last diff</span>
              </div>
              <div className="demo-sidebar-row ml-3 w-[calc(100%-12px)] opacity-55">
                <Circle className="size-3 shrink-0" />
                <span className="truncate">Audit bundle size</span>
              </div>
              <p className="mt-4 px-2 text-[10.5px] leading-relaxed text-white/35">
                Scripted preview. Only the active task runs, locally in your browser — no network,
                no API key.
              </p>
            </div>
            <div className="flex items-center gap-2 border-t border-white/10 px-3 py-2.5">
              <VulcanTile className="size-6 rounded-[7px]" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11.5px] font-medium text-white/85">Vulcan</div>
                <div className="truncate text-[9.5px] text-white/35">Local workspace</div>
              </div>
              <Settings2 className="size-3.5 text-white/40" />
            </div>
          </aside>

          {/* Chat column */}
          <section className="flex min-w-0 flex-col border-white/10 xl:border-r">
            <div className="flex h-10 shrink-0 items-center gap-2 border-b border-white/10 px-3.5">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  phase === "approval"
                    ? "bg-[#ffb45c]"
                    : phase === "denied"
                      ? "bg-[#ff7b7b]"
                      : phase === "review" || phase === "done"
                        ? "bg-[#6fd39a]"
                        : phase === "idle"
                          ? "bg-white/30"
                          : "animate-pulse bg-[#80beff]",
                )}
              />
              <span className="truncate text-[12.5px] font-medium text-white/90">
                Rate limit the orders API
              </span>
              <span className="ml-auto hidden items-center gap-1.5 font-mono text-[10px] text-white/35 sm:flex">
                <span className="rounded border border-white/10 px-1.5 py-0.5">build</span>
                <span className="rounded border border-white/10 px-1.5 py-0.5">big-pickle</span>
              </span>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
              {phase === "idle" ? (
                <div className="flex h-full min-h-[380px] flex-col items-center justify-center text-center">
                  <VulcanTile className="size-10 rounded-[11px]" />
                  <h3 className="mt-4 text-[18px] font-semibold tracking-[-0.02em] text-white/90">
                    What should we build?
                  </h3>
                  <p className="mt-1 max-w-[300px] text-[12.5px] leading-relaxed text-white/45">
                    Describe the outcome. Vulcan will plan, edit, test, and stop at anything that
                    needs you.
                  </p>
                  <button type="button" onClick={() => startDemo()} className="btn btn-sm mt-4 bg-white text-ink hover:bg-white/90">
                    <Play className="size-3.5" />
                    Run the guided prompt
                  </button>
                </div>
              ) : (
                <div className="mx-auto flex max-w-[620px] flex-col gap-4">
                  <div className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-md border border-white/10 bg-white/[0.06] px-3.5 py-2 text-[12.5px] leading-relaxed text-white/90">
                      {prompt}
                    </div>
                  </div>

                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2 text-[11px] text-white/45">
                      <span className="flex size-5 items-center justify-center rounded-md bg-white/10 text-white/70">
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
                      <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                        <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/35">
                          Reasoning
                        </div>
                        <div className="space-y-1 text-[11.5px] leading-relaxed text-white/55">
                          {REASONING_LINES.map((line, index) => (
                            <div key={line} className="flex gap-2">
                              <span className="font-mono text-[10px] text-white/25">0{index + 1}</span>
                              <span className={index === 0 && stage === 1 ? "demo-cursor" : undefined}>{line}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {stage >= 1 ? (
                      <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/25 px-3 py-1.5 font-mono text-[11px] text-white/70">
                        <FileText className="size-3.5 shrink-0 text-white/35" />
                        read <span className="truncate text-white/45">src/routes/orders.ts</span>
                        <span className="ml-auto text-[10px] text-[#6fd39a]">done</span>
                      </div>
                    ) : null}

                    {stage >= 2 ? (
                      <>
                        <p className="text-[12.5px] leading-relaxed text-white/80">
                          No limiter exists yet. I&apos;m adding a small token-bucket limiter and wiring it
                          onto <code className="font-mono text-[11.5px] text-[#b9d7ff]">GET /orders</code>.
                          {customPrompt ? " (This preview walks through the rate-limit task.)" : ""}
                        </p>
                        <div className="grid gap-1.5">
                          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/25 px-3 py-1.5 font-mono text-[11px] text-white/70">
                            <FileText className="size-3.5 shrink-0 text-white/35" />
                            write <span className="truncate text-white/45">src/server/rateLimit.ts</span>
                            <span className="ml-auto text-[#6fd39a]">+42</span>
                          </div>
                          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/25 px-3 py-1.5 font-mono text-[11px] text-white/70">
                            <FileText className="size-3.5 shrink-0 text-white/35" />
                            edit <span className="truncate text-white/45">src/routes/orders.ts</span>
                            <span className="ml-auto text-[#6fd39a]">+6</span>
                            <span className="text-[#ff7b7b]">−1</span>
                          </div>
                        </div>
                      </>
                    ) : null}

                    {showApproval ? (
                      <div
                        className={cn(
                          "rounded-xl border p-3.5",
                          approval === "pending"
                            ? "border-[#ffb45c]/30 bg-[#ffb45c]/[0.06]"
                            : approval === "allowed"
                              ? "border-[#6fd39a]/25 bg-[#6fd39a]/[0.05]"
                              : "border-[#ff7b7b]/25 bg-[#ff7b7b]/[0.05]",
                        )}
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className={cn(
                              "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border",
                              approval === "pending"
                                ? "demo-pulse border-[#ffb45c]/30 bg-[#ffb45c]/10 text-[#ffb45c]"
                                : approval === "allowed"
                                  ? "border-[#6fd39a]/25 bg-[#6fd39a]/10 text-[#6fd39a]"
                                  : "border-[#ff7b7b]/25 bg-[#ff7b7b]/10 text-[#ff7b7b]",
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
                              <span className="text-[12px] font-medium text-white/90">
                                {approval === "pending"
                                  ? "Approval needed — run a shell command"
                                  : approval === "allowed"
                                    ? "Approved once"
                                    : "Denied"}
                              </span>
                              <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-white/50">
                                shell
                              </span>
                            </div>
                            <code className="mt-1.5 block break-all rounded-md bg-black/35 px-2 py-1.5 font-mono text-[11px] text-white/75">
                              npm test -- rateLimit
                            </code>
                            {approval === "pending" ? (
                              <div className="mt-2.5 flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setApproval("allowed")
                                    setPhase("testing")
                                    setTab("jobs")
                                  }}
                                  className="btn btn-sm h-8 bg-white px-3 text-[11.5px] text-ink hover:bg-white/90"
                                >
                                  Allow once
                                </button>
                                <button
                                  type="button"
                                  onClick={() => startDemo()}
                                  className="btn btn-sm h-8 border border-white/15 bg-transparent px-3 text-[11.5px] text-white/80 hover:bg-white/10"
                                >
                                  Always allow
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setApproval("denied")
                                    setPhase("denied")
                                    setJobStatus("skipped")
                                  }}
                                  className="btn btn-sm h-8 border border-white/15 bg-transparent px-3 text-[11.5px] text-white/70 hover:bg-white/10"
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
                      <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/25 px-3 py-1.5 font-mono text-[11px] text-white/70">
                        <SquareTerminal className="size-3.5 shrink-0 text-white/35" />
                        shell <span className="truncate text-white/45">npm test -- rateLimit</span>
                        <span className={cn("ml-auto flex shrink-0 items-center gap-1 text-[10px]", testPassed ? "text-[#6fd39a]" : "text-[#ffb45c]")}>
                          {testPassed ? <Check className="size-3" /> : <LoaderCircle className="size-3 animate-spin" />}
                          {testPassed ? "passed" : "running"}
                        </span>
                      </div>
                    ) : null}

                    {phase === "review" || phase === "done" ? (
                      <div className="space-y-2">
                        <p className="text-[12.5px] leading-relaxed text-white/80">
                          {phase === "done"
                            ? "Review accepted. The working tree is ready for your commit."
                            : "Tests pass — 6 green. 2 files changed (+48 −1). Review the diff before this lands."}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#6fd39a]/20 bg-[#6fd39a]/[0.05] px-3 py-2.5">
                          <FileText className="size-4 text-[#6fd39a]" />
                          <span className="text-[12px] font-medium text-white/90">2 files changed</span>
                          <span className="font-mono text-[11px] text-[#6fd39a]">+48</span>
                          <span className="font-mono text-[11px] text-[#ff7b7b]">−1</span>
                          <div className="ml-auto flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setTab("diff")}
                              className="btn btn-sm h-8 border border-white/15 bg-transparent px-3 text-[11.5px] text-white/85 hover:bg-white/10"
                            >
                              Review diff
                            </button>
                            {phase === "review" ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setPhase("done")
                                  setToast("Review accepted — changes are ready to commit.")
                                }}
                                className="btn btn-sm h-8 bg-white px-3 text-[11.5px] text-ink hover:bg-white/90"
                              >
                                Accept changes
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11.5px] text-[#6fd39a]">
                                <Check className="size-3.5" /> Accepted
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {phase === "denied" ? (
                      <div className="space-y-2">
                        <p className="text-[12.5px] leading-relaxed text-white/80">
                          Understood — I won&apos;t run the tests. The two edits are still in the working
                          tree for you to inspect, and the third plan step is paused.
                        </p>
                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#ff7b7b]/20 bg-[#ff7b7b]/[0.05] px-3 py-2.5">
                          <AlertCircle className="size-4 text-[#ff7b7b]" />
                          <span className="text-[12px] text-white/90">Tests skipped</span>
                          <div className="ml-auto flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setTab("diff")}
                              className="btn btn-sm h-8 border border-white/15 bg-transparent px-3 text-[11.5px] text-white/85 hover:bg-white/10"
                            >
                              Review diff
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setApproval("pending")
                                setPhase("approval")
                              }}
                              className="btn btn-sm h-8 bg-white px-3 text-[11.5px] text-ink hover:bg-white/90"
                            >
                              Ask again
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              )}
            </div>

            <div className="shrink-0 border-t border-white/10 px-3.5 py-3">
              <form
                onSubmit={handleSubmit}
                className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5 transition-colors focus-within:border-white/25"
              >
                <div className="flex items-end gap-2">
                  <Lock className="mb-1 size-3.5 shrink-0 text-white/35" />
                  <input
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    disabled={!canPrompt}
                    aria-label="Demo prompt"
                    placeholder={
                      phase === "approval"
                        ? "Respond to the approval card above…"
                        : isBusy
                          ? "The agent is working…"
                          : "Send another prompt to replay the demo"
                    }
                    className="h-7 min-w-0 flex-1 bg-transparent text-[12.5px] text-white/90 outline-none placeholder:text-white/30 disabled:cursor-default"
                  />
                  <button
                    type="submit"
                    disabled={!canPrompt || !draft.trim()}
                    aria-label="Send demo prompt"
                    className="grid size-7 shrink-0 place-items-center rounded-lg bg-white text-ink transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-30"
                  >
                    <Send className="size-3.5" />
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-2 pl-5.5 text-[10.5px] text-white/35">
                  <span className="inline-flex items-center gap-1 rounded border border-white/10 px-1.5 py-0.5">
                    <ShieldCheck className="size-3" /> Ask before changes
                  </span>
                  <span className="hidden sm:inline">Scripted locally · no network</span>
                </div>
              </form>
            </div>
          </section>

          {/* Side pane */}
          <aside className="flex min-w-0 flex-col border-t border-white/10 bg-[#0e0e0d] md:col-span-2 xl:col-span-1 xl:border-l xl:border-t-0">
            <div className="flex h-10 shrink-0 items-center gap-0.5 overflow-x-auto border-b border-white/10 px-2 scrollbar-none">
              {tabs.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={cn("demo-tab", tab === item.id && "is-active")}
                  >
                    <Icon className="size-3.5" />
                    {item.label}
                    {item.count ? <span className="font-mono text-[9.5px] text-white/35">{item.count}</span> : null}
                  </button>
                )
              })}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
              {tab === "plan" ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[10.5px] uppercase tracking-wider text-white/35">
                    Plan
                    <span className="font-mono">{planSteps.filter((step) => step.status === "done").length}/3</span>
                  </div>
                  <div className="space-y-1.5">
                    {planSteps.map((step) => (
                      <div key={step.label} className="flex items-start gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2">
                        <span className="mt-0.5 shrink-0">
                          {step.status === "done" ? (
                            <Check className="size-3.5 text-[#6fd39a]" />
                          ) : step.status === "running" ? (
                            <LoaderCircle className="size-3.5 animate-spin text-[#80beff]" />
                          ) : step.status === "skipped" ? (
                            <X className="size-3.5 text-[#ff7b7b]" />
                          ) : (
                            <Circle className="size-3 text-white/25" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[11.5px] leading-snug text-white/85">{step.label}</span>
                          <span className="mt-0.5 block truncate font-mono text-[10px] text-white/35">{step.detail}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="text-[10.5px] leading-relaxed text-white/35">
                    Plan steps come from the agent&apos;s todo tool calls and update as work moves.
                  </p>
                </div>
              ) : null}

              {tab === "diff" ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[10.5px] uppercase tracking-wider text-white/35">
                    Working tree
                    {diffCount > 0 ? <span className="font-mono text-[#6fd39a]">+48</span> : null}
                  </div>
                  {diffCount === 0 ? (
                    <div className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-5 text-center text-[11px] leading-relaxed text-white/35">
                      {phase === "idle" ? "Start the demo to see the diff." : "No edits yet — the agent is still reading."}
                    </div>
                  ) : (
                    DIFF_FILES.map((file) => (
                      <div key={file.path} className="overflow-hidden rounded-lg border border-white/10 bg-black/25">
                        <div className="flex items-center gap-2 border-b border-white/10 px-2.5 py-1.5">
                          <FileText className="size-3 text-white/35" />
                          <span className="truncate font-mono text-[10.5px] text-white/70">{file.path}</span>
                          <span className="ml-auto shrink-0 font-mono text-[9.5px] text-[#6fd39a]">+{file.additions}</span>
                          {file.deletions > 0 ? <span className="shrink-0 font-mono text-[9.5px] text-[#ff7b7b]">−{file.deletions}</span> : null}
                        </div>
                        <div className="overflow-x-auto py-1 font-mono text-[10px] leading-[1.65]">
                          {file.lines.map((line, index) => (
                            <div
                              key={`${file.path}-${index}`}
                              className={cn(
                                "flex whitespace-pre px-2",
                                line.kind === "add" && "diff-add",
                                line.kind === "remove" && "diff-del",
                                line.kind === "context" && "text-white/40",
                              )}
                            >
                              <span className="mr-2 inline-block w-4 shrink-0 select-none text-right text-white/25">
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
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[10.5px] uppercase tracking-wider text-white/35">
                    Background jobs
                    <span className="font-mono">{jobCount}/1</span>
                  </div>
                  {jobStatus === "idle" ? (
                    <div className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-5 text-center text-[11px] leading-relaxed text-white/35">
                      {phase === "approval"
                        ? "A shell job is waiting on your approval in the chat."
                        : phase === "idle"
                          ? "No background jobs yet."
                          : "No jobs running for this task."}
                    </div>
                  ) : (
                    <div className="overflow-hidden rounded-lg border border-white/10 bg-black/25">
                      <div className="flex items-center gap-2 border-b border-white/10 px-2.5 py-2">
                        <SquareTerminal className="size-3.5 text-white/35" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-mono text-[10.5px] text-white/85">npm test -- rateLimit</div>
                          <div className="text-[9.5px] text-white/35">shell · this task</div>
                        </div>
                        <span
                          className={cn(
                            "inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[9px] uppercase",
                            jobStatus === "running"
                              ? "bg-[#ffb45c]/15 text-[#ffb45c]"
                              : jobStatus === "passed"
                                ? "bg-[#6fd39a]/15 text-[#6fd39a]"
                                : "bg-[#ff7b7b]/10 text-[#ff7b7b]",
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
                        <div className="px-2.5 py-2 text-[10.5px] text-white/40">Not started — the approval was denied.</div>
                      ) : (
                        <div className="demo-scan max-h-48 overflow-y-auto px-2.5 py-2 font-mono text-[10px] leading-[1.7] text-white/60">
                          {terminalLines.map((line, index) => (
                            <div
                              key={`${line}-${index}`}
                              className={cn(
                                line.startsWith(" ✓") && "text-[#6fd39a]",
                                (line.startsWith(" Test") || line.includes("Tests")) && "text-white/85",
                                !line && "h-2",
                              )}
                            >
                              {line || "\u00a0"}
                            </div>
                          ))}
                          {jobStatus === "running" ? (
                            <span className="inline-block h-3 w-1.5 animate-pulse bg-white/70 align-middle" />
                          ) : null}
                        </div>
                      )}
                    </div>
                  )}
                  <p className="text-[10.5px] leading-relaxed text-white/35">
                    Jobs stream shell output live, support cancellation, and can open subagent child sessions.
                  </p>
                </div>
              ) : null}

              {tab === "terminal" ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[10.5px] uppercase tracking-wider text-white/35">
                    Terminal
                    <span className="inline-flex items-center gap-1.5 text-[9.5px] normal-case tracking-normal text-white/35">
                      <span className="size-1.5 rounded-full bg-[#6fd39a]" /> PTY ready
                    </span>
                  </div>
                  <div className="min-h-[230px] rounded-lg border border-white/10 bg-black/35 p-3 font-mono text-[10.5px] leading-[1.75] text-white/65">
                    {terminalLines.length === 0 ? (
                      <div className="space-y-1">
                        <div className="text-white/35">Vulcan terminal · checkout-api</div>
                        <div>
                          <span className="text-[#6fd39a]">➜</span> <span className="text-[#80beff]">checkout-api</span> git status
                        </div>
                        <div>On branch feat/rate-limit</div>
                        <div>nothing to commit, working tree clean</div>
                        <div>
                          <span className="text-[#6fd39a]">➜</span> <span className="text-[#80beff]">checkout-api</span>{" "}
                          <span className="demo-cursor text-white/85" />
                        </div>
                      </div>
                    ) : (
                      <>
                        {terminalLines.map((line, index) => (
                          <div
                            key={`${line}-${index}`}
                            className={cn(line.startsWith(" ✓") && "text-[#6fd39a]", line.startsWith("$") && "text-white/85", !line && "h-2")}
                          >
                            {line || "\u00a0"}
                          </div>
                        ))}
                        {jobStatus === "passed" ? (
                          <div className="mt-1">
                            <span className="text-[#6fd39a]">➜</span> <span className="text-[#80beff]">checkout-api</span>{" "}
                            <span className="demo-cursor" />
                          </div>
                        ) : null}
                      </>
                    )}
                  </div>
                  <p className="text-[10.5px] leading-relaxed text-white/35">
                    A real PTY lives in the Terminal tab and bottom panel; closing the panel keeps the shell alive.
                  </p>
                </div>
              ) : null}
            </div>
          </aside>
        </div>

        {toast ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-5 z-10 mx-auto flex w-fit items-center gap-2 rounded-full border border-[#6fd39a]/25 bg-[#14201a] px-4 py-2 text-[12px] text-[#8ee5b5] shadow-lg">
            <Check className="size-3.5" />
            {toast}
          </div>
        ) : null}
      </div>
    </div>
  )
}
