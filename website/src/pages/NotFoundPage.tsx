import { ArrowLeft, BookOpen, Download } from "lucide-react"
import { VulcanTile } from "../components/Logo"
import { Link } from "../lib/router"

export function NotFoundPage() {
  return (
    <section className="flex min-h-[80vh] items-center justify-center bg-paper px-5 pb-20 pt-[calc(72px+40px)]">
      <div className="mx-auto max-w-[560px] text-center">
        <VulcanTile className="size-14 rounded-[16px]" />
        <div className="mt-6 font-mono text-[12px] font-medium text-faint">404</div>
        <h1 className="mt-2 text-[clamp(2.2rem,5vw,3.4rem)] font-semibold leading-[1.04] tracking-[-0.05em] text-ink">
          This page went cold.
        </h1>
        <p className="mx-auto mt-3 max-w-[380px] text-[15px] leading-relaxed text-muted">
          The page you were looking for does not exist — or it moved. Pick a direction below.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link to="/" className="btn btn-dark">
            <ArrowLeft className="size-4" />
            Back to home
          </Link>
          <Link to="/docs" className="btn btn-light">
            <BookOpen className="size-4" />
            Read the docs
          </Link>
          <Link to="/download" className="btn btn-light">
            <Download className="size-4" />
            Download
          </Link>
        </div>
      </div>
    </section>
  )
}
