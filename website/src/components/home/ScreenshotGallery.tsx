import { ArrowUpRight, Check } from "lucide-react"
import { cn } from "../../lib/cn"
import { Link } from "../../lib/router"
import { Reveal } from "../Reveal"

const SHOTS = [
  {
    src: "/screenshots/cockpit.png",
    label: "New chat · workspace folder picker",
    caption:
      "Pick the project folder on the new-chat screen. The sidebar stays a calm task list with projects, status and age.",
    className: "lg:col-span-2",
  },
  {
    src: "/screenshots/providers.png",
    label: "Settings · Providers",
    caption: "Providers, default model, credentials and integrations from the local engine.",
    className: "lg:col-span-1",
  },
  {
    src: "/screenshots/about.png",
    label: "Settings · About",
    caption: "Version, privacy posture and credits in one honest place.",
    className: "lg:col-span-1",
  },
] as const

export function ScreenshotGallery() {
  return (
    <section className="relative border-t border-line py-24 sm:py-32">
      <div className="section-shell">
        <Reveal className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="kicker">Inside the build</div>
            <h2 className="display-title mt-4 text-[clamp(2.1rem,4.8vw,3.6rem)] text-cream">
              No renders.{" "}
              <span className="serif-accent gradient-text-ember">Real screenshots.</span>
            </h2>
          </div>
          <p className="max-w-sm text-[14.5px] leading-relaxed text-muted md:pb-1.5">
            Captured from the shipping Windows desktop build — the same sidebar, folder picker,
            settings pages and About screen you get after installing.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {SHOTS.map((shot, index) => (
            <Reveal key={shot.src} delay={index * 90} className={shot.className}>
              <figure className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-[#12100d] transition-all duration-500 hover:-translate-y-1 hover:border-ember/30 hover:shadow-[0_30px_70px_-40px_rgba(255,138,48,0.45)]">
                <div className="flex items-center gap-2 border-b border-line bg-white/[0.025] px-3 py-2">
                  <div className="flex gap-1.5">
                    <span className="traffic-dot" />
                    <span className="traffic-dot" />
                    <span className="traffic-dot" />
                  </div>
                  <span className="ml-2 truncate font-mono text-[10px] text-faint">
                    Vulcan 0.6.0 · Windows
                  </span>
                  <span className="ml-auto hidden items-center gap-1 font-mono text-[9.5px] text-faint sm:flex">
                    <span className="size-1.5 rounded-full bg-mint" />
                    live build
                  </span>
                </div>
                <div className="relative min-h-0 flex-1 overflow-hidden">
                  <img
                    src={shot.src}
                    alt={shot.label}
                    loading="lazy"
                    className={cn(
                      "w-full object-cover object-left-top transition-transform duration-700 ease-out group-hover:scale-[1.02]",
                      index === 0 ? "aspect-[1720/1010]" : "aspect-[16/10]",
                    )}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0a09]/55 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                  />
                </div>
                <figcaption className="border-t border-line px-4 py-3.5">
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ember">
                    <Check className="size-3" />
                    {shot.label}
                  </div>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{shot.caption}</p>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>

        <Reveal delay={120} className="mt-8 flex justify-center">
          <Link to="/docs#workspace" className="text-link">
            Explore every surface in the docs <ArrowUpRight className="size-3.5" />
          </Link>
        </Reveal>
      </div>
    </section>
  )
}
