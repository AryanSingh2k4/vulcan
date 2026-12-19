import {
  ArrowUpRight,
  Compass,
  Eye,
  Heart,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react"
import { GithubIcon } from "../components/GithubIcon"
import { Reveal } from "../components/Reveal"
import { VulcanGlyph } from "../components/Logo"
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
    copy: "No account, no cloud workspace, no telemetry. The engine is a private child process, and your project stays on your disk.",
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
    <div className="page-glow min-h-screen">
      <section className="relative overflow-hidden border-b border-line pb-16 pt-[calc(var(--nav-h)+58px)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[-35%] h-[520px] w-[760px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(255,138,48,0.2),transparent_65%)] blur-3xl"
        />
        <div className="section-shell relative">
          <div className="kicker">About Vulcan</div>
          <div className="mt-5 max-w-3xl">
            <h1 className="display-title text-[clamp(2.5rem,6vw,4.8rem)] text-cream">
              Built for the{" "}
              <span className="serif-accent gradient-text-ember">forge.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-[16.5px] leading-[1.78] text-muted">
              Vulcan is an independent Windows desktop cockpit for coding agents. The name comes
              from the forge: shaped metal, visible heat, a craft you can inspect. The product is a
              simple promise — the agent does the work, but the plan, the evidence and the final
              call stay in your hands.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/download" className="btn btn-primary">
              Download v{SITE.version}
            </Link>
            <a href={SITE.repoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
              <GithubIcon className="size-4" />
              Source on GitHub
              <ArrowUpRight className="size-3.5 opacity-60" />
            </a>
          </div>
        </div>
      </section>

      {/* Built on OpenCode — explicit base disclosure */}
      <section className="section-shell py-20 sm:py-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-[28px] border border-ember/25 bg-[linear-gradient(135deg,rgba(255,138,48,0.12),rgba(255,238,220,0.015)_48%),#11100d] p-7 sm:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-[-10%] top-[-30%] h-[360px] w-[360px] rounded-full bg-[radial-gradient(circle,rgba(255,138,48,0.22),transparent_65%)] blur-2xl"
            />
            <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center">
              <div>
                <div className="kicker">The base</div>
                <h2 className="display-title mt-4 text-[clamp(2rem,4.4vw,3.1rem)] text-cream">
                  Built on{" "}
                  <span className="serif-accent gradient-text-ember">OpenCode.</span>
                </h2>
                <p className="mt-5 max-w-xl text-[15px] leading-[1.78] text-muted">
                  Vulcan is built on{" "}
                  <a
                    href="https://opencode.ai"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-amber underline decoration-amber/30 underline-offset-4 hover:text-gold"
                  >
                    OpenCode
                  </a>
                  , the open-source coding agent released under the MIT license. OpenCode is the
                  engine underneath Vulcan: it runs sessions, streams model output, calls tools,
                  manages permissions and diffs, and exposes the APIs that every page in the cockpit
                  talks to.
                </p>
                <p className="mt-4 max-w-xl text-[14.5px] leading-[1.78] text-muted">
                  Vulcan starts its own private engine on <code className="font-mono text-[12.5px] text-gold">127.0.0.1:4319</code>{" "}
                  with isolated config, data, state, cache, database and password. Your existing
                  OpenCode installation is never touched or shared. Vulcan is an independent
                  project and is not affiliated with or endorsed by the OpenCode team.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a
                    href="https://opencode.ai"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-soft"
                  >
                    opencode.ai <ArrowUpRight className="size-3.5" />
                  </a>
                  <a
                    href="https://github.com/sst/opencode"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-soft"
                  >
                    OpenCode source <ArrowUpRight className="size-3.5" />
                  </a>
                  <Link to="/docs#engine" className="btn btn-soft">
                    How the engine works
                  </Link>
                </div>
              </div>

              <div className="relative rounded-2xl border border-line bg-black/25 p-5">
                <div className="flex items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-xl border border-ember/25 bg-[#1a140f]">
                    <VulcanGlyph className="size-7" />
                  </span>
                  <div>
                    <div className="font-display text-[16px] font-semibold tracking-[-0.02em] text-cream">
                      Vulcan
                    </div>
                    <div className="font-mono text-[10px] text-faint">desktop cockpit</div>
                  </div>
                </div>
                <div className="my-4 flex items-center gap-3 pl-5 font-mono text-[10px] text-faint">
                  <span className="h-7 w-px bg-gradient-to-b from-ember/60 to-ember/15" />
                  uses as private local process
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-mint/20 bg-mint/[0.05] p-3.5">
                  <span className="grid size-10 place-items-center rounded-lg border border-mint/25 bg-mint/10 font-display text-[15px] font-semibold text-mint">
                    OC
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium text-cream">OpenCode</div>
                    <div className="font-mono text-[10px] text-faint">
                      open-source coding agent · MIT
                    </div>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 font-mono text-[10px] text-muted">
                  {["sessions & streaming", "tools & permissions", "diffs & worktrees", "providers & secrets"].map(
                    (item) => (
                      <div key={item} className="flex items-center gap-1.5 rounded-lg border border-line px-2 py-1.5">
                        <ShieldCheck className="size-3 shrink-0 text-mint" />
                        {item}
                      </div>
                    ),
                  )}
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="border-t border-line py-20 sm:py-24">
        <div className="section-shell">
          <Reveal className="max-w-2xl">
            <div className="kicker">Principles</div>
            <h2 className="display-title mt-4 text-[clamp(2rem,4.4vw,3.1rem)] text-cream">
              How we decide{" "}
              <span className="serif-accent gradient-text-ember">what ships.</span>
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {PRINCIPLES.map((principle, index) => {
              const Icon = principle.icon
              return (
                <Reveal key={principle.title} delay={index * 70}>
                  <article className="h-full rounded-2xl border border-line bg-white/[0.025] p-6 transition-colors hover:border-ember/25">
                    <span className="grid size-10 place-items-center rounded-xl border border-line bg-white/[0.04] text-amber">
                      <Icon className="size-4.5" />
                    </span>
                    <h3 className="mt-4 font-display text-[19px] font-semibold tracking-[-0.02em] text-cream">
                      {principle.title}
                    </h3>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{principle.copy}</p>
                  </article>
                </Reveal>
              )
            })}
          </div>
        </div>
      </section>

      <section className="border-t border-line py-20 sm:py-24">
        <div className="section-shell grid gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <Reveal>
            <div className="kicker">Credits</div>
            <h2 className="display-title mt-4 text-[clamp(2rem,4.2vw,2.8rem)] text-cream">
              Standing on{" "}
              <span className="serif-accent gradient-text-ember">good tools.</span>
            </h2>
            <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-muted">
              Vulcan exists because of open-source software and generous documentation. Thank you
              to every maintainer on this list.
            </p>
            <div className="mt-6 flex items-center gap-2 text-[12px] text-faint">
              <Heart className="size-3.5 text-ember" />
              Built with care for Windows desktop.
            </div>
          </Reveal>
          <Reveal delay={100}>
            <div className="overflow-hidden rounded-2xl border border-line bg-white/[0.02]">
              {CREDITS.map((credit) => (
                <a
                  key={credit.name}
                  href={credit.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-4 border-t border-line px-4 py-3.5 transition-colors first:border-t-0 hover:bg-white/[0.03]"
                >
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium text-cream">{credit.name}</div>
                    <div className="font-mono text-[10.5px] text-faint">{credit.role}</div>
                  </div>
                  <ArrowUpRight className="size-3.5 shrink-0 text-faint" />
                </a>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="border-t border-line py-16">
        <div className="section-shell flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl border border-line bg-white/[0.04] text-amber">
              <Compass className="size-4.5" />
            </span>
            <div>
              <div className="font-display text-[17px] font-semibold tracking-[-0.02em] text-cream">
                Questions or bug reports?
              </div>
              <div className="text-[13px] text-muted">
                Open an issue on GitHub — reproduction steps and engine logs help a lot.
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a
              href={SITE.issuesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost btn-sm"
            >
              <Sparkles className="size-3.5 text-amber" />
              Open an issue
            </a>
            <Link to="/privacy" className="btn btn-soft">
              Privacy
            </Link>
            <Link to="/terms" className="btn btn-soft">
              Terms
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
