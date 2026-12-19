import { ArrowLeft, FileText } from "lucide-react"
import { Reveal } from "../components/Reveal"
import { SITE } from "../content/site"
import { Link } from "../lib/router"

const SECTIONS = [
  {
    title: "Using Vulcan",
    body: "Vulcan is a desktop client that runs an isolated local engine on your machine. You are responsible for the projects you open, the prompts you send, the providers you connect, and the commands or tools you approve. Review diffs and approve risky actions deliberately.",
  },
  {
    title: "No warranty",
    body: "Vulcan and this website are provided “as is” and “as available”, without warranties of any kind, express or implied. Model output can be wrong; always review code before committing or shipping it. Automated agents can make destructive edits or run commands if you grant full access.",
  },
  {
    title: "Builds and updates",
    body: "Windows installers are currently unsigned, which is why checksums are published and SmartScreen warnings may appear. Verify the checksum before running an installer. New releases may change features or defaults; check the changelog before upgrading.",
  },
  {
    title: "Third-party services",
    body: "Model providers, integrations, web search providers and the OpenCode base project are governed by their own licenses and terms. Vulcan does not control their availability, pricing or output, and is not responsible for their services.",
  },
  {
    title: "Open source and attribution",
    body: "The source is published on GitHub. Vulcan is built on the open-source OpenCode engine under its MIT license; see the About page and repository notice for credits. Vulcan is an independent project and is not affiliated with or endorsed by the OpenCode project.",
  },
  {
    title: "Limitation of liability",
    body: "To the maximum extent permitted by law, the project and its contributors are not liable for indirect, incidental, special or consequential damages, or for lost data, lost profits or business interruption arising from use of the app or website.",
  },
]

export function TermsPage() {
  return (
    <div className="page-glow min-h-screen">
      <section className="section-shell pb-20 pt-[calc(var(--nav-h)+58px)]">
        <Link to="/" className="text-link">
          <ArrowLeft className="size-3.5" /> Back to home
        </Link>
        <div className="kicker mt-8">Terms</div>
        <h1 className="display-title mt-4 max-w-3xl text-[clamp(2.4rem,5.4vw,4.2rem)] text-cream">
          Plain-language{" "}
          <span className="serif-accent gradient-text-ember">terms.</span>
        </h1>
        <p className="mt-5 max-w-2xl text-[15px] leading-[1.75] text-muted">
          Effective December 20, 2026. By downloading or using Vulcan you accept these terms. If
          you do not agree, do not use the app or this website.
        </p>

        <div className="mt-12 grid gap-4">
          {SECTIONS.map((section, index) => (
            <Reveal key={section.title} delay={index * 50}>
              <article className="rounded-2xl border border-line bg-white/[0.02] p-6 sm:p-7">
                <div className="flex items-start gap-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-white/[0.04] font-mono text-[11px] text-amber">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h2 className="flex items-center gap-2 font-display text-[19px] font-semibold tracking-[-0.02em] text-cream">
                      <FileText className="size-4 text-faint" />
                      {section.title}
                    </h2>
                    <p className="mt-2 text-[14px] leading-[1.75] text-muted">{section.body}</p>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-8">
          <p className="text-[12.5px] leading-relaxed text-faint">
            These terms may be updated as the project evolves; the effective date above will change
            when they do. For questions, open an issue on{" "}
            <a
              href={SITE.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber hover:text-gold"
            >
              GitHub
            </a>
            .
          </p>
        </Reveal>
      </section>
    </div>
  )
}
