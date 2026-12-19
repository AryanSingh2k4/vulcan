import {
  Activity,
  ArrowDownUp,
  Check,
  ChevronDown,
  Circle,
  FileText,
  Folder,
  GitBranch,
  Globe2,
  KeyRound,
  LoaderCircle,
  Lock,
  ShieldAlert,
  SquareTerminal,
  Terminal,
} from "lucide-react"
import type { ReactNode } from "react"
import { FEATURES, type FeatureDefinition } from "../../content/features"
import { useSpotlight } from "../../lib/hooks"
import { Reveal } from "../Reveal"

function ReviewVisual() {
  return (
    <div className="bento-visual p-3.5">
      <div className="mb-2.5 flex items-center gap-2 font-mono text-[10px] text-faint">
        <span className="rounded-md bg-white/[0.07] px-1.5 py-0.5 text-cream">Diff</span>
        <span>working tree</span>
        <span className="ml-auto text-mint">+48</span>
        <span className="text-coral">−1</span>
      </div>
      <div className="overflow-hidden rounded-xl border border-line bg-black/30">
        <div className="flex items-center gap-2 border-b border-line px-3 py-2 font-mono text-[10.5px] text-[#d7ccbd]">
          <FileText className="size-3.5 text-faint" />
          src/server/rateLimit.ts
          <span className="ml-auto text-mint">+42</span>
        </div>
        <div className="py-2 font-mono text-[10.5px] leading-[1.75]">
          <div className="diff-line-added px-3 text-[#c8e8d6]">
            + export function createRateLimiter(options: Options) {"{"}
          </div>
          <div className="diff-line-added px-3 text-[#c8e8d6]">
            +   const buckets = new Map&lt;string, Bucket&gt;()
          </div>
          <div className="diff-line-added px-3 text-[#c8e8d6]">
            +   return (req, res, next) =&gt; {"{"}
          </div>
          <div className="relative px-3 text-[#8f8578]">
            {"    "}// take a token or answer 429
            <span className="absolute right-3 top-1/2 hidden h-4 w-0.5 -translate-y-1/2 animate-pulse bg-ember sm:block" />
          </div>
          <div className="diff-line-added px-3 text-[#c8e8d6]">
            +     if (!bucket.take()) return res.status(429).end()
          </div>
          <div className="diff-line-added px-3 text-[#c8e8d6]">
            +     next()
          </div>
          <div className="diff-line-added px-3 text-[#c8e8d6]">+   {"}"}</div>
          <div className="diff-line-added px-3 text-[#c8e8d6]">+ {"}"}</div>
        </div>
      </div>
      <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-line bg-white/[0.035] px-3 py-2">
        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-ember/15 text-ember">
          <GitBranch className="size-3" />
        </span>
        <span className="min-w-0 flex-1 truncate text-[11.5px] text-muted">
          Comment on line 5 — &ldquo;add a Retry-After header too&rdquo;
        </span>
        <span className="hidden shrink-0 rounded-full bg-gradient-to-r from-amber to-ember px-2.5 py-1 text-[10px] font-semibold text-[#1b0d04] sm:inline">
          Send to agent
        </span>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {["Select files", "Commit 2 files", "Revert file", "Accept review"].map((label) => (
          <span
            key={label}
            className="rounded-full border border-line bg-white/[0.03] px-2.5 py-1 text-[10px] text-muted"
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  )
}

function NeedsVisual() {
  return (
    <div className="bento-visual space-y-2 p-3.5">
      <div className="flex items-center gap-2.5 rounded-xl border border-amber/25 bg-amber/[0.06] px-3 py-2.5">
        <span className="approval-ring grid size-8 shrink-0 place-items-center rounded-lg bg-amber/12 text-amber">
          <ShieldAlert className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[11.5px] font-medium text-cream">Run shell command?</div>
          <div className="truncate font-mono text-[10px] text-gold">npm test -- rateLimit</div>
        </div>
        <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
          <span className="rounded-full bg-gradient-to-r from-amber to-ember px-2.5 py-1 text-[10px] font-semibold text-[#1b0d04]">
            Allow once
          </span>
          <span className="rounded-full border border-line px-2.5 py-1 text-[10px] text-muted">
            Deny
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2.5 rounded-xl border border-line bg-white/[0.025] px-3 py-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-blue/10 text-blue">
          <Circle className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[11.5px] text-cream">Which database should migrations target?</div>
          <div className="mt-1.5 flex gap-1.5">
            <span className="rounded-md border border-blue/30 bg-blue/10 px-2 py-0.5 text-[10px] text-blue">
              Postgres · staging
            </span>
            <span className="rounded-md border border-line px-2 py-0.5 text-[10px] text-faint">
              SQLite · local
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

function ContextVisual() {
  return (
    <div className="bento-visual flex items-center gap-5 p-3.5">
      <div
        className="relative grid size-24 shrink-0 place-items-center rounded-full"
        style={{
          background: "conic-gradient(#ffd89a 0deg, #ff8a30 138deg, rgba(255,238,220,0.08) 138deg 360deg)",
        }}
      >
        <div className="grid size-[74px] place-items-center rounded-full bg-[#100e0c] text-center">
          <div>
            <div className="font-display text-[20px] font-semibold leading-none text-cream">38%</div>
            <div className="mt-1 font-mono text-[8.5px] text-faint">of 160k</div>
          </div>
        </div>
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        {[
          { label: "System & tools", value: "54k", width: "62%", color: "from-amber to-ember" },
          { label: "Conversation", value: "7.8k", width: "22%", color: "from-blue to-blue/50" },
          { label: "Skills", value: "0.3k", width: "6%", color: "from-mint to-mint/50" },
        ].map((row) => (
          <div key={row.label}>
            <div className="mb-1 flex items-center justify-between text-[10px]">
              <span className="text-muted">{row.label}</span>
              <span className="font-mono text-faint">{row.value}</span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-white/[0.07]">
              <div
                className={`meter-bar-fill h-full rounded-full bg-gradient-to-r ${row.color}`}
                style={{ width: row.width }}
              />
            </div>
          </div>
        ))}
        <div className="pt-0.5 text-[10px] text-faint">
          Breakdown, compaction count, one-click compact.
        </div>
      </div>
    </div>
  )
}

function WorktreesVisual() {
  return (
    <div className="bento-visual p-3.5">
      <svg viewBox="0 0 240 108" className="h-[108px] w-full" fill="none" aria-hidden="true">
        <path d="M28 18V88" stroke="rgba(255,238,220,0.16)" strokeWidth="1.5" />
        <path
          d="M28 38C70 38 74 28 112 28H196"
          stroke="#ff8a30"
          strokeWidth="1.6"
          className="branch-path"
        />
        <path
          d="M28 62C70 62 76 78 112 78H176"
          stroke="rgba(128,190,255,0.65)"
          strokeWidth="1.6"
          className="branch-path"
        />
        {[
          { cx: 28, cy: 18, fill: "#ffd89a" },
          { cx: 28, cy: 38, fill: "#ff8a30" },
          { cx: 28, cy: 62, fill: "#80beff" },
          { cx: 28, cy: 88, fill: "rgba(255,238,220,0.25)" },
          { cx: 196, cy: 28, fill: "#ff8a30" },
          { cx: 176, cy: 78, fill: "#80beff" },
        ].map((dot, index) => (
          <circle key={index} cx={dot.cx} cy={dot.cy} r="3.4" fill={dot.fill} />
        ))}
        <text x="44" y="14" fill="#8d8172" fontFamily="JetBrains Mono, monospace" fontSize="8">
          main
        </text>
        <text x="204" y="31" fill="#ffb45c" fontFamily="JetBrains Mono, monospace" fontSize="8">
          worktree a
        </text>
        <text x="184" y="81" fill="#80beff" fontFamily="JetBrains Mono, monospace" fontSize="8">
          worktree b
        </text>
      </svg>
      <div className="mt-1.5 flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white/[0.03] px-2.5 py-1.5 text-[10.5px] text-cream">
          <GitBranch className="size-3 text-ember" />
          feat/rate-limit
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white/[0.03] px-2.5 py-1.5 text-[10.5px] text-muted">
          <Folder className="size-3 text-blue" />
          fix/onboarding
        </span>
      </div>
    </div>
  )
}

function JobsVisual() {
  return (
    <div className="bento-visual p-3.5">
      <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-faint">
        <span className="uppercase tracking-[0.14em]">Background jobs</span>
        <span>1 / 2</span>
      </div>
      <div className="overflow-hidden rounded-xl border border-line bg-black/30">
        <div className="flex items-center gap-2 border-b border-line px-2.5 py-2">
          <SquareTerminal className="size-3.5 text-faint" />
          <span className="min-w-0 flex-1 truncate font-mono text-[10.5px] text-cream">
            npm test -- rateLimit
          </span>
          <span className="inline-flex items-center gap-1 rounded bg-amber/15 px-1.5 py-0.5 font-mono text-[9px] uppercase text-amber">
            <LoaderCircle className="size-2.5 animate-spin" />
            running
          </span>
        </div>
        <div className="demo-scan space-y-0.5 px-2.5 py-2 font-mono text-[9.5px] leading-[1.65] text-[#a99d8e]">
          <div className="text-mint"> ✓ rateLimit.test.ts (4 tests)</div>
          <div> ✓ allows burst up to capacity</div>
          <div> ✓ refills tokens over time</div>
          <div className="text-[#6f665b]"> …orders.test.ts</div>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2 rounded-lg border border-line bg-white/[0.025] px-2.5 py-1.5 text-[10px] text-muted">
        <Check className="size-3 text-mint" />
        lint · completed
        <span className="ml-auto text-faint">2s</span>
      </div>
    </div>
  )
}

function ProvidersVisual() {
  return (
    <div className="bento-visual space-y-2 p-3.5">
      {[
        { icon: KeyRound, label: "Providers", detail: "Built-in · 1 model", tone: "text-amber bg-amber/10" },
        { icon: ShieldAlert, label: "Permissions", detail: "1 saved rule", tone: "text-blue bg-blue/10" },
        { icon: Lock, label: "Secrets", detail: "write-only · global", tone: "text-mint bg-mint/10" },
      ].map((row) => {
        const Icon = row.icon
        return (
          <div
            key={row.label}
            className="flex items-center gap-2.5 rounded-xl border border-line bg-white/[0.025] px-3 py-2"
          >
            <span className={`grid size-7 place-items-center rounded-lg ${row.tone}`}>
              <Icon className="size-3.5" />
            </span>
            <span className="text-[11.5px] text-cream">{row.label}</span>
            <span className="ml-auto font-mono text-[9.5px] text-faint">{row.detail}</span>
          </div>
        )
      })}
    </div>
  )
}

function BranchesVisual() {
  return (
    <div className="bento-visual grid gap-2 p-3.5 sm:grid-cols-2">
      <div className="rounded-xl border border-line bg-black/25 p-3">
        <div className="flex items-center gap-2 font-mono text-[10px] text-faint">
          <GitBranch className="size-3.5 text-amber" />
          Branch
        </div>
        <div className="mt-2 flex items-center justify-between rounded-lg border border-line bg-white/[0.04] px-2.5 py-2 text-[11px] text-cream">
          <span className="font-mono">master</span>
          <ChevronDown className="size-3 text-faint" />
        </div>
        <div className="mt-1.5 space-y-1 font-mono text-[10px]">
          <div className="flex items-center gap-2 rounded-md px-2 py-1 text-ember">
            <Check className="size-3" /> master
          </div>
          <div className="flex items-center gap-2 rounded-md px-2 py-1 text-muted">
            <span className="size-3" /> feat/rate-limit
          </div>
          <div className="flex items-center gap-2 rounded-md px-2 py-1 text-faint">
            <span className="size-3" /> fix/onboarding
          </div>
        </div>
      </div>
      <div className="flex flex-col justify-between rounded-xl border border-line bg-black/25 p-3">
        <div>
          <div className="flex items-center gap-2 font-mono text-[10px] text-faint">
            <ArrowDownUp className="size-3.5 text-blue" />
            Session transfer
          </div>
          <div className="mt-2 flex items-center gap-2 rounded-lg border border-line bg-white/[0.04] px-2.5 py-2">
            <FileText className="size-3.5 text-mint" />
            <span className="truncate font-mono text-[10px] text-cream">session.json</span>
          </div>
        </div>
        <div className="mt-2 flex items-center gap-2 text-[10px] text-muted">
          <Folder className="size-3 text-faint" />
          Move task to another folder
        </div>
      </div>
    </div>
  )
}

function ToolsVisual() {
  return (
    <div className="bento-visual p-3.5">
      <div className="mb-2 flex items-center gap-1.5">
        {[
          { label: "Files", icon: Folder, active: true },
          { label: "Terminal", icon: Terminal, active: false },
          { label: "Browser", icon: Globe2, active: false },
        ].map((tab) => {
          const Icon = tab.icon
          return (
            <span
              key={tab.label}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[10.5px] ${
                tab.active ? "bg-white/[0.08] text-cream" : "text-faint"
              }`}
            >
              <Icon className="size-3" />
              {tab.label}
            </span>
          )
        })}
        <span className="ml-auto inline-flex items-center gap-1 font-mono text-[9.5px] text-faint">
          <Activity className="size-3" /> side pane
        </span>
      </div>
      <div className="grid grid-cols-[1fr_1.1fr] gap-2">
        <div className="space-y-1 rounded-xl border border-line bg-black/25 p-2 font-mono text-[10px]">
          <div className="flex items-center gap-1.5 text-muted">
            <ChevronDown className="size-3 text-faint" /> src
          </div>
          <div className="flex items-center gap-1.5 pl-3 text-cream">
            <FileText className="size-3 text-amber" /> rateLimit.ts
            <span className="ml-auto text-mint">+42</span>
          </div>
          <div className="flex items-center gap-1.5 pl-3 text-muted">
            <FileText className="size-3 text-faint" /> orders.ts
          </div>
          <div className="flex items-center gap-1.5 text-faint">
            <FileText className="size-3" /> package.json
          </div>
        </div>
        <div className="rounded-xl border border-line bg-black/30 p-2.5 font-mono text-[9.5px] leading-[1.7] text-[#b8ad9f]">
          <div className="text-mint">➜ checkout-api</div>
          <div>git status</div>
          <div className="text-muted">modified: orders.ts</div>
          <div className="text-muted">new file: rateLimit.ts</div>
          <div className="mt-1">
            <span className="text-mint">➜</span> <span className="typing-caret" />
          </div>
        </div>
      </div>
    </div>
  )
}

const VISUALS: Record<FeatureDefinition["id"], () => ReactNode> = {
  review: ReviewVisual,
  needs: NeedsVisual,
  context: ContextVisual,
  worktrees: WorktreesVisual,
  jobs: JobsVisual,
  providers: ProvidersVisual,
  branches: BranchesVisual,
  tools: ToolsVisual,
}

function BentoCard({ feature, index }: { feature: FeatureDefinition; index: number }) {
  const spotlight = useSpotlight<HTMLDivElement>()
  const Visual = VISUALS[feature.id]
  return (
    <Reveal delay={(index % 3) * 80} className={feature.className}>
      <article
        ref={spotlight.ref}
        onPointerMove={spotlight.onPointerMove}
        className="bento-card flex h-full flex-col"
      >
        <div className="mb-3.5 flex items-center justify-between gap-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
            {feature.kicker}
          </span>
          <span className="h-px w-8 bg-gradient-to-r from-ember/60 to-transparent" />
        </div>
        <div className="mb-5 flex-1">
          <Visual />
        </div>
        <h3 className="bento-title">{feature.title}</h3>
        <p className="bento-copy mt-2 max-w-[44ch]">{feature.copy}</p>
      </article>
    </Reveal>
  )
}

export function FeatureBento() {
  return (
    <section id="features" className="relative scroll-mt-24 border-t border-line py-24 sm:py-32">
      <div className="section-shell">
        <Reveal className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="kicker">The loop</div>
            <h2 className="display-title mt-4 text-[clamp(2.1rem,4.8vw,3.6rem)] text-cream">
              From prompt to merged —{" "}
              <span className="serif-accent gradient-text-ember">without losing the plot.</span>
            </h2>
          </div>
          <p className="max-w-sm text-[14.5px] leading-relaxed text-muted md:pb-1.5">
            Agents are fast until they disappear into a black box. Vulcan keeps the plan, the
            edits, the evidence and the decision points in view the whole way through.
          </p>
        </Reveal>

        <div className="mt-14 grid grid-cols-1 gap-4 lg:grid-cols-6">
          {FEATURES.map((feature, index) => (
            <BentoCard key={feature.id} feature={feature} index={index} />
          ))}
        </div>
      </div>
    </section>
  )
}
