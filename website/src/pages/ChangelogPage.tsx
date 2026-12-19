import { ArrowUpRight, Download, GitCommitHorizontal, Sparkles } from "lucide-react"
import { Reveal } from "../components/Reveal"
import { RELEASES } from "../content/changelog"
import { SITE } from "../content/site"
import { Link } from "../lib/router"

function ReleaseList({
  title,
  items,
  tone,
}: {
  title: string
  items?: string[]
  tone: "added" | "changed" | "removed" | "fixed"
}) {
  if (!items || items.length === 0) return null
  const toneClass =
    tone === "added"
      ? "text-mint"
      : tone === "changed"
        ? "text-blue"
        : tone === "removed"
          ? "text-coral"
          : "text-amber"
  return (
    <div className="mt-6">
      <h3 className={`font-mono text-[10px] uppercase tracking-[0.16em] ${toneClass}`}>{title}</h3>
      <ul className="changelog-list mt-2.5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

export function ChangelogPage() {
  return (
    <div className="page-glow min-h-screen">
      <section className="relative overflow-hidden border-b border-line pb-14 pt-[calc(var(--nav-h)+58px)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[-10%] top-[-30%] h-[480px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(255,138,48,0.16),transparent_65%)] blur-3xl"
        />
        <div className="section-shell relative">
          <div className="kicker">Changelog</div>
          <div className="mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h1 className="display-title text-[clamp(2.4rem,5.6vw,4.4rem)] text-cream">
                Every release,{" "}
                <span className="serif-accent gradient-text-ember">on the record.</span>
              </h1>
              <p className="mt-4 max-w-xl text-[15px] leading-[1.75] text-muted">
                Vulcan follows Semantic Versioning and Conventional Commits. Here is what changed
                from the first desktop shell to {SITE.version}.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {RELEASES.slice(0, 4).map((release) => (
                <a
                  key={release.version}
                  href={`#v${release.version}`}
                  className="inline-flex items-center rounded-full border border-line bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] text-muted transition-colors hover:border-ember/35 hover:text-gold"
                >
                  v{release.version}
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell py-14 sm:py-20">
        <div className="relative mx-auto max-w-4xl">
          <div
            aria-hidden="true"
            className="absolute bottom-6 left-[15px] top-3 hidden w-px bg-gradient-to-b from-ember/60 via-line to-transparent sm:block"
          />
          <div className="space-y-5">
            {RELEASES.map((release, index) => (
              <Reveal key={release.version} delay={index * 40} variant="left">
                <div className="relative sm:pl-12">
                  <span className="absolute left-0 top-8 hidden size-[31px] place-items-center rounded-full border border-line bg-[#12100d] sm:grid">
                    <GitCommitHorizontal
                      className={release.latest ? "size-4 text-ember" : "size-4 text-faint"}
                    />
                  </span>
                  <article id={`v${release.version}`} className="release-card scroll-mt-28">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className={`release-tag ${release.latest ? "latest" : ""}`}>
                        {release.latest ? <Sparkles className="mr-1 size-3" /> : null}v
                        {release.version}
                      </span>
                      {release.latest ? (
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ember">
                          Latest
                        </span>
                      ) : null}
                      <span className="ml-auto font-mono text-[11px] text-faint">{release.date}</span>
                    </div>
                    {release.title ? (
                      <h2 className="mt-4 font-display text-[24px] font-semibold tracking-[-0.03em] text-cream">
                        {release.title}
                      </h2>
                    ) : null}
                    <ReleaseList title="Added" items={release.added} tone="added" />
                    <ReleaseList title="Changed" items={release.changed} tone="changed" />
                    <ReleaseList title="Removed" items={release.removed} tone="removed" />
                    <ReleaseList title="Fixed" items={release.fixed} tone="fixed" />
                    {release.latest ? (
                      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
                        <Link to="/download" className="btn btn-primary btn-sm">
                          <Download className="size-3.5" />
                          Download v{release.version}
                        </Link>
                        <a
                          href={SITE.latestReleaseUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-link !text-[12.5px]"
                        >
                          View on GitHub <ArrowUpRight className="size-3.5" />
                        </a>
                      </div>
                    ) : null}
                  </article>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
