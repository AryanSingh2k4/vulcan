import { Download } from "lucide-react"
import { Reveal } from "../components/Reveal"
import { RELEASES } from "../content/changelog"
import { SITE } from "../content/site"
import { Link } from "../lib/router"

function ReleaseList({ title, items, tone }: { title: string; items?: string[]; tone: string }) {
  if (!items || items.length === 0) return null
  return (
    <div className="mt-6">
      <h3 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-faint">{title}</h3>
      <ul className="mt-2.5 space-y-2">
        {items.map((item) => (
          <li key={item} className="flex gap-2.5 text-[14px] leading-[1.65] text-muted">
            <span
              className={`mt-[9px] size-1.5 shrink-0 rounded-full ${
                tone === "added" ? "bg-mint" : tone === "fixed" ? "bg-blue" : tone === "removed" ? "bg-accent" : "bg-faint"
              }`}
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ChangelogPage() {
  return (
    <div className="min-h-screen bg-paper pb-24 pt-[calc(72px+48px)]">
      <div className="site-container">
        <div className="mx-auto max-w-[760px]">
          <div className="text-[13px] font-semibold text-accent">Changelog</div>
          <h1 className="mt-3 text-[clamp(2.2rem,4.8vw,3.6rem)] font-semibold leading-[1.03] tracking-[-0.05em] text-ink">
            What changed in each version
          </h1>
          <p className="mt-4 max-w-[560px] text-[16px] leading-relaxed text-muted">
            Vulcan follows Semantic Versioning and Conventional Commits. Here is the record from the
            first desktop shell to {SITE.version}.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {RELEASES.slice(0, 5).map((release) => (
              <a
                key={release.version}
                href={`#v${release.version}`}
                className="rounded-full border border-line bg-card px-3 py-1.5 font-mono text-[11.5px] text-muted transition-colors hover:border-line-strong hover:text-ink"
              >
                v{release.version}
              </a>
            ))}
          </div>
        </div>

        <div className="mx-auto mt-12 max-w-[760px] space-y-4">
          {RELEASES.map((release, index) => (
            <Reveal key={release.version} delay={index * 30}>
              <article id={`v${release.version}`} className="scroll-mt-24 rounded-[22px] border border-line bg-card p-6 shadow-soft sm:p-8">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`inline-flex h-7 items-center rounded-full px-2.5 font-mono text-[12px] font-medium ${
                      release.latest ? "bg-accent text-white" : "border border-line bg-paper text-ink"
                    }`}
                  >
                    v{release.version}
                  </span>
                  {release.latest ? (
                    <span className="text-[12px] font-semibold text-accent">Latest</span>
                  ) : null}
                  <span className="ml-auto text-[13px] text-faint">{release.date}</span>
                </div>
                {release.title ? (
                  <h2 className="mt-4 text-[24px] font-semibold tracking-[-0.03em] text-ink">
                    {release.title}
                  </h2>
                ) : null}
                <ReleaseList title="Added" items={release.added} tone="added" />
                <ReleaseList title="Changed" items={release.changed} tone="changed" />
                <ReleaseList title="Removed" items={release.removed} tone="removed" />
                <ReleaseList title="Fixed" items={release.fixed} tone="fixed" />
                {release.latest ? (
                  <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-line pt-6">
                    <Link to="/download" className="btn btn-dark btn-sm">
                      <Download className="size-3.5" />
                      Download v{release.version}
                    </Link>
                    <a
                      href={SITE.latestReleaseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-link !text-[13px]"
                    >
                      View on GitHub
                    </a>
                  </div>
                ) : null}
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </div>
  )
}
