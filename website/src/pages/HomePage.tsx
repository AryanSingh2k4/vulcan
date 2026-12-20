import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Blocks,
  Check,
  ChevronRight,
  CircleCheck,
  Download,
  Gauge,
  GitBranch,
  GitCompareArrows,
  Inbox,
  Play,
  Plug,
  ShieldCheck,
  Terminal,
  type LucideIcon,
} from "lucide-react"
import type { ReactNode } from "react"
import { DemoStudio } from "../components/demo/DemoStudio"
import { VulcanTile } from "../components/Logo"
import { Reveal } from "../components/Reveal"
import { FEATURES, type FeatureTone } from "../content/features"
import { SITE } from "../content/site"
import { cn } from "../lib/cn"
import { Link } from "../lib/router"

const ICONS: Record<string, LucideIcon> = {
  inbox: Inbox,
  worktree: GitBranch,
  jobs: Activity,
  context: Gauge,
  terminal: Terminal,
  branch: GitCompareArrows,
  shield: ShieldCheck,
  plug: Plug,
  blocks: Blocks,
}

const TONES: Record<FeatureTone, string> = {
  accent: "bg-accent-soft text-accent",
  blue: "bg-blue-soft text-blue",
  mint: "bg-mint-soft text-mint",
  violet: "bg-violet-soft text-violet",
  amber: "bg-amber-soft text-amber",
}

function CheckItem({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-[14.5px] leading-relaxed text-muted">
      <span className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full bg-ink text-white">
        <Check className="size-3" strokeWidth={3} aria-hidden="true" />
      </span>
      <span>{children}</span>
    </li>
  )
}

function DiffPreview() {
  const lines = [
    { kind: "file", text: "src/server/rateLimit.ts", meta: "+42" },
    { kind: "add", text: "export function createRateLimiter(options: Options) {" },
    { kind: "add", text: "  const buckets = new Map<string, Bucket>()" },
    { kind: "add", text: "  return (req, res, next) => {" },
    { kind: "context", text: "    // take a token or answer 429" },
    { kind: "add", text: "    if (!bucket.take()) return res.status(429).end()" },
    { kind: "add", text: "    next()" },
    { kind: "add", text: "  }" },
    { kind: "add", text: "}" },
  ] as const
  return (
    <div className="min-w-0 rounded-[20px] border border-line bg-card p-3 shadow-card">
      <div className="min-w-0 overflow-hidden rounded-[14px] border border-line bg-paper">
        <div className="flex items-center justify-between border-b border-line bg-card px-4 py-2.5">
          <span className="font-mono text-[11.5px] text-muted">working tree · 2 files changed</span>
          <span className="font-mono text-[11.5px]">
            <span className="text-mint">+48</span> <span className="text-accent">−1</span>
          </span>
        </div>
        <div className="min-w-0 overflow-x-auto py-2.5 font-mono text-[11.5px] leading-[1.85]">
          {lines.map((line, index) => (
            <div
              key={index}
              className={cn(
                "flex whitespace-pre px-4",
                line.kind === "file" && "border-b border-line pb-2 mb-2 font-semibold text-ink",
                line.kind === "add" && "bg-mint-soft/40 text-ink",
                line.kind === "context" && "text-faint",
              )}
            >
              <span className="mr-3 inline-block w-3 shrink-0 select-none text-faint">
                {line.kind === "add" ? "+" : line.kind === "context" ? " " : ""}
              </span>
              <span>{line.text}</span>
              {line.kind === "file" ? <span className="ml-auto pl-4 text-mint">{line.meta}</span> : null}
            </div>
          ))}
        </div>
        <div className="m-3 flex items-start gap-2.5 rounded-xl border border-line bg-card px-3.5 py-3 text-[13px] text-muted shadow-soft">
          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-accent" />
          <span>
            <span className="font-medium text-ink">Review comment · line 5</span> — add a{" "}
            <code className="rounded bg-paper px-1 py-0.5 font-mono text-[11.5px] text-ink">Retry-After</code>{" "}
            header too, then send the review back to the agent.
          </span>
        </div>
      </div>
    </div>
  )
}

function ScreenshotFrame({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="min-w-0 rounded-[20px] border border-line bg-card p-2 shadow-card">
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="aspect-[1720/1010] w-full rounded-[12px] border border-line object-cover object-left-top"
      />
    </div>
  )
}

