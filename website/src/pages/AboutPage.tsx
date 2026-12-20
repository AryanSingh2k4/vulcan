import { ArrowUpRight, Eye, Layers, Lock, Wrench } from "lucide-react"
import { GithubIcon } from "../components/GithubIcon"
import { VulcanGlyph } from "../components/Logo"
import { Reveal } from "../components/Reveal"
import { SITE } from "../content/site"
import { Link } from "../lib/router"

const PRINCIPLES = [
  {
    icon: Eye,
    title: "Show the work",
    copy: "A plan, tool calls, diffs and test output belong in the open. Trust comes from seeing the edits, not from a spinner.",
  },
  {
    icon: Lock,
    title: "Local-first, always",
    copy: "No account, no cloud workspace, no telemetry. The engine is a private child process and your project stays on your disk.",
  },
  {
    icon: Wrench,
    title: "Real controls only",
    copy: "Every button maps to an engine call or a local file. If a surface had no engine endpoint, it was removed instead of mocked.",
  },
  {
    icon: Layers,
    title: "Calm density",
    copy: "A cockpit should feel operational, not noisy: quiet surfaces, clear hierarchy, and colour reserved for meaning.",
  },
]

const CREDITS = [
  { name: "OpenCode", role: "Local engine base · MIT", href: "https://opencode.ai" },
  { name: "Tauri 2", role: "Desktop shell & native bridge", href: "https://tauri.app" },
  { name: "React 19", role: "Interface runtime", href: "https://react.dev" },
  { name: "Vite", role: "Frontend build", href: "https://vite.dev" },
  { name: "Tailwind CSS 4", role: "Styling & design tokens", href: "https://tailwindcss.com" },
  { name: "lucide-react", role: "Icon system", href: "https://lucide.dev" },
  { name: "Fontsource", role: "Self-hosted fonts", href: "https://fontsource.org" },
]

