import { ArrowUpRight } from "lucide-react"
import { GithubIcon } from "./GithubIcon"
import { SITE } from "../content/site"
import { Link } from "../lib/router"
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
    <footer className="site-footer">
      <div className="section-shell py-16 md:py-20">
        <div className="grid gap-12 md:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]">
          <div className="max-w-xs">
            <Link to="/" className="inline-flex">
              <LogoLockup />
            </Link>
            <p className="mt-4 text-[14px] leading-relaxed text-muted">
              A local-first Windows cockpit for coding agents. Plan, edit, review every diff, and
              ship with receipts.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-line bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] text-muted">
              <span className="status-dot" />
              v{SITE.version} · Windows x64
            </div>
          </div>

          {COLUMNS.map((column) => (
            <div key={column.heading} className="flex flex-col gap-3">
              <div className="footer-heading">{column.heading}</div>
              {column.links.map((link) =>
                link.external ? (
                  <a
                    key={link.label}
                    href={link.to}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-link items-center gap-1.5"
                  >
                    {link.label}
                    <ArrowUpRight className="size-3 text-faint" />
                  </a>
                ) : (
                  <Link key={link.label} to={link.to} className="footer-link">
                    {link.label}
                  </Link>
                ),
              )}
            </div>
          ))}
        </div>

        <div className="hairline my-10" />

        <div className="flex flex-col items-start justify-between gap-4 text-[12px] text-faint sm:flex-row sm:items-center">
          <p>© 2026 Vulcan. Built for Windows.</p>
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-mint" />
              Local-first by architecture
            </span>
            <a
              href={SITE.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-cream"
            >
              <GithubIcon className="size-3.5" />
              Source
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
