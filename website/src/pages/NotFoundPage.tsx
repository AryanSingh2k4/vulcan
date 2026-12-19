import { ArrowLeft, BookOpen, Download, Flame } from "lucide-react"
import { VulcanGlyph } from "../components/Logo"
import { Link } from "../lib/router"

export function NotFoundPage() {
  return (
    <section className="hero-atmosphere relative flex min-h-[86vh] items-center justify-center overflow-hidden px-5 pb-20 pt-[calc(var(--nav-h)+40px)]">
      <div className="hero-grid" aria-hidden="true" />
      <div className="hero-spotlight left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-30" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-2xl text-center">
        <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl border border-ember/25 bg-[#1b1510] shadow-[0_0_50px_-10px_rgba(255,138,48,0.5)]">
          <VulcanGlyph className="size-9" />
        </span>
        <div className="mt-8 font-mono text-[11px] uppercase tracking-[0.22em] text-ember">
          404 · Off the anvil
        </div>
        <h1 className="display-title mt-4 text-[clamp(2.6rem,6vw,4.8rem)] text-cream">
          This trail went{" "}
          <span className="serif-accent gradient-text-ember">cold.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-md text-[15px] leading-[1.75] text-muted">
          The page you were looking for does not exist — or it moved while the forge was hot.
          Pick a direction below.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/" className="btn btn-primary">
            <ArrowLeft className="size-4" />
            Back to home
          </Link>
          <Link to="/docs" className="btn btn-ghost">
            <BookOpen className="size-4 text-amber" />
            Read the docs
          </Link>
          <Link to="/download" className="btn btn-ghost">
            <Download className="size-4 text-amber" />
            Download
          </Link>
        </div>
        <div className="mt-10 inline-flex items-center gap-2 font-mono text-[10.5px] text-faint">
          <Flame className="size-3.5 text-ember" />
          Error 404 · nothing to see here
        </div>
      </div>
    </section>
  )
}