export function AboutPage() {
  return (
    <div className="min-h-screen bg-paper pb-24 pt-[calc(72px+48px)]">
      <div className="site-container">
        <div className="max-w-[720px]">
          <div className="text-[13px] font-semibold text-accent">About Vulcan</div>
          <h1 className="mt-3 text-balance text-[clamp(2.3rem,5vw,3.8rem)] font-semibold leading-[1.02] tracking-[-0.05em] text-ink">
            Built for the forge.
          </h1>
          <p className="mt-5 max-w-[640px] text-[16.5px] leading-[1.75] text-muted">
            Vulcan is an independent Windows desktop cockpit for coding agents. The name comes from
            the forge: shaped metal, visible heat, a craft you can inspect. The product is a simple
            promise — the agent does the work, but the plan, the evidence and the final call stay in
            your hands.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link to="/download" className="btn btn-dark">
              Download v{SITE.version}
            </Link>
            <a href={SITE.repoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-light">
              <GithubIcon className="size-4" />
              Source on GitHub
            </a>
          </div>
        </div>

        {/* Built on OpenCode */}
        <Reveal className="mt-16">
          <div className="overflow-hidden rounded-[26px] border border-line bg-card p-6 shadow-soft sm:p-10">
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center">
              <div>
                <div className="text-[13px] font-semibold text-accent">The base</div>
                <h2 className="mt-3 text-[clamp(1.9rem,3.8vw,2.7rem)] font-semibold leading-[1.06] tracking-[-0.04em] text-ink">
                  Built on OpenCode.
                </h2>
                <p className="mt-4 max-w-[560px] text-[15px] leading-[1.75] text-muted">
                  Vulcan is built on{" "}
                  <a
                    href="https://opencode.ai"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink"
                  >
                    OpenCode
                  </a>
                  , the open-source coding agent released under the MIT license. OpenCode is the
                  engine underneath Vulcan: it runs sessions, streams model output, calls tools,
                  manages permissions and diffs, and exposes the APIs that every page in the cockpit
                  talks to.
                </p>
                <p className="mt-4 max-w-[560px] text-[14.5px] leading-[1.75] text-muted">
                  Vulcan starts its own private engine on{" "}
                  <code className="rounded-md bg-paper px-1.5 py-0.5 font-mono text-[12.5px] text-ink">
                    127.0.0.1:4319
                  </code>{" "}
                  with isolated config, data, state, cache, database and password. Your existing
                  OpenCode installation is never touched or shared. Vulcan is an independent project
                  and is not affiliated with or endorsed by the OpenCode team.
                </p>
                <div className="mt-6 flex flex-wrap gap-2.5">
                  <a href="https://opencode.ai" target="_blank" rel="noopener noreferrer" className="btn btn-light btn-sm">
                    opencode.ai <ArrowUpRight className="size-3.5" />
                  </a>
                  <a
                    href="https://github.com/sst/opencode"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-light btn-sm"
                  >
                    OpenCode source <ArrowUpRight className="size-3.5" />
                  </a>
                  <Link to="/docs#engine" className="btn btn-light btn-sm">
                    How the engine works
                  </Link>
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-paper p-5">
                <div className="flex items-center gap-3 rounded-xl border border-line bg-card px-4 py-3 shadow-soft">
                  <span className="grid size-10 place-items-center rounded-xl bg-accent text-white">
                    <VulcanGlyph className="size-5" />
                  </span>
                  <div>
                    <div className="text-[14px] font-semibold text-ink">Vulcan</div>
                    <div className="text-[12px] text-faint">desktop cockpit</div>
                  </div>
                </div>
                <div className="flex flex-col items-center py-2 text-[11px] text-faint">
                  <span className="h-3 w-px bg-line-strong" />
                  uses as private local process
                  <span className="h-3 w-px bg-line-strong" />
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-line bg-card px-4 py-3 shadow-soft">
                  <span className="grid size-10 place-items-center rounded-lg bg-ink text-[13px] font-semibold text-white">
                    OC
                  </span>
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-ink">OpenCode</div>
                    <div className="text-[12px] text-faint">open-source coding agent · MIT</div>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[12px] text-muted">
                  {["sessions & streaming", "tools & permissions", "diffs & worktrees", "providers & secrets"].map(
                    (item) => (
                      <div key={item} className="rounded-lg border border-line bg-card px-2.5 py-2">
                        {item}
                      </div>
                    ),
                  )}
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        <section className="mt-20">
          <div className="text-[13px] font-semibold text-accent">Principles</div>
          <h2 className="mt-3 text-[clamp(1.9rem,3.8vw,2.7rem)] font-semibold leading-[1.06] tracking-[-0.04em] text-ink">
            How we decide what ships.
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {PRINCIPLES.map((principle, index) => {
              const Icon = principle.icon
              return (
                <Reveal key={principle.title} delay={index * 50}>
                  <article className="h-full rounded-2xl border border-line bg-card p-6 shadow-soft">
                    <span className="grid size-10 place-items-center rounded-xl bg-paper text-ink">
                      <Icon className="size-[18px]" />
                    </span>
                    <h3 className="mt-4 text-[17px] font-semibold tracking-[-0.015em] text-ink">
                      {principle.title}
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{principle.copy}</p>
                  </article>
                </Reveal>
              )
            })}
          </div>
        </section>

        <section className="mt-20 grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <Reveal>
            <div className="text-[13px] font-semibold text-accent">Credits</div>
            <h2 className="mt-3 text-[clamp(1.9rem,3.8vw,2.7rem)] font-semibold leading-[1.06] tracking-[-0.04em] text-ink">
              Standing on good tools.
            </h2>
            <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-muted">
              Vulcan exists because of open-source software and generous documentation. Thank you to
              every maintainer on this list.
            </p>
          </Reveal>
          <Reveal delay={70}>
            <div className="overflow-hidden rounded-2xl border border-line bg-card">
              {CREDITS.map((credit) => (
                <a
                  key={credit.name}
                  href={credit.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-4 border-t border-line px-4 py-3.5 transition-colors first:border-t-0 hover:bg-paper/60"
                >
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium text-ink">{credit.name}</div>
                    <div className="text-[12px] text-faint">{credit.role}</div>
                  </div>
                  <ArrowUpRight className="size-3.5 shrink-0 text-faint" />
                </a>
              ))}
            </div>
          </Reveal>
        </section>

        <section className="mt-16 flex flex-col items-start justify-between gap-5 rounded-2xl border border-line bg-card p-6 sm:flex-row sm:items-center">
          <div>
            <div className="text-[16px] font-semibold text-ink">Questions or bug reports?</div>
            <div className="mt-1 text-[13.5px] text-muted">
              Open an issue on GitHub — reproduction steps and engine logs help a lot.
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a href={SITE.issuesUrl} target="_blank" rel="noopener noreferrer" className="btn btn-light btn-sm">
              Open an issue
            </a>
            <Link to="/privacy" className="btn btn-light btn-sm">
              Privacy
            </Link>
            <Link to="/terms" className="btn btn-light btn-sm">
              Terms
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
