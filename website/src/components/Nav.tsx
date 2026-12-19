import { ArrowUpRight, Download, Menu, X } from "lucide-react"
import { GithubIcon } from "./GithubIcon"
import { useEffect, useState } from "react"
import { SITE } from "../content/site"
import { cn } from "../lib/cn"
import { useScrollProgress } from "../lib/hooks"
import { Link, useRouter } from "../lib/router"
import { LogoLockup } from "./Logo"

const LINKS = [
  { label: "Features", to: "/#features" },
  { label: "Demo", to: "/#demo" },
  { label: "Docs", to: "/docs" },
  { label: "Changelog", to: "/changelog" },
  { label: "About", to: "/about" },
]

export function Nav() {
  const { pathname, navigate } = useRouter()
  const { progress, scrolled } = useScrollProgress()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  const isActive = (to: string) => {
    if (to.startsWith("/#")) return false
    if (to === "/") return pathname === "/"
    return pathname === to || pathname.startsWith(`${to}/`)
  }

  return (
    <>
      <div
        aria-hidden="true"
        className="scroll-progress"
        style={{ width: `${progress * 100}%` }}
      />
      <header className={cn("site-nav", scrolled && "is-scrolled")}>
        <div className="section-shell flex h-full items-center justify-between gap-4">
          <Link
            to="/"
            aria-label="Vulcan home"
            className="group inline-flex items-center"
            onClick={() => setOpen(false)}
          >
            <LogoLockup compact className="transition-transform duration-500 group-hover:scale-[1.02]" />
          </Link>

          <nav className="hidden items-center gap-0.5 md:flex" aria-label="Primary">
            {LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={cn("nav-link", isActive(link.to) && "is-active")}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <a
              href={SITE.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Vulcan on GitHub"
              className="hidden size-9 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-line-strong hover:text-cream sm:inline-flex"
            >
              <GithubIcon className="size-4" />
            </a>
            <Link to="/download" className="btn btn-primary btn-sm hidden sm:inline-flex">
              <Download className="size-3.5" />
              Download
              <span className="font-mono text-[11px] font-medium opacity-70">v{SITE.version}</span>
            </Link>
            <button
              type="button"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
              className="inline-flex size-9 items-center justify-center rounded-full border border-line text-cream md:hidden"
            >
              {open ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>

        {open ? (
          <div className="route-fade fixed inset-x-0 bottom-0 top-[var(--nav-h)] overflow-y-auto border-t border-line bg-[#0c0b09] px-5 pb-8 pt-4 md:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile">
              {LINKS.map((link) => (
                <button
                  key={link.to}
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    navigate(link.to)
                  }}
                  className="flex h-11 items-center justify-between rounded-xl px-3 text-left text-[15px] font-medium text-cream transition-colors hover:bg-white/5"
                >
                  {link.label}
                  <ArrowUpRight className="size-4 text-faint" />
                </button>
              ))}
              <a
                href={SITE.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 items-center justify-between rounded-xl px-3 text-left text-[15px] font-medium text-muted"
              >
                GitHub
                <ArrowUpRight className="size-4 text-faint" />
              </a>
            </nav>
            <Link
              to="/download"
              className="btn btn-primary mt-4 w-full"
              onClick={() => setOpen(false)}
            >
              <Download className="size-4" />
              Download for Windows · v{SITE.version}
            </Link>
          </div>
        ) : null}
      </header>
    </>
  )
}
