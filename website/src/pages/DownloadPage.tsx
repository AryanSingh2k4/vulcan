import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  FileArchive,
  HardDrive,
  Monitor,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react"
import { useState } from "react"
import { CodeBlock } from "../components/CodeBlock"
import { Reveal } from "../components/Reveal"
import { SITE } from "../content/site"
import { cn } from "../lib/cn"
import { Link } from "../lib/router"

function Checksum({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard can be blocked; the value remains selectable.
    }
  }
  return (
    <div className="mt-4 flex items-center gap-2 rounded-lg border border-line bg-black/25 px-2.5 py-2">
      <span className="font-mono text-[9.5px] uppercase tracking-wider text-faint">SHA-256</span>
      <code className="min-w-0 flex-1 truncate font-mono text-[10.5px] text-muted" title={value}>
        {value}
      </code>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label="Copy SHA-256 checksum"
        className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md border border-line px-2 text-[10px] text-muted transition-colors hover:border-ember/30 hover:text-cream"
      >
        {copied ? <Check className="size-3 text-mint" /> : <Copy className="size-3" />}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  )
}

export function DownloadPage() {
  return (
    <div className="page-glow min-h-screen">
      <section className="relative overflow-hidden border-b border-line pb-16 pt-[calc(var(--nav-h)+58px)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(255,138,48,0.2),transparent_65%)] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,238,220,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,238,220,0.035)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_70%_80%_at_50%_0%,#000,transparent)]"
        />
        <div className="section-shell relative">
          <div className="kicker">Download</div>
          <div className="mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h1 className="display-title text-[clamp(2.4rem,5.6vw,4.4rem)] text-cream">
                Get Vulcan for{" "}
                <span className="serif-accent gradient-text-ember">Windows.</span>
              </h1>
              <p className="mt-4 max-w-xl text-[15px] leading-[1.75] text-muted">
                Version {SITE.version}, released {SITE.releaseDate}. Pick an installer, verify the
                checksum if you like, and point the new-chat screen at a project folder.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] text-muted">
                <Monitor className="size-3.5 text-amber" />
                Windows 10 / 11 · x64
              </span>
              <a
                href={SITE.latestReleaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link"
              >
                Release notes <ArrowUpRight className="size-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell py-14 sm:py-20">
        <div className="grid gap-4 lg:grid-cols-2">
          {SITE.installers.map((installer, index) => (
            <Reveal key={installer.id} delay={index * 90}>
              <article
                className={cn(
                  "relative flex h-full flex-col overflow-hidden rounded-[24px] border p-6 sm:p-7",
                  installer.recommended
                    ? "border-ember/30 bg-[linear-gradient(160deg,rgba(255,138,48,0.12),rgba(255,238,220,0.02)_45%),#12100d]"
                    : "border-line bg-white/[0.02]",
                )}
              >
                {installer.recommended ? (
                  <span className="absolute right-5 top-5 rounded-full bg-gradient-to-r from-amber to-ember px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#1b0d04]">
                    Recommended
                  </span>
                ) : null}
                <span
                  className={cn(
                    "grid size-11 place-items-center rounded-xl border",
                    installer.recommended
                      ? "border-ember/25 bg-ember/10 text-ember"
                      : "border-line bg-white/[0.03] text-muted",
                  )}
                >
                  {installer.recommended ? (
                    <Download className="size-5" />
                  ) : (
                    <FileArchive className="size-5" />
                  )}
                </span>
                <h2 className="mt-5 font-display text-[24px] font-semibold tracking-[-0.03em] text-cream">
                  {installer.label}
                </h2>
                <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
                  {installer.description}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
                  <span className="rounded-md border border-line bg-black/25 px-2 py-1 text-muted">
                    {installer.file}
                  </span>
                  <span className="rounded-md border border-line bg-black/25 px-2 py-1 text-muted">
                    {installer.size}
                  </span>
                  <span className="rounded-md border border-line bg-black/25 px-2 py-1 text-muted">
                    {installer.extension}
                  </span>
                </div>
                <Checksum value={installer.sha256} />
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <a
                    href={installer.url}
                    download
                    className={cn("btn", installer.recommended ? "btn-primary" : "btn-ghost")}
                  >
                    <Download className="size-4" />
                    Download {installer.extension}
                    <span className="font-mono text-[11px] opacity-70">{installer.size}</span>
                  </a>
                </div>
                <p className="mt-4 text-[11px] leading-relaxed text-faint">
                  Links point to the {SITE.version} assets on GitHub Releases. If a download fails,
                  grab it from the{" "}
                  <a
                    href={SITE.releasesUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber hover:text-gold"
                  >
                    releases page
                  </a>
                  .
                </p>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal delay={120} className="mt-5">
          <div className="callout">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber" />
            <span>
              <strong>Unsigned build.</strong> These installers are not code-signed yet, so Windows
              SmartScreen may show a warning. Compare the SHA-256 checksum above before choosing
              <em> More info → Run anyway</em>.
            </span>
          </div>
        </Reveal>

        <div className="mt-16 grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <Reveal>
            <div className="kicker">Install</div>
            <h2 className="display-title mt-4 text-[clamp(1.8rem,3.6vw,2.5rem)] text-cream">
              Three steps to a{" "}
              <span className="serif-accent gradient-text-ember">first run.</span>
            </h2>
            <ol className="mt-7 space-y-4">
              {[
                {
                  icon: Download,
                  title: "Run the installer",
                  copy: "The .exe sets up a per-user install. The MSI is for managed machines and deployment tools.",
                },
                {
                  icon: ShieldCheck,
                  title: "Verify the checksum (optional)",
                  copy: "Open PowerShell and compare the hash printed for your download with the value on this page.",
                },
                {
                  icon: Sparkles,
                  title: "Pick a folder and prompt",
                  copy: "Choose your project folder on the new-chat screen, connect a provider in Settings → Providers, then send your first prompt.",
                },
              ].map((step, index) => {
                const Icon = step.icon
                return (
                  <li key={step.title} className="flex gap-4 rounded-2xl border border-line bg-white/[0.02] p-4">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-white/[0.04] font-mono text-[11px] text-amber">
                      0{index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="flex items-center gap-2 text-[14px] font-medium text-cream">
                        <Icon className="size-4 text-muted" />
                        {step.title}
                      </h3>
                      <p className="mt-1 text-[13px] leading-relaxed text-muted">{step.copy}</p>
                    </div>
                  </li>
                )
              })}
            </ol>
            <CodeBlock
              className="mt-5"
              label="PowerShell · verify download"
              code={`Get-FileHash .\\Vulcan_${SITE.version}_x64-setup.exe -Algorithm SHA256
# compare with the SHA-256 printed on this page`}
            />
          </Reveal>

          <Reveal delay={100}>
            <div className="kicker">System requirements</div>
            <h2 className="display-title mt-4 text-[clamp(1.8rem,3.6vw,2.5rem)] text-cream">
              What you need.
            </h2>
            <div className="mt-7 overflow-hidden rounded-2xl border border-line bg-white/[0.02]">
              {SITE.requirements.map((item) => (
                <div
                  key={item.label}
                  className="flex gap-5 border-t border-line px-4 py-3.5 first:border-t-0"
                >
                  <span className="w-20 shrink-0 font-mono text-[10.5px] uppercase tracking-wider text-faint">
                    {item.label}
                  </span>
                  <span className="min-w-0 flex-1 text-[13.5px] leading-relaxed text-muted">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-5 rounded-2xl border border-line bg-white/[0.02] p-5">
              <h3 className="flex items-center gap-2 text-[14px] font-medium text-cream">
                <HardDrive className="size-4 text-amber" />
                Where things live
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                App state, local review comments and the private engine live under{" "}
                <code className="rounded border border-line bg-black/25 px-1.5 py-0.5 font-mono text-[11px] text-gold">
                  %APPDATA%\ai.vulcan.desktop
                </code>
                . Uninstalling Vulcan leaves your project folders untouched.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link to="/docs#privacy" className="btn btn-soft">
                  Data &amp; privacy
                </Link>
                <a
                  href={SITE.releasesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-soft"
                >
                  All releases <ArrowUpRight className="size-3.5" />
                </a>
              </div>
            </div>
          </Reveal>
        </div>

        <Reveal delay={120} className="mt-16">
          <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-line bg-white/[0.02] p-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-white/[0.04] text-amber">
                <Terminal className="size-5" />
              </span>
              <div>
                <h3 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-cream">
                  Prefer to build it yourself?
                </h3>
                <p className="mt-1 text-[13px] text-muted">
                  Clone the repository, run the Tauri desktop app and produce your own installers.
                </p>
              </div>
            </div>
            <Link to="/docs#source" className="btn btn-ghost btn-sm shrink-0">
              Build from source
            </Link>
          </div>
        </Reveal>
      </section>
    </div>
  )
}
