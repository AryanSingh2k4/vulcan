import { ArrowUpRight, Download } from "lucide-react"
import { SITE } from "../content/site"
import { Link } from "../lib/router"
import { GithubIcon } from "./GithubIcon"
import { LogoLockup } from "./Logo"

const COLUMNS: Array<{
  heading: string
  links: Array<{ label: string; to: string; external?: boolean }>
}> = [
  {
    heading: "Product",
    links: [
      { label: "Features", to: "/#features" },
      { label: "Interactive demo", to: "/#demo" },
      { label: "Download", to: "/download" },
      { label: "Changelog", to: "/changelog" },
    ],
  },
  {
    heading: "Resources",
    links: [
      { label: "Documentation", to: "/docs" },
      { label: "About", to: "/about" },
      { label: "Privacy", to: "/privacy" },
      { label: "Terms", to: "/terms" },
    ],
  },
  {
    heading: "Project",
    links: [
      { label: "GitHub", to: SITE.repoUrl, external: true },
      { label: "Releases", to: SITE.releasesUrl, external: true },
      { label: "Issues", to: SITE.issuesUrl, external: true },
    ],
  },
]

export function Footer() {
  return (
    <footer className="bg-dark text-white">
      <div className="site-container py-16">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
          <div className="max-w-sm">
            <Link to="/" className="inline-flex text-white">
              <LogoLockup />
            </Link>
            <p className="mt-4 text-[14px] leading-relaxed text-white/55">
              A Windows desktop cockpit for coding agents. Review every diff, approve risky tools,
              and keep the whole job on your own machine.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link to="/download" className="btn btn-sm bg-white text-ink hover:bg-white/90">
                <Download className="size-3.5" />
                Download for Windows
              </Link>
              <a
                href={SITE.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="inline-flex size-[38px] items-center justify-center rounded-full border border-white/15 text-white/70 transition-colors hover:border-white/35 hover:text-white"
              >
                <GithubIcon className="size-4" />
              </a>
            </div>
          </div>

          {COLUMNS.map((column) => (
            <div key={column.heading} className="flex flex-col gap-2.5">
              <div className="mb-1 text-[12px] font-semibold text-white/40">{column.heading}</div>
              {column.links.map((link) =>
                link.external ? (
                  <a
                    key={link.label}
                    href={link.to}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-fit items-center gap-1 text-[14px] text-white/65 transition-colors hover:text-white"
                  >
                    {link.label}
                    <ArrowUpRight className="size-3 text-white/35" />
                  </a>
                ) : (
                  <Link
                    key={link.label}
                    to={link.to}
                    className="inline-flex w-fit text-[14px] text-white/65 transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                ),
              )}
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-[12.5px] text-white/40 sm:flex-row sm:items-center">
          <span>© 2026 Vulcan. Built for Windows.</span>
          <span className="inline-flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-mint" />
            v{SITE.version} · Windows 10 / 11 x64
          </span>
        </div>
      </div>
    </footer>
  )
}
