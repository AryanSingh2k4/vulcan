import {
  Check,
  Database,
  FolderLock,
  HardDrive,
  KeyRound,
  Lock,
  Network,
  ShieldCheck,
  Terminal,
} from "lucide-react"
import { Reveal } from "../Reveal"

const PILLARS = [
  {
    icon: Network,
    title: "Private by port",
    copy: "The engine listens on 127.0.0.1:4319 with a per-launch password. It is not a shared service and it is not exposed to your network.",
  },
  {
    icon: FolderLock,
    title: "Isolated by layout",
    copy: "Vulcan keeps its own config, data, state, cache, database and password under its app data directory. Other installs on the machine are left alone.",
  },
  {
    icon: ShieldCheck,
    title: "Approvals stay yours",
    copy: "Ask before changes puts every risky tool in front of you. Saved rules are editable, and Deny always stops the action.",
  },
  {
    icon: Lock,
    title: "Secrets are write-only",
    copy: "Environment secrets are stored by the engine for tools and shell commands. Once written, values are never shown again in the UI.",
  },
]

const ISOLATED_DIRS = ["config", "data", "state", "cache", "database", "password"]

export function LocalSection() {
  return (
    <section className="relative overflow-hidden border-t border-line py-24 sm:py-32">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-20%] top-1/2 h-[560px] w-[560px] -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,138,48,0.14),transparent_65%)] blur-3xl"
      />
      <div className="section-shell relative">
        <Reveal className="max-w-2xl">
          <div className="kicker">Under the hood</div>
          <h2 className="display-title mt-4 text-[clamp(2.1rem,4.8vw,3.6rem)] text-cream">
            Local by architecture.{" "}
            <span className="serif-accent gradient-text-ember">Not by promise.</span>
          </h2>
          <p className="mt-5 max-w-xl text-[15px] leading-[1.75] text-muted">
            Your code, session history, diffs, review comments, worktrees and secrets live on this
            machine. Vulcan has no accounts and no telemetry, and the engine is a private child
            process that dies with the app.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center">
          <Reveal variant="scale" className="relative">
            <div className="relative overflow-hidden rounded-[26px] border border-line bg-[#100e0c] p-5 sm:p-7">
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,238,220,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,238,220,0.035)_1px,transparent_1px)] bg-[size:36px_36px]" />
              <div className="relative flex items-center justify-between gap-3 rounded-2xl border border-ember/25 bg-[#17120e] px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-xl border border-ember/25 bg-ember/10 text-ember">
                    <Terminal className="size-4" />
                  </span>
                  <div>
                    <div className="text-[13px] font-medium text-cream">Vulcan desktop</div>
                    <div className="font-mono text-[10px] text-faint">Tauri + React window</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-mint/20 bg-mint/10 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-wider text-mint">
                  <span className="size-1.5 rounded-full bg-mint" />
                  running
                </span>
              </div>

              <div className="relative my-3 flex justify-center">
                <div className="flex flex-col items-center">
                  <span className="h-5 w-px bg-gradient-to-b from-ember/60 to-ember/20" />
                  <span className="rounded-full border border-line bg-black/40 px-3 py-1 font-mono text-[10px] text-muted">
                    child process · reaped on exit
                  </span>
                  <span className="h-5 w-px bg-gradient-to-b from-ember/20 to-ember/60" />
                </div>
              </div>

              <div className="relative rounded-2xl border border-blue/25 bg-[#0f1319] p-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="grid size-9 place-items-center rounded-xl border border-blue/25 bg-blue/10 text-blue">
                    <HardDrive className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium text-cream">Private local engine</div>
                    <div className="font-mono text-[10px] text-faint">
                      127.0.0.1:4319 · own workspace
                    </div>
                  </div>
                  <span className="rounded-md border border-line bg-black/30 px-2 py-1 font-mono text-[9.5px] text-muted">
                    isolated
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {ISOLATED_DIRS.map((dir, index) => (
                    <div
                      key={dir}
                      className="flex items-center gap-2 rounded-lg border border-line bg-black/25 px-2.5 py-1.5 font-mono text-[10px] text-muted"
                      style={{ animationDelay: `${index * 160}ms` }}
                    >
                      {index < 3 ? (
                        <Database className="size-3 text-blue/80" />
                      ) : index === 3 ? (
                        <FolderLock className="size-3 text-amber/80" />
                      ) : index === 4 ? (
                        <HardDrive className="size-3 text-mint/80" />
                      ) : (
                        <KeyRound className="size-3 text-ember/90" />
                      )}
                      {dir}
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-black/25 px-3 py-2.5 text-[11px] text-muted">
                  <div className="flex -space-x-1.5">
                    <span className="size-4 rounded-full border border-line bg-muted/25" />
                    <span className="size-4 rounded-full border border-line bg-blue/30" />
                    <span className="size-4 rounded-full border border-line bg-ember/40" />
                  </div>
                  Your other installs, configs and sessions stay untouched.
                  <Check className="ml-auto size-3.5 shrink-0 text-mint" />
                </div>
              </div>

              <div className="relative mt-4 grid grid-cols-3 gap-2 text-center font-mono text-[9.5px] text-faint">
                {["sessions", "working tree diff", "worktrees"].map((item) => (
                  <div key={item} className="rounded-lg border border-line bg-white/[0.02] px-2 py-2">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          <div className="grid gap-3 sm:grid-cols-2">
            {PILLARS.map((pillar, index) => {
              const Icon = pillar.icon
              return (
                <Reveal key={pillar.title} delay={index * 70}>
                  <article className="h-full rounded-2xl border border-line bg-white/[0.025] p-5 transition-colors hover:border-ember/25">
                    <span className="grid size-9 place-items-center rounded-xl border border-line bg-white/[0.04] text-amber">
                      <Icon className="size-4" />
                    </span>
                    <h3 className="mt-3.5 font-display text-[16px] font-semibold tracking-[-0.02em] text-cream">
                      {pillar.title}
                    </h3>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{pillar.copy}</p>
                  </article>
                </Reveal>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
