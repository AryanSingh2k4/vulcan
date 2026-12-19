import {
  Activity,
  ArrowRight,
  Check,
  ChevronRight,
  Download,
  FileText,
  GitBranch,
  LoaderCircle,
  Play,
  ShieldAlert,
  Sparkles,
  SquareTerminal,
  Timer,
} from "lucide-react"
import { SITE } from "../../content/site"
import { useTilt } from "../../lib/hooks"
import { Link } from "../../lib/router"
import { EmberCanvas } from "../EmberCanvas"
import { VulcanTile } from "../Logo"

function HeroCockpit() {
  const tilt = useTilt<HTMLDivElement>(5)

  return (
    <div className="hero-stage relative">
      <div
        ref={tilt.ref}
        onPointerMove={tilt.onPointerMove}
        onPointerLeave={tilt.onPointerLeave}
        className="tilt-shell relative"
      >
        <div className="app-frame">
          <div className="app-titlebar">
            <VulcanTile className="size-5 rounded-[6px]" />
            <span className="font-display text-[12px] font-semibold tracking-[-0.02em] text-cream">
              Vulcan
            </span>
            <div className="mx-auto hidden items-center gap-2 rounded-md border border-line bg-black/25 px-2.5 py-0.5 text-[10.5px] text-muted sm:flex">
              <span className="truncate font-medium text-cream">Rate limit the orders API</span>
              <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[9px] text-faint">
                build
              </span>
            </div>
            <div className="ml-auto flex items-center gap-1.5 sm:ml-0">
              <span className="size-2 rounded-full bg-white/10" />
              <span className="size-2 rounded-full bg-white/10" />
              <span className="size-2 rounded-full bg-white/15" />
            </div>
          </div>

          <div className="grid grid-cols-[112px_minmax(0,1fr)] sm:grid-cols-[124px_minmax(0,1fr)_152px]">
            {/* mini sidebar */}
            <div className="hidden border-r border-line bg-[#0f0e0c] p-2 sm:block">
              <div className="space-y-0.5">
                <div className="flex h-7 items-center gap-1.5 rounded-lg bg-white/[0.07] px-2 text-[10.5px] text-cream">
                  <span className="grid size-4 place-items-center rounded border border-line text-[10px] text-ember">
                    +
                  </span>
                  New task
                </div>
                <div className="flex h-7 items-center gap-1.5 px-2 text-[10.5px] text-[#918677]">
                  <Timer className="size-3" /> Automations
                </div>
                <div className="flex h-7 items-center gap-1.5 px-2 text-[10.5px] text-[#918677]">
                  <Sparkles className="size-3" /> Plugins
                </div>
              </div>
              <div className="my-2.5 h-px bg-line" />
              <div className="px-2 pb-1 text-[9.5px] uppercase tracking-[0.12em] text-[#6f665b]">
                Task list
              </div>
              <div className="mb-1 flex items-center gap-1.5 px-2 py-1 text-[10px] text-[#7f7568]">
                <span className="size-3 rounded border border-current" /> checkout-api
              </div>
              <div className="ml-2 flex items-center gap-1.5 rounded-lg bg-white/[0.08] px-2 py-1.5 text-[10.5px] text-cream">
                <LoaderCircle className="size-3 animate-spin text-ember" />
                <span className="truncate">Rate limit…</span>
              </div>
              <div className="ml-2 mt-1 flex items-center gap-1.5 px-2 py-1.5 text-[10.5px] text-[#7f7568]">
                <span className="size-1.5 rounded-full bg-mint" />
                <span className="truncate">Fix onboarding</span>
              </div>
            </div>

            {/* mini chat */}
            <div className="flex min-h-[300px] min-w-0 flex-col bg-[#11100d] sm:min-h-[330px]">
              <div className="flex items-center gap-2 border-b border-line px-3 py-2">
                <span className="status-dot" />
                <span className="truncate text-[11px] font-medium text-cream">
                  Rate limit the orders API
                </span>
                <span className="ml-auto hidden font-mono text-[9px] text-faint md:inline">
                  0.4.1 · localhost:4319
                </span>
              </div>
              <div className="flex-1 space-y-2.5 p-3">
                <div className="flex justify-end">
                  <div className="max-w-[78%] rounded-xl rounded-br-sm border border-line bg-white/[0.055] px-2.5 py-1.5 text-[10.5px] leading-relaxed text-cream">
                    Add rate limiting to the orders API
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-[9.5px] text-[#8d8172]">
                  <span className="flex size-4 items-center justify-center rounded bg-ember/15 text-ember">
                    <Sparkles className="size-2.5" />
                  </span>
                  Thinking · reading route handlers
                </div>
                <div className="rounded-lg border border-line bg-white/[0.02] p-2 font-mono text-[9.5px] leading-relaxed text-[#a99d8e]">
                  <span className="text-ember">›</span> read{" "}
                  <span className="text-[#d7ccbd]">src/routes/orders.ts</span>
                  <span className="float-right text-mint">done</span>
                </div>
                <p className="stream-line text-[10.5px] leading-relaxed text-[#d7ccbd]">
                  Adding a token-bucket limiter and wiring it onto{" "}
                  <code className="rounded bg-white/[0.06] px-1 font-mono text-[9.5px] text-gold">
                    GET /orders
                  </code>
                  <span className="typing-caret" />
                </p>
                <div className="stream-line grid gap-1">
                  <div className="flex items-center gap-1.5 rounded-lg border border-line bg-black/20 px-2 py-1 font-mono text-[9.5px] text-[#c5b9a8]">
                    <FileText className="size-3 text-[#8d8172]" />
                    write <span className="truncate text-[#8d8172]">src/server/rateLimit.ts</span>
                    <span className="ml-auto text-mint">+42</span>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-lg border border-line bg-black/20 px-2 py-1 font-mono text-[9.5px] text-[#c5b9a8]">
                    <FileText className="size-3 text-[#8d8172]" />
                    edit <span className="truncate text-[#8d8172]">src/routes/orders.ts</span>
                    <span className="ml-auto text-mint">+6</span>
                    <span className="text-coral">−1</span>
                  </div>
                </div>
                <div className="ml-auto flex max-w-[92%] items-center gap-2 rounded-xl border border-amber/25 bg-amber/[0.07] px-2.5 py-2">
                  <span className="approval-ring grid size-5 shrink-0 place-items-center rounded-md bg-amber/15 text-amber">
                    <ShieldAlert className="size-3" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[9.5px] font-medium text-cream">Approval needed</div>
                    <div className="truncate font-mono text-[9px] text-gold">
                      npm test -- rateLimit
                    </div>
                  </div>
                  <span className="rounded-full bg-gradient-to-r from-amber to-ember px-2 py-0.5 text-[9px] font-semibold text-[#1b0d04]">
                    Allow once
                  </span>
                </div>
              </div>
              <div className="border-t border-line p-2.5">
                <div className="flex items-center gap-2 rounded-xl border border-line bg-white/[0.035] px-2.5 py-2 text-[10px] text-[#7d7367]">
                  <span className="grid size-4 place-items-center rounded border border-line">⌘</span>
                  Ask before changes
                  <span className="ml-auto inline-flex items-center gap-1 font-mono text-[9px]">
                    3% · 5.6k / 160k
                  </span>
                </div>
              </div>
            </div>

            {/* mini side pane */}
            <div className="hidden border-l border-line bg-[#0f0e0c] sm:flex sm:flex-col">
              <div className="flex items-center gap-1 border-b border-line px-2 py-2">
                <span className="rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[9px] text-cream">
                  Diff
                </span>
                <span className="px-1.5 py-0.5 text-[9px] text-[#8d8172]">Plan</span>
                <span className="px-1.5 py-0.5 text-[9px] text-[#8d8172]">Jobs</span>
                <Activity className="ml-auto size-3 text-[#6f665b]" />
              </div>
              <div className="flex-1 space-y-2 p-2">
                <div className="flex items-center gap-1.5 text-[9px] text-[#8d8172]">
                  <GitBranch className="size-3" /> Working tree
                  <span className="ml-auto font-mono text-mint">+48</span>
                </div>
                <div className="overflow-hidden rounded-lg border border-line bg-black/25">
                  <div className="flex items-center gap-1 border-b border-line px-2 py-1 font-mono text-[8.5px] text-[#c5b9a8]">
                    rateLimit.ts
                  </div>
                  <div className="space-y-0.5 py-1 font-mono text-[8px] leading-[1.5]">
                    <div className="diff-line-added px-1.5 text-[#c8e8d6]">
                      + export function createRateLimiter
                    </div>
                    <div className="diff-line-added px-1.5 text-[#c8e8d6]">
                      + const buckets = new Map()
                    </div>
                    <div className="diff-line-added px-1.5 text-[#c8e8d6]">
                      + tokens = Math.min(cap, …
                    </div>
                    <div className="px-1.5 text-[#8f8578]">{"  }"}</div>
                  </div>
                </div>
                <div className="overflow-hidden rounded-lg border border-line bg-black/25">
                  <div className="flex items-center gap-1 border-b border-line px-2 py-1 font-mono text-[8.5px] text-[#c5b9a8]">
                    orders.ts
                    <span className="ml-auto text-mint">+6</span>
                    <span className="text-coral">−1</span>
                  </div>
                  <div className="space-y-0.5 py-1 font-mono text-[8px] leading-[1.5]">
                    <div className="px-1.5 text-[#8f8578]">
                      {"  "}router.get("/orders",…
                    </div>
                    <div className="diff-line-removed px-1.5 text-[#f2c1c1]">
                      − listOrders(req, res)
                    </div>
                    <div className="diff-line-added px-1.5 text-[#c8e8d6]">
                      + limiter(req, res, next)
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 rounded-lg border border-line bg-white/[0.025] px-2 py-1.5 text-[9px] text-[#8d8172]">
                  <SquareTerminal className="size-3" />
                  <span className="truncate">npm test -- rateLimit</span>
                  <LoaderCircle className="ml-auto size-3 animate-spin text-amber" />
                </div>
                <div className="flex items-center gap-1.5 rounded-lg border border-line bg-white/[0.025] px-2 py-1.5 text-[9px] text-[#8d8172]">
                  <Check className="size-3 text-mint" />
                  <span>Plan · 2 / 3 steps</span>
                  <ChevronRight className="ml-auto size-3" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* floating receipts */}
        <div className="floating-card float-a -right-3 top-14 hidden w-[178px] p-3 sm:block lg:-right-8">
          <div className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-lg bg-mint/15 text-mint">
              <Check className="size-3.5" />
            </span>
            <div>
              <div className="text-[10.5px] font-medium text-cream">2 files changed</div>
              <div className="font-mono text-[9px] text-faint">working tree diff</div>
            </div>
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 font-mono text-[10px]">
            <span className="text-mint">+48</span>
            <span className="text-coral">−1</span>
            <span className="ml-auto h-1 w-16 overflow-hidden rounded-full bg-white/10">
              <span className="meter-bar-fill block h-full w-full rounded-full" />
            </span>
          </div>
        </div>

        <div className="floating-card float-b -left-4 bottom-16 hidden w-[168px] p-3 sm:block lg:-left-9">
          <div className="flex items-center gap-2 text-[10px] text-[#b8ad9f]">
            <span className="size-1.5 rounded-full bg-ember shadow-[0_0_10px_#ff8a30]" />
            Context window
            <span className="ml-auto font-mono text-[9.5px] text-gold">3%</span>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full w-[14%] rounded-full bg-gradient-to-r from-gold to-ember" />
          </div>
          <div className="mt-1.5 flex justify-between font-mono text-[9px] text-faint">
            <span>5.6k tokens</span>
            <span>160k limit</span>
          </div>
        </div>

        <div className="floating-card float-c -bottom-3 right-8 hidden items-center gap-2 px-3 py-2 sm:flex">
          <GitBranch className="size-3.5 text-amber" />
          <span className="font-mono text-[10px] text-cream">feat/rate-limit</span>
          <span className="rounded bg-mint/15 px-1.5 py-0.5 font-mono text-[8.5px] text-mint">
            worktree
          </span>
        </div>
      </div>
    </div>
  )
}

export function Hero() {
  return (
    <section className="hero-atmosphere relative pb-16 pt-[calc(var(--nav-h)+64px)] sm:pb-24 sm:pt-[calc(var(--nav-h)+88px)]">
      <div className="hero-grid" aria-hidden="true" />
      <div className="hero-spotlight right-[-10%] top-[-20%]" aria-hidden="true" />
      <div className="hero-spotlight bottom-[-40%] left-[-20%] opacity-25 [animation-delay:-8s]" aria-hidden="true" />
      <EmberCanvas className="opacity-80" />

      <div className="section-shell relative z-10">
        <div className="grid items-center gap-14 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,1fr)] lg:gap-10">
          <div className="max-w-[640px]">
            <div className="kicker page-enter">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-ember opacity-60" />
                <span className="relative inline-flex size-1.5 rounded-full bg-ember" />
              </span>
              Desktop agent cockpit · Windows
            </div>

            <h1 className="display-title mt-6 text-[clamp(2.85rem,7.2vw,5.4rem)] text-cream">
              <span className="block overflow-hidden pb-1">
                <span className="block animate-[rise-in_0.9s_var(--ease-out-expo)_both]">
                  The agent cockpit
                </span>
              </span>
              <span className="block overflow-hidden pb-2">
                <span className="serif-accent gradient-text-ember block animate-[rise-in_0.9s_var(--ease-out-expo)_120ms_both] pr-2 text-[1.08em]">
                  that shows its work.
                </span>
              </span>
            </h1>

            <p className="mt-6 max-w-[520px] animate-[rise-in_0.9s_var(--ease-out-expo)_240ms_both] text-[16.5px] leading-[1.72] text-muted">
              Vulcan runs a coding agent inside your project and keeps every move on the table:
              the plan, the edits, the diff, the approvals, the jobs. You stay in command from
              first prompt to final commit.
            </p>

            <div className="mt-8 flex animate-[rise-in_0.9s_var(--ease-out-expo)_340ms_both] flex-wrap items-center gap-3">
              <Link to="/download" className="btn btn-primary">
                <Download className="size-4" />
                Download for Windows
                <ArrowRight className="size-3.5 opacity-60" />
              </Link>
              <Link to="/#demo" className="btn btn-ghost">
                <Play className="size-3.5 text-ember" />
                Try the interactive demo
              </Link>
            </div>

            <div className="mt-7 flex animate-[rise-in_0.9s_var(--ease-out-expo)_420ms_both] flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-faint">
              <span className="inline-flex items-center gap-1.5 font-mono">
                <span className="size-1.5 rounded-full bg-mint" />
                v{SITE.version} · Windows x64
              </span>
              <span className="hidden h-3 w-px bg-line-strong sm:block" />
              <span>No account required</span>
              <span className="hidden h-3 w-px bg-line-strong sm:block" />
              <span>Local-first by architecture</span>
            </div>
          </div>

          <div className="animate-[rise-in_1s_var(--ease-out-expo)_200ms_both] lg:-mr-16 xl:-mr-24">
            <HeroCockpit />
          </div>
        </div>
      </div>
    </section>
  )
}
