import { ArrowRight, Download, FileArchive } from "lucide-react"
import { GithubIcon } from "../GithubIcon"
import { SITE } from "../../content/site"
import { Link } from "../../lib/router"
import { Reveal } from "../Reveal"

export function DownloadBand() {
  const installer = SITE.installers[0]
  return (
    <section className="relative border-t border-line py-20 sm:py-28">
      <div className="section-shell">
        <Reveal variant="scale">
          <div className="relative overflow-hidden rounded-[30px] border border-ember/20 bg-[linear-gradient(135deg,#1d140d_0%,#120f0c_45%,#0d0c0a_100%)] px-6 py-14 text-center sm:px-12 sm:py-20">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-[-50%] h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(255,138,48,0.28),transparent_65%)] blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,238,220,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,238,220,0.035)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_70%_80%_at_50%_50%,#000,transparent)]"
            />

            <div className="relative mx-auto max-w-2xl">
              <div className="kicker justify-center">Windows x64 · v{SITE.version}</div>
              <h2 className="display-title mt-4 text-[clamp(2.2rem,5vw,4rem)] text-cream">
                Ready to{" "}
                <span className="serif-accent gradient-text-ember">forge</span> the next one?
              </h2>
              <p className="mx-auto mt-4 max-w-lg text-[15px] leading-relaxed text-muted">
                Install Vulcan, point it at a project folder and bring your provider key. No
                account, no cloud workspace, no lock-in.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <a href={installer.url} className="btn btn-primary" download>
                  <Download className="size-4" />
                  Download {installer.extension}
                  <span className="font-mono text-[11px] font-medium opacity-70">
                    {installer.size}
                  </span>
                </a>
                <Link to="/download" className="btn btn-ghost">
                  <FileArchive className="size-4 text-amber" />
                  More options
                  <ArrowRight className="size-3.5 opacity-60" />
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-mono text-[10.5px] text-faint">
                <a
                  href={SITE.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-cream"
                >
                  <GithubIcon className="size-3.5" />
                  Source on GitHub
                </a>
                <span className="hidden h-3 w-px bg-line-strong sm:block" />
                <span>MSI also available</span>
                <span className="hidden h-3 w-px bg-line-strong sm:block" />
                <span>Unsigned build · SHA-256 published</span>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
