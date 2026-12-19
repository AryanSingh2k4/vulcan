import { Check, GitCompareArrows, FolderOpen, Sparkles } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { cn } from "../../lib/cn"
import { Reveal } from "../Reveal"

const STEPS = [
  {
    number: "01",
    title: "Point Vulcan at a folder",
    copy: "Choose your project on the new-chat screen. Vulcan starts its isolated local engine in that directory and remembers the workspace — no global setup, no config scavenger hunt.",
    icon: FolderOpen,
    chips: ["Private port 4319", "Own config & data", "Remembers workspace"],
  },
  {
    number: "02",
    title: "Watch it plan, edit and prove",
    copy: "Send a prompt with slash commands, agents, models and attachments. Tool calls, a live todo plan, background jobs and the working-tree diff update while the agent works.",
    icon: Sparkles,
    chips: ["Steer or queue follow-ups", "Context meter", "Live job output"],
  },
  {
    number: "03",
    title: "Review, steer and ship",
    copy: "Approve or deny risky tools, answer typed questions, comment on any diff line, revert a file, commit only what you choose, or send the review straight back to the agent.",
    icon: GitCompareArrows,
    chips: ["Inline review comments", "File-selective commits", "Branch switcher"],
  },
]

export function Workflow() {
  const [active, setActive] = useState(0)
  const refs = useRef<Array<HTMLDivElement | null>>([])

  useEffect(() => {
    const nodes = refs.current.filter(Boolean) as HTMLDivElement[]
    if (nodes.length === 0) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const index = Number((entry.target as HTMLElement).dataset.step ?? 0)
            setActive(index)
          }
        }
      },
      { rootMargin: "-38% 0px -42% 0px", threshold: 0 },
    )
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [])

  return (
    <section className="relative border-t border-line py-24 sm:py-32">
      <div className="section-shell">
        <div className="grid gap-14 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-20">
          <div className="lg:sticky lg:top-[calc(var(--nav-h)+40px)] lg:self-start">
            <div className="kicker">The rhythm</div>
            <h2 className="display-title mt-4 text-[clamp(2.1rem,4.8vw,3.6rem)] text-cream">
              Three moves.{" "}
              <span className="serif-accent gradient-text-ember">Zero mystery.</span>
            </h2>
            <p className="mt-5 max-w-md text-[15px] leading-[1.75] text-muted">
              Vulcan is built around the moments where an agent usually goes quiet. Instead, each
              step leaves something you can inspect, steer, or undo.
            </p>

            <div className="mt-9 flex items-center gap-2">
              {STEPS.map((step, index) => (
                <div
                  key={step.number}
                  className={cn(
                    "h-1 flex-1 overflow-hidden rounded-full bg-white/[0.07]",
                    index <= active && "bg-gradient-to-r from-amber to-ember",
                  )}
                />
              ))}
            </div>
            <div className="mt-3 font-mono text-[11px] uppercase tracking-[0.16em] text-faint">
              Step {STEPS[active]?.number} / 03
            </div>

            <div className="mt-10 hidden items-center gap-2 rounded-2xl border border-line bg-white/[0.025] p-4 lg:flex">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-ember/10 text-ember">
                <Check className="size-4" />
              </span>
              <p className="text-[12.5px] leading-relaxed text-muted">
                Every control in the cockpit maps to a real engine action or local file — no
                placeholder screens, no fake buttons.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-5">
            {STEPS.map((step, index) => {
              const Icon = step.icon
              return (
                <div
                  key={step.number}
                  data-step={index}
                  ref={(node) => {
                    refs.current[index] = node
                  }}
                >
                  <Reveal delay={index * 60}>
                    <article className={cn("step-card", active === index && "is-active")}>
                      <div className="flex items-start gap-4">
                        <div className="flex flex-col items-center gap-3">
                          <span className="step-number">{step.number}</span>
                          <span
                            className={cn(
                              "grid size-10 place-items-center rounded-xl border transition-colors",
                              active === index
                                ? "border-ember/30 bg-ember/10 text-ember"
                                : "border-line bg-white/[0.03] text-muted",
                            )}
                          >
                            <Icon className="size-4.5" />
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-display text-[22px] font-semibold tracking-[-0.03em] text-cream">
                            {step.title}
                          </h3>
                          <p className="mt-2.5 text-[14px] leading-[1.75] text-muted">{step.copy}</p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            {step.chips.map((chip) => (
                              <span
                                key={chip}
                                className="rounded-full border border-line bg-white/[0.03] px-2.5 py-1 font-mono text-[10px] text-muted"
                              >
                                {chip}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </article>
                  </Reveal>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
