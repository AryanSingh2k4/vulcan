import { Link } from "../lib/router"

export function PrivacyPage() {
  return (
    <div className="min-h-screen bg-paper pb-24 pt-[calc(72px+48px)]">
      <div className="site-container">
        <div className="mx-auto max-w-[760px]">
          <div className="text-[13px] font-semibold text-accent">Privacy</div>
          <h1 className="mt-3 text-[clamp(2.2rem,4.8vw,3.4rem)] font-semibold leading-[1.03] tracking-[-0.05em] text-ink">
            Nothing to collect. Nothing to sell.
          </h1>
          <p className="mt-4 max-w-[620px] text-[15px] leading-relaxed text-muted">
            Effective December 20, 2026. This page explains what this website and the Vulcan desktop
            app do with your data. The short version: the website is static and the app is
            local-first.
          </p>

          <div className="doc-prose mt-10 space-y-6">
            <section className="rounded-2xl border border-line bg-card p-6 shadow-soft sm:p-8">
              <h2 className="text-[22px]">This website</h2>
              <ul>
                <li>No analytics, no advertising pixels, no cookies, no fingerprinting.</li>
                <li>No account system or newsletter form; nothing to submit.</li>
                <li>
                  Hosted as a static build on Cloudflare Pages or Vercel. Those hosts may keep
                  standard request logs (IP address, user agent, timestamp) for security and
                  operations under their own policies.
                </li>
                <li>
                  Download links point to GitHub Releases; GitHub&apos;s privacy policy applies when
                  you visit it.
                </li>
                <li>
                  The interactive demo runs entirely in your browser. It sends no network requests
                  and stores no data.
                </li>
              </ul>
            </section>

            <section className="rounded-2xl border border-line bg-card p-6 shadow-soft sm:p-8">
              <h2 className="text-[22px]">The Vulcan app</h2>
              <ul>
                <li>Local-first: no accounts, no telemetry, no analytics, no crash-report uploads.</li>
                <li>
                  Sessions, diffs, worktrees, credentials, secrets, permission rules and usage stats
                  are owned by the private local engine in{" "}
                  <code>%APPDATA%\ai.vulcan.desktop</code>.
                </li>
                <li>Review comments, dismissed needs, theme and font size stay on this machine.</li>
                <li>
                  Network requests are sent only to the model providers, integrations and web tools
                  you configure in the app.
                </li>
                <li>
                  Environment secret values are write-only in the interface and are stored by the
                  local engine for tools and shell commands.
                </li>
              </ul>
            </section>

            <section className="rounded-2xl border border-line bg-card p-6 shadow-soft sm:p-8">
              <h2 className="text-[22px]">Third-party services you choose</h2>
              <p>
                When you connect a model provider, integration or web search provider, the data you
                send through that provider is governed by its own terms and privacy policy. Vulcan
                does not proxy or observe those requests through a Vulcan-operated server; the local
                engine talks to the provider directly from your machine.
              </p>
              <h2 className="mt-7 text-[22px]">Removing your data</h2>
              <p>
                Uninstalling the app does not touch your project folders. To remove all local Vulcan
                state, delete <code>%APPDATA%\ai.vulcan.desktop</code> after closing the app. You can
                also export sessions as JSON from the task actions menu before removing anything.
              </p>
              <p className="text-[13px] text-faint">
                Questions about this policy can be opened as an issue on the GitHub repository. See
                also <Link to="/terms">Terms</Link>.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
