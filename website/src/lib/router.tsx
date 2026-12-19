import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react"

export const ROUTES = [
  "/",
  "/docs",
  "/download",
  "/changelog",
  "/about",
  "/privacy",
  "/terms",
] as const

export type RoutePath = (typeof ROUTES)[number]

export const PAGE_META: Record<string, { title: string; description: string }> = {
  "/": {
    title: "Vulcan — The agent cockpit that shows its work",
    description:
      "Plan, edit, review every diff, approve risky tools, and ship with receipts. A local-first coding agent cockpit for Windows.",
  },
  "/docs": {
    title: "Docs — Vulcan",
    description:
      "Everything you need to run Vulcan: installation, workspace tour, review loop, settings, engine architecture and keyboard shortcuts.",
  },
  "/download": {
    title: "Download — Vulcan",
    description:
      "Download Vulcan 0.5.0 for Windows x64. Installer, MSI package, checksums and system requirements.",
  },
  "/changelog": {
    title: "Changelog — Vulcan",
    description: "Every release of Vulcan, from the first shell to the current control plane.",
  },
  "/about": {
    title: "About — Vulcan",
    description:
      "Vulcan is an independent local-first desktop cockpit built on the open-source OpenCode engine.",
  },
  "/privacy": {
    title: "Privacy — Vulcan",
    description: "Vulcan is local-first by architecture and the website is a static site with no tracking.",
  },
  "/terms": {
    title: "Terms — Vulcan",
    description: "Plain-language terms for using Vulcan and this website.",
  },
}

interface RouterValue {
  pathname: string
  hash: string
  navigate: (to: string, options?: { replace?: boolean }) => void
}

const RouterContext = createContext<RouterValue | null>(null)

function normalizePath(raw: string): string {
  const withoutOrigin = raw.replace(/^https?:\/\/[^/]+/i, "")
  const pathPart = withoutOrigin.split("?")[0]?.split("#")[0] ?? "/"
  const trimmed = pathPart.replace(/\/+$/, "")
  return trimmed.length === 0 ? "/" : trimmed
}

function currentLocation() {
  if (typeof window === "undefined") return { pathname: "/", hash: "" }
  return {
    pathname: normalizePath(window.location.pathname),
    hash: window.location.hash,
  }
}

function scrollToHash(hash: string, behavior: ScrollBehavior) {
  if (!hash) {
    window.scrollTo({ top: 0, behavior })
    return
  }
  const id = decodeURIComponent(hash.replace(/^#/, ""))
  window.requestAnimationFrame(() => {
    const target = document.getElementById(id)
    if (target) {
      target.scrollIntoView({ behavior, block: "start" })
    } else {
      window.scrollTo({ top: 0, behavior })
    }
  })
}

export function RouterProvider({ children }: { children: ReactNode }) {
  const initial = currentLocation()
  const [state, setState] = useState(initial)

  useEffect(() => {
    const sync = () => {
      setState(currentLocation())
    }
    window.addEventListener("popstate", sync)
    return () => window.removeEventListener("popstate", sync)
  }, [])

  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    const [beforeHash, rawHash] = to.split("#")
    const pathname = normalizePath(beforeHash || "/")
    const hash = rawHash ? `#${rawHash}` : ""
    const url = `${pathname}${hash}`
    const same = pathname === normalizePath(window.location.pathname) && hash === window.location.hash
    if (!same) {
      if (options?.replace) window.history.replaceState(null, "", url)
      else window.history.pushState(null, "", url)
      setState({ pathname, hash })
    }
    const meta = PAGE_META[pathname]
    if (meta) document.title = meta.title
    const behavior: ScrollBehavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth"
    if (hash && same) {
      scrollToHash(hash, behavior)
    } else if (hash) {
      window.requestAnimationFrame(() => scrollToHash(hash, "auto"))
    } else {
      window.scrollTo({ top: 0, behavior: "auto" })
    }
  }, [])

  useEffect(() => {
    const meta = PAGE_META[state.pathname]
    if (meta) {
      document.title = meta.title
      const description = document.querySelector('meta[name="description"]')
      if (description) description.setAttribute("content", meta.description)
    }
    if (state.hash) {
      const timer = window.setTimeout(() => scrollToHash(state.hash, "auto"), 60)
      return () => window.clearTimeout(timer)
    }
    return undefined
  }, [state.pathname, state.hash])

  const value = useMemo(
    () => ({ pathname: state.pathname, hash: state.hash, navigate }),
    [state.pathname, state.hash, navigate],
  )

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>
}

export function useRouter(): RouterValue {
  const value = useContext(RouterContext)
  if (!value) throw new Error("useRouter must be used inside RouterProvider")
  return value
}

export function Link({
  to,
  children,
  className,
  onClick,
  ...rest
}: {
  to: string
  children: ReactNode
  className?: string
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "onClick">) {
  const { navigate } = useRouter()
  const external = /^(https?:|mailto:)/i.test(to)
  if (external) {
    return (
      <a
        href={to}
        className={className}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onClick}
        {...rest}
      >
        {children}
      </a>
    )
  }
  return (
    <a
      href={to}
      className={className}
      onClick={(event) => {
        onClick?.(event)
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return
        }
        event.preventDefault()
        navigate(to)
      }}
      {...rest}
    >
      {children}
    </a>
  )
}
