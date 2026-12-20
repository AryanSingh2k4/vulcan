import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  FileArchive,
  FolderOpen,
  Monitor,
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
      // Clipboard can be blocked; the value stays selectable.
    }
  }
  return (
    <div className="mt-4 flex items-center gap-2 rounded-lg border border-line bg-paper px-3 py-2">
      <span className="shrink-0 text-[10.5px] font-semibold text-faint">SHA-256</span>
      <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted" title={value}>
        {value}
      </code>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label="Copy SHA-256 checksum"
        className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-line bg-card px-2 text-[11.5px] text-muted transition-colors hover:border-line-strong hover:text-ink"
      >
        {copied ? <Check className="size-3 text-mint" /> : <Copy className="size-3" />}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  )
}

export function DownloadPage() {
  return (
    <div className="min-h-screen bg-paper pb-24 pt-[calc(72px+48px)]">
      <div className="site-container">
        <div className="mx-auto max-w-[720px] text-center">
          <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-line bg-card px-3 py-1.5 text-[12.5px] text-muted shadow-soft">
            <span className="rounded-full bg-accent px-2 py-0.5 text-[10.5px] font-semibold text-white">
              v{SITE.version}
            </span>
            Released {SITE.releaseDate}
          </div>
          <h1 className="mt-5 text-balance text-[clamp(2.3rem,5vw,3.8rem)] font-semibold leading-[1.02] tracking-[-0.05em] text-ink">
            Download Vulcan
          </h1>
          <p className="mx-auto mt-4 max-w-[520px] text-[16px] leading-relaxed text-muted">
            Pick an installer, verify the checksum if you like, and choose your project folder on
            the new-chat screen.
          </p>
        </div>

        <div className="mx-auto mt-12 grid max-w-[1000px] gap-4 lg:grid-cols-2">
          {SITE.installers.map((installer, index) => (
            <Reveal key={installer.id} delay={index * 70}>
              <article
                className={cn(
                  "flex h-full flex-col rounded-[22px] border bg-card p-6 shadow-soft sm:p-7",
                  installer.recommended ? "border-ink/20" : "border-line",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={cn(
                      "grid size-11 place-items-center rounded-xl",
                      installer.recommended ? "bg-accent-soft text-accent" : "bg-paper text-muted",
                    )}
                  >
                    {installer.recommended ? <Download className="size-5" /> : <FileArchive className="size-5" />}
                  </span>
                  {installer.recommended ? (
                    <span className="rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-semibold text-accent">
                      Recommended
                    </span>
                  ) : null}
                </div>
                <h2 className="mt-5 text-[21px] font-semibold tracking-[-0.025em] text-ink">
                  {installer.label}
                </h2>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{installer.description}</p>
                <div className="mt-5 flex flex-wrap gap-2 font-mono text-[11px] text-muted">
                  <span className="rounded-md border border-line bg-paper px-2 py-1">{installer.file}</span>
                  <span className="rounded-md border border-line bg-paper px-2 py-1">{installer.architecture}</span>
                  <span className="rounded-md border border-line bg-paper px-2 py-1">{installer.size}</span>
                </div>
                <Checksum value={installer.sha256} />
                <div className="mt-5 flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href={installer.url}
                    download
                    className={cn("btn w-full sm:w-auto", installer.recommended ? "btn-dark" : "btn-light")}
                  >
                    <Download className="size-4" />
                    Download {installer.extension}
                  </a>
                </div>
                <p className="mt-4 text-[12px] leading-relaxed text-faint">
                  Links to the v{SITE.version} asset on GitHub Releases.{" "}
                  <a
                    href={SITE.releasesUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-line-strong underline-offset-2 hover:text-ink"
                  >
                    All releases
                  </a>
                </p>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal className="mx-auto mt-4 max-w-[1000px]">
          <div className="flex items-start gap-3 rounded-2xl border border-amber/20 bg-amber-soft/60 px-4 py-3.5 text-[13.5px] leading-relaxed text-ink/80">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber" />
            <span>
              <strong className="font-semibold text-ink">Unsigned build.</strong> These installers are
              not code-signed yet, so Windows SmartScreen may show a warning. Compare the SHA-256
              checksum above before choosing <em>More info → Run anyway</em>.
            </span>
          </div>
        </Reveal>

        <div className="mx-auto mt-16 grid max-w-[1000px] gap-10 lg:grid-cols-2 lg:gap-14">
          <Reveal>
            <h2 className="text-[24px] font-semibold tracking-[-0.03em] text-ink">Install</h2>
            <ol className="mt-5 space-y-5">
              {[
                {
                  icon: Download,
                  title: "Run the installer",
                  copy: "The .exe sets up a per-user install. The MSI is for managed machines and deployment tools.",
                },
                {
                  icon: Terminal,
                  title: "Verify the checksum (optional)",
                  copy: "Open PowerShell and compare the hash of your download with the value on this page.",
                },
                {
                  icon: FolderOpen,
                  title: "Pick a folder and prompt",
                  copy: "Choose your project folder on the new-chat screen, connect a provider in Settings → Providers, then send your first prompt.",
                },
              ].map((step, index) => {
                const Icon = step.icon
                return (
                  <li key={step.title} className="flex gap-4">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-card text-[12px] font-semibold text-ink">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
                        <Icon className="size-4 text-muted" />
                        {step.title}
                      </h3>
                      <p className="mt-1 text-[14px] leading-relaxed text-muted">{step.copy}</p>
                    </div>
                  </li>
                )
              })}
            </ol>
            <CodeBlock
              label="PowerShell · verify download"
              code={`Get-FileHash .\\Vulcan_${SITE.version}_x64-setup.exe -Algorithm SHA256
# compare with the SHA-256 printed on this page`}
            />
          </Reveal>

          <Reveal delay={70}>
            <h2 className="text-[24px] font-semibold tracking-[-0.03em] text-ink">Requirements</h2>
            <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-card">
              {SITE.requirements.map((item) => (
                <div key={item.label} className="flex gap-5 border-t border-line px-4 py-3.5 first:border-t-0">
                  <span className="w-20 shrink-0 text-[12px] font-semibold text-faint">{item.label}</span>
                  <span className="min-w-0 flex-1 text-[14px] leading-relaxed text-muted">{item.value}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-2xl border border-line bg-card p-5">
              <h3 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
                <Monitor className="size-4 text-muted" />
                Where things live
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">
                App state, local review comments and the private engine live under{" "}
                <code className="rounded-md bg-paper px-1.5 py-0.5 font-mono text-[12px] text-ink">
                  %APPDATA%\ai.vulcan.desktop
                </code>
                . Uninstalling Vulcan leaves your project folders untouched.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link to="/docs#privacy" className="btn btn-light btn-sm">
                  Data &amp; privacy
                </Link>
                <a
                  href={SITE.releasesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-light btn-sm"
                >
                  All releases <ArrowUpRight className="size-3.5" />
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  )
}
