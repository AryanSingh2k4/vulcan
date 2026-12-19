import { ArrowUpRight, MousePointerClick, Play } from "lucide-react"
import { DemoStudio } from "../components/demo/DemoStudio"
import { DownloadBand } from "../components/home/DownloadBand"
import { FeatureBento } from "../components/home/FeatureBento"
import { Hero } from "../components/home/Hero"
import { LocalSection } from "../components/home/LocalSection"
import { ScreenshotGallery } from "../components/home/ScreenshotGallery"
import { Ticker } from "../components/home/Ticker"
import { Workflow } from "../components/home/Workflow"
import { Reveal } from "../components/Reveal"
import { Link } from "../lib/router"

function DemoSection() {
  return (
    <section id="demo" className="relative scroll-mt-24 border-t border-line py-24 sm:py-32">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-16 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(255,138,48,0.12),transparent_65%)] blur-3xl"
      />
      <div className="section-shell relative">
        <Reveal className="mx-auto max-w-2xl text-center">
          <div className="kicker justify-center">Interactive preview</div>
          <h2 className="display-title mt-4 text-[clamp(2.1rem,4.8vw,3.6rem)] text-cream">
            Drive the cockpit.{" "}
            <span className="serif-accent gradient-text-ember">No API key needed.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-[15px] leading-[1.75] text-muted">
            A scripted walkthrough of the real interface: watch the plan move, answer the
            approval, stream the test job and review the diff. Everything runs locally in your
            browser — no network calls, no model keys.
          </p>
        </Reveal>

        <Reveal delay={120} className="mt-12">
          <DemoStudio />
        </Reveal>

        <Reveal delay={160} className="mx-auto mt-8 flex max-w-3xl flex-wrap items-center justify-center gap-x-6 gap-y-3 text-[12px] text-faint">
          <span className="inline-flex items-center gap-1.5">
            <MousePointerClick className="size-3.5 text-ember" />
            Click <span className="text-muted">Allow once</span> or <span className="text-muted">Deny</span> at the approval card
          </span>
          <span className="hidden h-3 w-px bg-line-strong sm:block" />
          <span className="inline-flex items-center gap-1.5">
            <Play className="size-3.5 text-ember" />
            Switch tabs in the side pane: Plan, Diff, Jobs, Terminal
          </span>
          <span className="hidden h-3 w-px bg-line-strong sm:block" />
          <Link to="/docs" className="text-link !text-[12px]">
            Read how it works in the docs <ArrowUpRight className="size-3.5" />
          </Link>
        </Reveal>
      </div>
    </section>
  )
}

export function HomePage() {
  return (
    <>
      <Hero />
      <Ticker />
      <FeatureBento />
      <ScreenshotGallery />
      <DemoSection />
      <Workflow />
      <LocalSection />
      <DownloadBand />
    </>
  )
}