function Hero() {
  return (
    <section className="relative bg-paper pb-14 pt-[calc(72px+64px)] sm:pb-16 sm:pt-[calc(72px+84px)]">
      <div className="site-container">
        <div className="mx-auto flex max-w-[900px] flex-col items-center text-center">
          <Link
            to="/changelog"
            className="group inline-flex items-center gap-2 rounded-full border border-line bg-card py-1 pl-1 pr-3 text-[12.5px] text-muted shadow-soft transition-colors hover:border-line-strong"
          >
            <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-white">
              v{SITE.version}
            </span>
            Available for Windows x64
            <ChevronRight className="size-3.5 text-faint transition-transform group-hover:translate-x-0.5" />
          </Link>

          <h1 className="mt-7 flex flex-wrap items-center justify-center gap-x-[0.16em] gap-y-2 text-[clamp(3.4rem,9.5vw,7.4rem)] font-semibold leading-[0.92] tracking-[-0.065em] text-ink">
            <span>Meet</span>
            <VulcanTile className="size-[0.84em] rounded-[0.22em]" />
            <span>Vulcan</span>
          </h1>

          <p className="mt-7 max-w-[620px] text-balance text-[18px] leading-[1.6] text-muted sm:text-[20px]">
            A Windows desktop cockpit for coding agents. Plan the work, review every diff, approve
            risky tools, and keep the whole job on your own machine.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/download" className="btn btn-dark">
              <Download className="size-4" />
              Download for Windows
            </Link>
            <Link to="/#demo" className="btn btn-light">
              <Play className="size-3.5 fill-current" />
              Try the interactive demo
            </Link>
          </div>

          <p className="mt-4 text-[12.5px] text-faint">
            Windows 10 / 11 · x64 · No account required · Installer and MSI
          </p>
        </div>

        <div className="mx-auto mt-14 max-w-[1140px] sm:mt-16">
          <div className="rounded-[22px] border border-line bg-card p-2 shadow-card">
            <img
              src="/screenshots/cockpit.png"
              alt="Vulcan desktop app showing the new-chat screen with the workspace folder picker, sidebar and tool launcher"
              className="block w-full rounded-[14px] border border-line"
            />
          </div>
          <div className="mx-auto mt-3.5 flex max-w-[1100px] flex-wrap items-center justify-between gap-2 px-1 text-[12.5px] text-faint">
            <span>The actual Windows app — new-chat screen with the folder picker.</span>
            <a href="#features" className="transition-colors hover:text-ink">
              See what&apos;s inside ↓
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

function FactsStrip() {
  const facts = [
    { label: "Runs locally", detail: "Private engine on 127.0.0.1:4319" },
    { label: "Your folder", detail: "Scoped to the workspace you pick" },
    { label: "Review first", detail: "Diffs, comments and file-selective commits" },
    { label: "No account", detail: "No sign-in, no telemetry" },
  ]
  return (
    <section className="border-y border-line bg-card">
      <div className="site-container grid gap-5 py-6 sm:grid-cols-2 lg:grid-cols-4">
        {facts.map((fact) => (
          <div key={fact.label} className="flex items-start gap-3">
            <CircleCheck className="mt-0.5 size-[18px] shrink-0 text-accent" aria-hidden="true" />
            <div>
              <div className="text-[13.5px] font-semibold text-ink">{fact.label}</div>
              <div className="text-[12.5px] text-muted">{fact.detail}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function FeatureCard({ feature }: { feature: (typeof FEATURES)[number] }) {
  const Icon = ICONS[feature.icon]
  return (
    <article className="flex h-full flex-col rounded-2xl border border-line bg-paper p-6 transition-colors hover:border-line-strong">
      <span className={cn("grid size-10 place-items-center rounded-xl", TONES[feature.tone])}>
        <Icon className="size-[18px]" aria-hidden="true" />
      </span>
      <h3 className="mt-5 text-[16px] font-semibold tracking-[-0.015em] text-ink">{feature.title}</h3>
      <p className="mt-1.5 text-[14px] leading-[1.65] text-muted">{feature.copy}</p>
    </article>
  )
}

function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-20 border-b border-line bg-card py-24">
      <div className="site-container">
        <Reveal className="mx-auto max-w-[680px] text-center">
          <div className="text-[13px] font-semibold text-accent">Inside Vulcan</div>
          <h2 className="mt-3 text-balance text-[clamp(2rem,4.4vw,3.3rem)] font-semibold leading-[1.05] tracking-[-0.045em] text-ink">
            A full cockpit, not a chat box.
          </h2>
          <p className="mx-auto mt-4 max-w-[520px] text-[16px] leading-relaxed text-muted">
            The agent does the work. Vulcan keeps the plan, the edits, the evidence and the decision
            points visible the whole way through.
          </p>
        </Reveal>

        <div className="mt-16 space-y-5">
          <Reveal>
            <div className="grid grid-cols-1 items-center gap-10 rounded-[28px] bg-paper p-6 sm:p-10 lg:grid-cols-2 lg:gap-14 lg:p-12">
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-accent">Review loop</div>
                <h3 className="mt-3 text-balance text-[clamp(1.7rem,3vw,2.3rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-ink">
                  Review every line before it ships.
                </h3>
                <p className="mt-4 max-w-[480px] text-[15px] leading-relaxed text-muted">
                  The Diff tab shows the real git working tree, including untracked files. Comment
                  on a line, send the whole review back to the agent, revert one file, or commit
                  only the files you pick.
                </p>
                <ul className="mt-6 space-y-3">
                  <CheckItem>Working-tree diffs with inline review comments</CheckItem>
                  <CheckItem>Send comments and a summary back to the agent in one prompt</CheckItem>
                  <CheckItem>Per-file revert, file-selective commits and recent history</CheckItem>
                  <CheckItem>Accept the review when the changes look right</CheckItem>
                </ul>
                <Link to="/docs#review" className="text-link mt-7">
                  Read the review docs <ArrowRight className="size-3.5" />
                </Link>
              </div>
              <DiffPreview />
            </div>
          </Reveal>

          <Reveal>
            <div className="grid grid-cols-1 items-center gap-10 rounded-[28px] bg-paper p-6 sm:p-10 lg:grid-cols-2 lg:gap-14 lg:p-12">
              <div className="order-2 min-w-0 lg:order-1">
                <ScreenshotFrame
                  src="/screenshots/providers.png"
                  alt="Vulcan Settings Providers page with the built-in provider, default model, credentials and integration form"
                />
              </div>
              <div className="order-1 min-w-0 lg:order-2">
                <div className="text-[13px] font-semibold text-accent">Settings</div>
                <h3 className="mt-3 text-balance text-[clamp(1.7rem,3vw,2.3rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-ink">
                  Settings that are actually wired.
                </h3>
                <p className="mt-4 max-w-[480px] text-[15px] leading-relaxed text-muted">
                  Every page maps to a real engine API or a local preference. No placeholder
                  screens, no disabled fake controls — if a surface had no endpoint, it was removed.
                </p>
                <ul className="mt-6 space-y-3">
                  <CheckItem>Providers, credentials, integrations and default model</CheckItem>
                  <CheckItem>Pending approvals and saved permission rules</CheckItem>
                  <CheckItem>Write-only secrets, live web-search tests and MCP servers</CheckItem>
                  <CheckItem>Automations, skills, commands, plugins and usage stats</CheckItem>
                </ul>
                <Link to="/docs#settings" className="text-link mt-7">
                  Browse the settings reference <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>

        <div className="mt-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h3 className="text-[20px] font-semibold tracking-[-0.025em] text-ink">
              And the rest of the workbench
            </h3>
            <Link to="/docs#workspace" className="text-link hidden sm:inline-flex">
              Full workspace tour <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, index) => (
              <Reveal key={feature.id} delay={(index % 3) * 50}>
                <FeatureCard feature={feature} />
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function DemoSection() {
  return (
    <section id="demo" className="scroll-mt-20 border-b border-line bg-paper py-24">
      <div className="site-container">
        <Reveal className="mx-auto max-w-[680px] text-center">
          <div className="text-[13px] font-semibold text-accent">Interactive demo</div>
          <h2 className="mt-3 text-balance text-[clamp(2rem,4.4vw,3.3rem)] font-semibold leading-[1.05] tracking-[-0.045em] text-ink">
            Try the cockpit before installing.
          </h2>
          <p className="mx-auto mt-4 max-w-[540px] text-[16px] leading-relaxed text-muted">
            A scripted walkthrough of the real interface. Click <strong className="font-medium text-ink">Allow once</strong>{" "}
            or <strong className="font-medium text-ink">Deny</strong> at the approval card, switch the
            side-pane tabs, or replay the run from the start.
          </p>
        </Reveal>

        <Reveal delay={90} className="mx-auto mt-12 max-w-[1160px]">
          <DemoStudio />
        </Reveal>

        <Reveal delay={130} className="mx-auto mt-6 flex max-w-[900px] flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12.5px] text-faint">
          <span>Runs locally in your browser — no network, no API key.</span>
          <span className="hidden h-3 w-px bg-line-strong sm:block" />
          <Link to="/download" className="text-link !text-[12.5px]">
            Download the real app <ArrowRight className="size-3" />
          </Link>
        </Reveal>
      </div>
    </section>
  )
}

function LocalSection() {
  const folders = [
    { name: "config", tone: "bg-accent-soft text-accent" },
    { name: "data", tone: "bg-blue-soft text-blue" },
    { name: "state", tone: "bg-mint-soft text-mint" },
    { name: "cache", tone: "bg-violet-soft text-violet" },
    { name: "database", tone: "bg-amber-soft text-amber" },
    { name: "password", tone: "bg-paper-2 text-ink" },
  ]
  return (
    <section className="border-b border-line bg-card py-24">
      <div className="site-container grid items-center gap-14 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-20">
        <Reveal>
          <div className="text-[13px] font-semibold text-accent">Privacy &amp; architecture</div>
          <h2 className="mt-3 text-balance text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.06] tracking-[-0.045em] text-ink">
            Runs on your machine. Stays on your machine.
          </h2>
          <p className="mt-4 max-w-[480px] text-[15px] leading-relaxed text-muted">
            Vulcan starts its own private local engine when the app opens and stops it when the
            app closes. Other tools and installs on the machine are never touched.
          </p>
          <ul className="mt-7 space-y-3">
            <CheckItem>Private engine on 127.0.0.1:4319 with a per-launch password</CheckItem>
            <CheckItem>Own config, data, state, cache, database and password directories</CheckItem>
            <CheckItem>Folder chosen on the new-chat screen; project files stay where they are</CheckItem>
            <CheckItem>No accounts, no telemetry, no cloud workspace</CheckItem>
          </ul>
          <Link to="/docs#privacy" className="text-link mt-7">
            Read about data and privacy <ArrowRight className="size-3.5" />
          </Link>
        </Reveal>

        <Reveal delay={80}>
          <div className="rounded-[26px] border border-line bg-paper p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-3.5 shadow-soft">
              <div className="flex items-center gap-3">
                <VulcanTile className="size-9 rounded-[10px]" />
                <div>
                  <div className="text-[13.5px] font-semibold text-ink">Vulcan desktop</div>
                  <div className="text-[12px] text-faint">Tauri + React window</div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-soft px-2.5 py-1 text-[11px] font-semibold text-mint">
                <span className="size-1.5 rounded-full bg-mint" />
                Running
              </span>
            </div>

            <div className="flex flex-col items-center py-2.5 text-[11px] text-faint">
              <span className="h-3.5 w-px bg-line-strong" />
              child process · reaped on exit
              <span className="h-3.5 w-px bg-line-strong" />
            </div>

            <div className="rounded-2xl border border-line bg-card p-4 shadow-soft">
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-semibold text-ink">Private local engine</div>
                  <div className="font-mono text-[11px] text-faint">127.0.0.1:4319 · own workspace</div>
                </div>
                <span className="rounded-full border border-line bg-paper px-2.5 py-1 text-[11px] font-medium text-muted">
                  Isolated
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {folders.map((folder) => (
                  <div
                    key={folder.name}
                    className="flex items-center gap-2 rounded-lg border border-line bg-paper px-2.5 py-2 font-mono text-[11px] text-muted"
                  >
                    <span className={cn("size-2 rounded-full", folder.tone.split(" ")[0])} />
                    {folder.name}
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-paper px-3 py-2.5 text-[12px] text-muted">
                <Check className="size-3.5 shrink-0 text-mint" />
                Other installs, configs and sessions on this machine stay untouched.
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

const FAQS = [
  {
    q: "Is Vulcan free?",
    a: "The app is an independent desktop client with its source on GitHub. Model usage is billed by whichever provider you connect; free catalog entries may be available depending on your provider.",
  },
  {
    q: "Does it need an API key?",
    a: "You need a model provider available in the catalog. Some catalogs include free entries; for paid providers add a credential in Settings → Providers or connect an integration.",
  },
  {
    q: "Will it touch my other tools or installs?",
    a: "No. Vulcan starts its own private local engine with its own config, data, state, cache, database and password, and leaves other installations on the machine untouched.",
  },
  {
    q: "Where does my data go?",
    a: "Sessions, diffs, worktrees, credentials and secrets stay in Vulcan's app data and its private engine. The only network traffic goes to the providers and tools you configure.",
  },
  {
    q: "Why does Windows warn about the installer?",
    a: "Builds are currently unsigned. Verify the SHA-256 checksum published on the download page before running the installer, then choose More info → Run anyway if you trust the build.",
  },
  {
    q: "Can I move sessions or switch branches?",
    a: "Yes. Export and import sessions as JSON, move tasks between folders, and switch or create branches — or initialize a repository — from the header branch chip.",
  },
]

function FaqSection() {
  return (
    <section className="bg-paper py-24">
      <div className="site-container grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
        <Reveal>
          <div className="text-[13px] font-semibold text-accent">FAQ</div>
          <h2 className="mt-3 text-balance text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.06] tracking-[-0.045em] text-ink">
            Questions, answered.
          </h2>
          <p className="mt-4 max-w-[340px] text-[15px] leading-relaxed text-muted">
            Short answers about pricing, setup, providers and your data. The docs go deeper.
          </p>
          <Link to="/docs#faq" className="text-link mt-6">
            Read the documentation <ArrowRight className="size-3.5" />
          </Link>
        </Reveal>

        <Reveal delay={80}>
          <div className="overflow-hidden rounded-2xl border border-line bg-card">
            {FAQS.map((item) => (
              <details key={item.q} className="faq-item group border-t border-line first:border-t-0">
                <summary className="flex items-center justify-between gap-4 px-5 py-4 text-[15px] font-medium text-ink transition-colors hover:bg-paper/60">
                  {item.q}
                  <span className="faq-chevron grid size-6 shrink-0 place-items-center rounded-full border border-line text-muted">
                    <span className="relative block size-3">
                      <span className="absolute left-0 top-1/2 h-[1.5px] w-3 -translate-y-1/2 bg-current" />
                      <span className="absolute left-1/2 top-0 h-3 w-[1.5px] -translate-x-1/2 bg-current" />
                    </span>
                  </span>
                </summary>
                <p className="px-5 pb-5 pr-12 text-[14px] leading-[1.7] text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  )
}

function DownloadCta() {
  const installer = SITE.installers[0]
  return (
    <section className="border-t border-line bg-card py-20">
      <div className="site-container">
        <Reveal>
          <div className="relative overflow-hidden rounded-[28px] bg-dark px-6 py-14 text-center text-white sm:px-12 sm:py-16">
            <div className="mx-auto flex max-w-[620px] flex-col items-center">
              <VulcanTile className="size-12 rounded-[14px]" />
              <h2 className="mt-5 text-balance text-[clamp(2rem,4.4vw,3.2rem)] font-semibold leading-[1.05] tracking-[-0.045em]">
                Download Vulcan for Windows.
              </h2>
              <p className="mt-4 max-w-[460px] text-[15px] leading-relaxed text-white/60">
                Install in a minute, pick your project folder on the new-chat screen, and bring
                your provider. No account, no cloud workspace.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <a href={installer.url} className="btn bg-white text-ink hover:bg-white/90" download>
                  <Download className="size-4" />
                  Download {installer.extension}
                  <span className="font-mono text-[11px] font-medium text-ink/55">{installer.size}</span>
                </a>
                <Link to="/download" className="btn border border-white/20 bg-transparent text-white hover:bg-white/10">
                  All download options
                </Link>
              </div>
              <div className="mt-5 font-mono text-[11px] text-white/35">
                v{SITE.version} · Windows 10 / 11 x64 · SHA-256 published
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

export function HomePage() {
  return (
    <>
      <Hero />
      <FactsStrip />
      <FeaturesSection />
      <DemoSection />
      <LocalSection />
      <FaqSection />
      <DownloadCta />
    </>
  )
}
