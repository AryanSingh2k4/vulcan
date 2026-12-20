import { ArrowUpRight, Download, Menu, X } from "lucide-react"
import { useEffect, useState } from "react"
import { SITE } from "../content/site"
import { cn } from "../lib/cn"
import { useScrolled } from "../lib/hooks"
import { Link, useRouter } from "../lib/router"
import { GithubIcon } from "./GithubIcon"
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
  const scrolled = useScrolled(10)
  const [open, setOpen] = useState(false)

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [open])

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
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-200",
        scrolled || open
          ? "border-b border-line bg-paper/85 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent",
      )}
    >
      <div className="site-container relative flex h-[72px] items-center justify-between gap-4">
        <Link to="/" aria-label="Vulcan home" className="relative z-10 inline-flex shrink-0 items-center" onClick={() => setOpen(false)}>
          <LogoLockup />
        </Link>

        <nav
          aria-label="Primary"
          className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 rounded-full border border-line bg-card/90 p-1 shadow-soft backdrop-blur-md lg:flex"
        >
          {LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={cn(
                "inline-flex h-9 items-center rounded-full px-3.5 text-[13.5px] font-medium transition-colors",
                isActive(link.to)
                  ? "bg-ink text-white"
                  : "text-muted hover:bg-paper hover:text-ink",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="relative z-10 flex items-center gap-2">
          <a
            href={SITE.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Vulcan on GitHub"
            className="hidden size-10 items-center justify-center rounded-full border border-line bg-card text-ink transition-colors hover:border-line-strong sm:inline-flex"
          >
            <GithubIcon className="size-[17px]" />
          </a>
          <Link to="/download" className="btn btn-dark btn-sm hidden h-10 px-[18px] sm:inline-flex">
            <Download className="size-4" />
            Download
          </Link>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
            className="inline-flex size-10 items-center justify-center rounded-full border border-line bg-card text-ink lg:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="fixed inset-x-0 bottom-0 top-[72px] z-40 overflow-y-auto border-t border-line bg-paper px-5 pb-10 pt-4 lg:hidden">
          <nav aria-label="Mobile" className="mx-auto flex max-w-md flex-col">
            {LINKS.map((link) => (
              <button
                key={link.to}
                type="button"
                onClick={() => {
                  setOpen(false)
                  navigate(link.to)
                }}
                className="flex h-14 items-center justify-between border-b border-line text-left text-[18px] font-medium text-ink"
              >
                {link.label}
                <ArrowUpRight className="size-4 text-faint" />
              </button>
            ))}
            <a
              href={SITE.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-14 items-center justify-between border-b border-line text-[18px] font-medium text-ink"
            >
              GitHub
              <ArrowUpRight className="size-4 text-faint" />
            </a>
          </nav>
          <div className="mx-auto mt-6 flex max-w-md flex-col gap-3">
            <Link to="/download" className="btn btn-dark w-full" onClick={() => setOpen(false)}>
              <Download className="size-4" />
              Download for Windows · v{SITE.version}
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  )
}
