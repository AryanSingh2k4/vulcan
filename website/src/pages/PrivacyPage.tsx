import { ArrowLeft, Lock, ShieldCheck } from "lucide-react"
import { Reveal } from "../components/Reveal"
import { Link } from "../lib/router"

export function PrivacyPage() {
  return (
    <div className="page-glow min-h-screen">
      <section className="section-shell pb-20 pt-[calc(var(--nav-h)+58px)]">
        <Link to="/" className="text-link">
          <ArrowLeft className="size-3.5" /> Back to home
        </Link>
        <div className="kicker mt-8">Privacy</div>
        <h1 className="display-title mt-4 max-w-3xl text-[clamp(2.4rem,5.4vw,4.2rem)] text-cream">
          Nothing to collect.{" "}
          <span className="serif-accent gradient-text-ember">Nothing to sell.</span>
        </h1>
        <p className="mt-5 max-w-2xl text-[15px] leading-[1.75] text-muted">
          Effective December 20, 2026. This page explains what this website and the Vulcan desktop
          app do with your data. The short version: the website is static and the app is
          local-first.
        </p>

        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          <Reveal>
            <article className="h-full rounded-2xl border border-line bg-white/[0.02] p-6 sm:p-7">
              <span className="grid size-10 place-items-center rounded-xl border border-line bg-white/[0.04] text-amber">
                <ShieldCheck className="size-4.5" />
              </span>
              <h2 className="mt-4 font-display text-[21px] font-semibold tracking-[-0.02em] text-cream">
                This website
              </h2>
              <ul className="mt-4 space-y-2.5 text-[14px] leading-relaxed text-muted">
                <li>• No analytics, no advertising pixels, no cookies, no fingerprinting.</li>
                <li>• No account system or newsletter form; nothing to submit.</li>
                <li>
                  • Hosted as a static build on Cloudflare Pages or Vercel. Those hosts may keep
                  standard request logs (IP address, user agent, timestamp) for security and
                  operations under their own policies.
                </li>
                <li>
                  • Download links point to GitHub Releases; GitHub&apos;s privacy policy applies
                  when you visit it.
                </li>
                <li>
                  • The interactive demo runs entirely in your browser. It sends no network
                  requests and stores no data.
                </li>
              </ul>
            </article>
          </Reveal>

          <Reveal delay={90}>
            <article className="h-full rounded-2xl border border-line bg-white/[0.02] p-6 sm:p-7">
              <span className="grid size-10 place-items-center rounded-xl border border-line bg-white/[0.04] text-blue">
                <Lock className="size-4.5" />
              </span>
              <h2 className="mt-4 font-display text-[21px] font-semibold tracking-[-0.02em] text-cream">
                The Vulcan app
              </h2>
              <ul className="mt-4 space-y-2.5 text-[14px] leading-relaxed text-muted">
                <li>
                  • Local-first: no accounts, no telemetry, no analytics, no crash-report uploads.
                </li>
                <li>
                  • Sessions, diffs, worktrees, credentials, secrets, permission rules and usage
                  stats are owned by the private local engine in{" "}
                  <code className="rounded border border-line bg-black/25 px-1.5 py-0.5 font-mono text-[12px] text-gold">
                    %APPDATA%\ai.vulcan.desktop
                  </code>
                  .
                </li>
                <li>
                  • Review comments, dismissed needs, theme and font size stay on this machine.
                </li>
                <li>
                  • Network requests are sent only to the model providers, integrations and web
                  tools you configure in the app.
                </li>
                <li>
                  • Environment secret values are write-only in the interface and are stored by
                  the local engine for tools and shell commands.
                </li>
              </ul>
            </article>
          </Reveal>
        </div>

        <Reveal delay={140}>
          <div className="mt-8 rounded-2xl border border-line bg-white/[0.02] p-6 text-[14px] leading-[1.75] text-muted">
            <h2 className="font-display text-[19px] font-semibold tracking-[-0.02em] text-cream">
              Third-party services you choose
            </h2>
            <p className="mt-2.5">
              When you connect a model provider, integration or web search provider, the data you
              send through that provider is governed by its own terms and privacy policy. Vulcan
              does not proxy or observe those requests through a Vulcan-operated server; the local
              engine talks to the provider directly from your machine.
            </p>
            <h2 className="mt-6 font-display text-[19px] font-semibold tracking-[-0.02em] text-cream">
              Removing your data
            </h2>
            <p className="mt-2.5">
              Uninstalling the app does not touch your project folders. To remove all local Vulcan
              state, delete <code className="rounded border border-line bg-black/25 px-1.5 py-0.5 font-mono text-[12px] text-gold">%APPDATA%\ai.vulcan.desktop</code>{" "}
              after closing the app. You can also export sessions as JSON from the task actions
              menu before removing anything.
            </p>
            <p className="mt-6 text-[12.5px] text-faint">
              Questions about this policy can be opened as an issue on the GitHub repository.
            </p>
          </div>
        </Reveal>
      </section>
    </div>
  )
}
