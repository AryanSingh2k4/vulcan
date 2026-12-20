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
    <div className="min-h-screen bg-paper pb-24 pt-[calc(72px+48px)]">
      <div className="site-container">
        <div className="mx-auto max-w-[760px]">
          <div className="text-[13px] font-semibold text-accent">Terms</div>
          <h1 className="mt-3 text-[clamp(2.2rem,4.8vw,3.4rem)] font-semibold leading-[1.03] tracking-[-0.05em] text-ink">
            Plain-language terms.
          </h1>
          <p className="mt-4 max-w-[620px] text-[15px] leading-relaxed text-muted">
            Effective December 20, 2026. By downloading or using Vulcan you accept these terms. If you
            do not agree, do not use the app or this website.
          </p>

          <div className="doc-prose mt-10 space-y-4">
            {SECTIONS.map((section, index) => (
              <section key={section.title} className="rounded-2xl border border-line bg-card p-6 shadow-soft sm:p-7">
                <div className="flex gap-4">
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-paper text-[12px] font-semibold text-muted">
                    {index + 1}
                  </span>
                  <div>
                    <h2 className="text-[21px]">{section.title}</h2>
                    <p className="mt-2">{section.body}</p>
                  </div>
                </div>
              </section>
            ))}
            <p className="pt-2 text-[13px] text-faint">
              These terms may be updated as the project evolves; the effective date above will change
              when they do. For questions, open an issue on{" "}
              <a href={SITE.repoUrl} target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
              . See also <Link to="/privacy">Privacy</Link>.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
