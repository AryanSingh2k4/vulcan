import {
  ArrowUp,
  BookOpen,
  Check,
  ChevronRight,
  ExternalLink,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react"
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { CodeBlock } from "../components/CodeBlock"
import { Reveal } from "../components/Reveal"
import { SITE } from "../content/site"
import { cn } from "../lib/cn"
import { Link } from "../lib/router"

interface DocSection {
  id: string
  title: string
  kicker: string
  keywords: string
  content: ReactNode
}

const SETTINGS_TABLE: Array<[string, string]> = [
  ["General", "Terminal shell, data directory, engine server info, feature flags and migration status."],
  ["Appearance", "Vulcan Dark, Vulcan Light or System theme, plus interface font size (12–20px)."],
  ["Model settings", "Engine model catalog and the model new requests use in this workspace."],
  ["Providers", "Providers, default model, stored credentials and service integrations."],
  ["Browser Use", "One-click Playwright MCP setup so the agent can drive its own browser."],
  ["Keyboard Shortcuts", "Reference table of every shortcut wired into the app."],
  ["Subagents", "Agent definitions, expandable details, permission rulesets and per-agent model overrides."],
  ["Permissions", "Pending approval requests and saved permission rules you can edit or remove."],
  ["Plugins", "Installed engine plugins, update check and per-plugin update."],
  ["MCP Servers", "Add, connect, disconnect and remove local or remote Model Context Protocol servers."],
  ["Skills", "Reusable instructions reported by the engine with a content preview."],
  ["Commands", "Slash commands available from the composer."],
  ["Automations", "Scheduled prompts or shell commands on every, cron or at triggers."],
  ["Web search", "Search providers and a live query tester."],
  ["Secrets", "Write-only environment secrets in global or project scope."],
  ["Usage stats", "Sessions, tokens, cost, model breakdown, usage limits and budgets."],
  ["Project Management", "Registered projects; edit name, icon colour and start command."],
  ["Worktrees", "Managed git worktrees: create a worktree task, open tasks, remove non-main worktrees."],
  ["About", "Vulcan version, credits, privacy posture and the OpenCode base."],
]

const SHORTCUTS: Array<[string, string, string]> = [
  ["New task", "Ctrl + N", "Global"],
  ["Open Needs you", "Ctrl + Shift + N", "Global"],
  ["Command palette", "Ctrl + K", "Global"],
  ["Toggle sidebar", "Ctrl + B", "Global"],
  ["Toggle side pane", "Ctrl + Alt + B", "Global"],
  ["Toggle terminal", "Ctrl + J", "Global"],
  ["Open settings", "Ctrl + ,", "Global"],
  ["Cycle model", "Ctrl + M", "Global"],
  ["Show Plan / Changes / Terminal / Browser / Files", "Ctrl + 1 … 5", "Workbench"],
  ["Go back / forward", "Ctrl + [ / ]", "Global"],
  ["Send message", "Enter", "Composer"],
  ["Insert newline", "Shift + Enter", "Composer"],
]

const FAQS: Array<{ q: string; a: string }> = [
  {
    q: "Is Vulcan free?",
    a: "The app is an independent desktop client and the source lives on GitHub. Model usage is billed by whichever provider you connect; free catalog entries may be available depending on your provider.",
  },
  {
    q: "Does Vulcan need an API key?",
    a: "You need at least one provider available in the model catalog. Some catalogs include free entries; for paid providers add a credential in Settings → Providers or connect an integration.",
  },
  {
    q: "Will it touch my existing OpenCode installation?",
    a: "No. Vulcan spawns its own isolated engine process with private config, data, state, cache, database and password. Your existing installation, sessions and credentials are not shared or modified.",
  },
  {
    q: "Why does Windows show a SmartScreen warning?",
    a: "The installers are currently unsigned. Verify the SHA-256 checksum published on the download page before running the installer, then choose More info → Run anyway if you trust the build.",
  },
  {
    q: "Where is my data stored?",
    a: "Vulcan keeps app state under %APPDATA%\\ai.vulcan.desktop. The engine's private config, data, state, cache and database live in its engine subfolder, and local UI state such as review comments uses SQLite inside the app data directory.",
  },
  {
    q: "Can I move a session between folders or machines?",
    a: "Yes. Task actions can export a session to JSON, import a session JSON file and move a task to another workspace folder. Import validates the payload before asking the engine to restore it.",
  },
  {
    q: "Are there macOS or Linux builds?",
    a: "Windows x64 installers are the current release target. The codebase is Tauri 2 and React, but macOS and Linux packaging are not published yet.",
  },
  {
    q: "Is there telemetry?",
    a: "No. Vulcan has no analytics or telemetry, and this website is a static site with no tracking scripts or cookies.",
  },
]

const NAV_ICONS: Record<string, typeof BookOpen> = {
  start: Sparkles,
  workspace: BookOpen,
  review: Check,
  needs: ShieldCheck,
  parallel: ChevronRight,
  settings: BookOpen,
  engine: Sparkles,
  shortcuts: BookOpen,
  privacy: ShieldCheck,
  source: BookOpen,
  faq: BookOpen,
}

function Callout({
  children,
  tone = "warm",
}: {
  children: ReactNode
  tone?: "warm" | "blue"
}) {
  return <div className={cn("callout", tone === "blue" && "callout-blue")}>{children}</div>
}

function Kbd({ children }: { children: ReactNode }) {
  return <span className="kbd">{children}</span>
}

const SECTIONS: DocSection[] = [
  {
    id: "start",
    title: "Getting started",
    kicker: "01",
    keywords:
      "install requirements download first launch folder workspace provider model prompt windows webview2 git",
    content: (
      <>
        <p>
          Vulcan is a Windows desktop cockpit for a local coding agent. It runs an isolated engine
          on your machine, scopes it to one project folder, and keeps the plan, edits, diffs,
          approvals and jobs visible while the agent works.
        </p>
        <h3>Requirements</h3>
        <ul>
          <li>Windows 10 or 11 (x64) with Microsoft Edge WebView2.</li>
          <li>Git on your PATH for diffs, commits, branches and worktrees.</li>
          <li>A model provider or credential available in the engine catalog.</li>
        </ul>
        <h3>Install and launch</h3>
        <ul>
          <li>
            Download the Windows installer or MSI from the{" "}
            <Link to="/download">download page</Link>.
          </li>
          <li>
            On first launch, the new-chat screen asks you to choose a project folder. Vulcan starts
            its private engine in that folder and remembers it for next time.
          </li>
          <li>
            Open <strong>Settings → Providers</strong> to connect a provider credential or
            integration, then pick a model in the composer.
          </li>
          <li>
            Type a prompt (or choose a starter template) and press <Kbd>Enter</Kbd>. Slash commands
            open from <code>/</code>.
          </li>
        </ul>
        <Callout>
          <span>
            <strong>Folder selection lives on the new-chat screen.</strong> The sidebar footer only
            holds the settings menu and sidebar toggle — choose or change your project folder from
            a fresh chat.
          </span>
        </Callout>
        <h3>Your first useful run</h3>
        <p>
          Ask for something concrete: “Add request validation to the signup endpoint and a test for
          invalid emails.” Watch the todo plan appear above the composer and in the side pane. If
          the agent asks for approval, choose <strong>Allow once</strong>, <strong>Always allow</strong>{" "}
          or <strong>Deny</strong>. When it finishes, the Diff tab opens the working-tree changes so
          you can comment, revert, commit or accept the review.
        </p>
      </>
    ),
  },
  {
    id: "workspace",
    title: "Workspace tour",
    kicker: "02",
    keywords:
      "sidebar task list projects new chat header branch switcher task actions side pane tabs composer slash commands agent model attachments steer queue context meter inbox",
    content: (
      <>
        <p>
          The window is split into a sidebar, the conversation column, and an optional side pane.
          Every surface maps to real engine or file state.
        </p>
        <h3>Sidebar</h3>
        <ul>
          <li>
            <strong>New task</strong> (<Kbd>Ctrl</Kbd> <Kbd>N</Kbd>) opens a fresh conversation.
          </li>
          <li>
            <strong>Automations</strong>, <strong>Plugins</strong> and <strong>Needs you</strong>{" "}
            jump straight to those surfaces.
          </li>
          <li>
            <strong>Task list</strong> supports search, an attention filter, and a “New worktree”
            action. Tasks are grouped under their project folders; each row shows status and age,
            and a hover menu exposes rename, fork, archive, move, export, import and delete.
          </li>
          <li>
            The footer holds the Vulcan identity, a sidebar toggle and the settings gear. It never
            doubles as a folder picker.
          </li>
        </ul>
        <h3>Header</h3>
        <ul>
          <li>Task title, status dot and active agent sit on the left.</li>
          <li>
            The branch chip opens a real branch switcher: filter branches, see the current,
            default and base ref, switch branches, create a branch from any base, or initialize a
            git repository in a plain folder.
          </li>
          <li>Terminal, side pane and task actions live on the right.</li>
        </ul>
        <h3>Side pane tabs</h3>
        <table className="mini-table">
          <thead>
            <tr>
              <th>Tab</th>
              <th>What it does</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Plan / Tasks</td>
              <td>Todo steps extracted from the agent&apos;s plan tool calls, with progress.</td>
            </tr>
            <tr>
              <td>Diff</td>
              <td>Working-tree changes with inline review comments, revert, commit and history.</td>
            </tr>
            <tr>
              <td>Jobs</td>
              <td>Background shell, subagent and media jobs with cancel, live shell output and child-session open.</td>
            </tr>
            <tr>
              <td>Terminal</td>
              <td>Real PTY tabs backed by the engine, kept alive when the panel is closed.</td>
            </tr>
            <tr>
              <td>Browser</td>
              <td>Embedded browser preview with address bar, history and native webview when available.</td>
            </tr>
            <tr>
              <td>Files</td>
              <td>Workspace tree, search, changed-only filter and a text/image viewer with edit and save.</td>
            </tr>
          </tbody>
        </table>
        <h3>Composer</h3>
        <ul>
          <li>
            <strong>Slash commands</strong> come from the engine command list (for example{" "}
            <code>/review</code>, <code>/init</code>, <code>/goal</code>, <code>/automation</code>).
          </li>
          <li>
            <strong>Agent picker</strong> switches the primary agent; the model picker switches the
            session model from the engine catalog.
          </li>
          <li>
            <strong>Attachments</strong> use a real file picker and send local files to the engine
            as <code>file://</code> attachments. Chips can be removed before sending.
          </li>
          <li>
            <strong>Steer / Queue</strong> controls how a follow-up is delivered while a run is
            active. Pending prompts appear in the inbox strip above the composer, where you can
            switch delivery or cancel them.
          </li>
          <li>
            <strong>Context meter</strong> shows estimated context against the model window, opens
            a bucket breakdown, and offers a Compact context action.
          </li>
          <li>
            <strong>Ask before changes / Full access</strong> sets the local approval posture for
            permission requests.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "review",
    title: "The review loop",
    kicker: "03",
    keywords:
      "diff changes panel inline comments review feedback revert commit history working tree git accept review",
    content: (
      <>
        <p>
          The Diff tab is a real review surface over the git working tree, including untracked
          files. Sessions outside a git repository fall back to the engine session diff.
        </p>
        <ul>
          <li>
            <strong>Inline comments:</strong> click a diff line to attach a comment, or leave a
            file-level comment. Comments persist locally and can be deleted.
          </li>
          <li>
            <strong>Send feedback:</strong> comments plus an optional summary are composed into a
            prompt and sent back to the agent.
          </li>
          <li>
            <strong>Revert a file:</strong> restores a tracked file to HEAD or removes a new
            untracked file, with confirmation.
          </li>
          <li>
            <strong>File-selective commit:</strong> choose which files to include, write a commit
            message, and commit through git. Recent commits are listed in the panel.
          </li>
          <li>
            <strong>Accept review:</strong> marks the task done and clears the review item from
            Needs you.
          </li>
        </ul>
        <CodeBlock
          label="git flow"
          code={`# what the review surface shows and acts on
git status --porcelain
git diff -- <file>           # displayed in the Diff tab
git add -- <selected files>  # file-selective commit
git commit -m "<message>"
git restore --source=HEAD --staged --worktree -- <file>  # revert`}
        />
      </>
    ),
  },
  {
    id: "needs",
    title: "Needs you",
    kicker: "04",
    keywords:
      "approval permission allow once always deny failed retry question form notifications needs you queue",
    content: (
      <>
        <p>
          Needs you is the attention queue fed by live engine events. When a task is in the
          background, Vulcan can also send a desktop notification.
        </p>
        <ul>
          <li>
            <strong>Approvals:</strong> every permission request shows the action and resource.
            Approve once, allow for the session / always, or deny. Full access answers requests
            automatically while still recording the card.
          </li>
          <li>
            <strong>Review:</strong> a completed run with changed files adds a review item with
            the file list. Open the diff or accept the review.
          </li>
          <li>
            <strong>Failed runs:</strong> show the engine error with retry and open actions.
          </li>
          <li>
            <strong>Questions:</strong> engine forms render typed fields — text, select, number,
            integer, boolean, multiselect and external links — with validation, submit and cancel.
          </li>
        </ul>
        <Callout tone="blue">
          <span>
            Saved permission rules live in <strong>Settings → Permissions</strong>, together with
            pending requests across tasks. Rules can be filtered, edited or removed.
          </span>
        </Callout>
      </>
    ),
  },
  {
    id: "parallel",
    title: "Worktrees, branches & transfer",
    kicker: "05",
    keywords:
      "worktree git branch switch create init repository export import session json move folder fork archive rename",
    content: (
      <>
        <h3>Worktrees</h3>
        <p>
          Create a managed git worktree task from the task-list filter menu or from Settings →
          Worktrees. Give it a name, an optional base ref and a task title. The engine creates the
          worktree and Vulcan opens a session inside it. Worktree tasks are badged in the sidebar
          and header; non-main worktrees can be removed from Settings → Worktrees.
        </p>
        <h3>Branch switcher</h3>
        <p>
          Click the branch chip in the header to filter branches, inspect current/default/base
          refs, switch to another branch, create a new branch from the current HEAD or an existing
          base, or initialize a repository in a folder that is not a git repo yet. Git actions run
          through the local git CLI; branch list and base metadata come from the engine.
        </p>
        <h3>Session transfer</h3>
        <ul>
          <li>
            <strong>Export session:</strong> writes the engine transfer payload as pretty JSON
            through a native save dialog (or a browser download in preview mode).
          </li>
          <li>
            <strong>Import session:</strong> validates the JSON, previews title, id, message count
            and destination, then asks the engine to import it and syncs the new task into the
            sidebar.
          </li>
          <li>
            <strong>Move to folder:</strong> asks the engine to move a session to another
            workspace folder; the task updates when the engine reports the move.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "settings",
    title: "Settings reference",
    kicker: "06",
    keywords:
      "settings general appearance providers permissions secrets web search mcp skills commands automations plugins usage projects worktrees about",
    content: (
      <>
        <p>
          Every settings page maps to a real engine API or local preference. Sections without an
          engine endpoint were removed rather than left as placeholders.
        </p>
        <table className="mini-table">
          <thead>
            <tr>
              <th>Section</th>
              <th>What you can do</th>
            </tr>
          </thead>
          <tbody>
            {SETTINGS_TABLE.map(([name, description]) => (
              <tr key={name}>
                <td>{name}</td>
                <td>{description}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h3>Search and deep links</h3>
        <p>
          Settings search filters sections by title and keywords. The launcher, sidebar and command
          palette deep-link to specific sections.
        </p>
      </>
    ),
  },
  {
    id: "engine",
    title: "Engine & OpenCode base",
    kicker: "07",
    keywords:
      "opencode base engine architecture isolated port 4319 private config data state cache database password process license mit",
    content: (
      <>
        <Callout>
          <span>
            <strong>Vulcan is built on OpenCode.</strong> OpenCode is an open-source coding agent
            (MIT license) and serves as the local engine underneath Vulcan. Vulcan adds the
            desktop cockpit, workspace shell, review loop, settings surfaces and native Windows
            integration on top of it.
          </span>
        </Callout>
        <p>
          OpenCode runs as a private child process started by Vulcan on{" "}
          <code>127.0.0.1:4319</code> with a per-launch password. It is deliberately not OpenCode&apos;s
          default port, and Vulcan keeps its own isolated directories:
        </p>
        <CodeBlock
          label="%APPDATA%\\ai.vulcan.desktop\\engine"
          code={`config/      # private engine configuration
data/        # sessions, database, snapshots
state/       # runtime state
cache/       # caches
workspace/   # private scratch workspace
logs/        # engine logs
workspace.json  # last chosen project folder`}
        />
        <ul>
          <li>
            <strong>Untouched installs:</strong> Vulcan never connects to or modifies another
            OpenCode installation, config, sessions or database on your machine.
          </li>
          <li>
            <strong>Lifecycle:</strong> the engine is tied to the app process through a Windows job
            object, so closing or force-quitting Vulcan reaps it and frees the port.
          </li>
          <li>
            <strong>What the engine owns:</strong> sessions, messages, streaming events, tool
            calls, permissions, forms, diffs, worktrees, providers, credentials, secrets, MCP
            servers, skills, commands, plugins, automations, web search, jobs, PTY terminals and
            usage statistics.
          </li>
          <li>
            <strong>What Vulcan keeps locally:</strong> theme, UI font size, approval posture,
            review comments, dismissed needs and the chosen workspace folder.
          </li>
        </ul>
        <p>
          Learn more about the base project at{" "}
          <a href="https://opencode.ai" target="_blank" rel="noopener noreferrer">
            opencode.ai <ExternalLink className="inline size-3" />
          </a>{" "}
          or its source at{" "}
          <a
            href="https://github.com/sst/opencode"
            target="_blank"
            rel="noopener noreferrer"
          >
            github.com/sst/opencode <ExternalLink className="inline size-3" />
          </a>
          . Vulcan is an independent project and is not affiliated with the OpenCode project.
        </p>
      </>
    ),
  },
  {
    id: "shortcuts",
    title: "Keyboard shortcuts",
    kicker: "08",
    keywords: "keyboard hotkey shortcuts keys ctrl command palette sidebar terminal settings",
    content: (
      <>
        <p>
          These bindings are wired into the app shell and composer. The same table is available in
          Settings → Keyboard Shortcuts.
        </p>
        <table className="mini-table">
          <thead>
            <tr>
              <th>Action</th>
              <th>Binding</th>
              <th>Scope</th>
            </tr>
          </thead>
          <tbody>
            {SHORTCUTS.map(([action, binding, scope]) => (
              <tr key={action}>
                <td>{action}</td>
                <td className="font-mono text-[12px]">{binding}</td>
                <td>{scope}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 text-[13px]">
          Folder selection is intentionally not bound to a global shortcut — open a fresh chat to
          choose a workspace folder.
        </p>
      </>
    ),
  },
  {
    id: "privacy",
    title: "Data & privacy",
    kicker: "09",
    keywords: "data privacy storage sqlite appdata local telemetry cookies secrets database uninstall",
    content: (
      <>
        <p>
          Vulcan is local-first. It has no accounts and no telemetry, and this website is a static
          site with no analytics or cookies.
        </p>
        <ul>
          <li>
            <strong>App data:</strong> <code>%APPDATA%\ai.vulcan.desktop</code> holds local SQLite
            state (review comments, dismissed needs), settings and the engine folder.
          </li>
          <li>
            <strong>Project files:</strong> the engine reads and edits files only inside the
            workspace folder you chose, and local git commands run with that folder as their root.
          </li>
          <li>
            <strong>Secrets:</strong> stored by the engine for tools and shell commands. The UI
            only shows secret names, scope and timestamps — never values after they are written.
          </li>
          <li>
            <strong>Network:</strong> requests go to the model providers, integrations and web
            tools you configure. The desktop UI talks to the engine on <code>127.0.0.1</code>.
          </li>
          <li>
            <strong>Uninstall:</strong> removing the app leaves your projects untouched. Delete{" "}
            <code>%APPDATA%\ai.vulcan.desktop</code> to remove local app and engine data.
          </li>
        </ul>
        <Callout tone="blue">
          <span>
            See the <Link to="/privacy">privacy page</Link> for the website and app summary.
          </span>
        </Callout>
      </>
    ),
  },
  {
    id: "source",
    title: "Build from source",
    kicker: "10",
    keywords: "source build npm cargo tauri development tests vite react typescript rust node",
    content: (
      <>
        <p>
          Vulcan is a Tauri 2 desktop app with a React 19 + TypeScript + Vite frontend. The
          repository also contains this website under <code>website/</code>.
        </p>
        <CodeBlock
          label="desktop app"
          code={`npm install
npm run typecheck
npm test
npm run desktop          # launch the Tauri window + private engine
npm run desktop:build    # produce MSI and NSIS installers`}
        />
        <CodeBlock
          label="website"
          code={`cd website
npm install
npm run dev              # http://localhost:5180
npm run build            # static output in website/dist`}
        />
        <h3>Project layout</h3>
        <ul>
          <li>
            <code>src/features</code> — layout, chat, workbench, needs-you, settings, command palette.
          </li>
          <li>
            <code>src/lib</code> — engine adapter, store, terminal transport, local SQLite helpers.
          </li>
          <li>
            <code>src-tauri</code> — private engine supervisor, git commands, native browser,
            text-file dialogs.
          </li>
          <li>
            <code>docs/</code> — build, release, engine feature and design notes.
          </li>
          <li>
            <code>website/</code> — this multi-page site.
          </li>
        </ul>
        <p>
          Source, releases and issues are on{" "}
          <a href={SITE.repoUrl} target="_blank" rel="noopener noreferrer">
            GitHub <ExternalLink className="inline size-3" />
          </a>
          .
        </p>
      </>
    ),
  },
  {
    id: "faq",
    title: "FAQ",
    kicker: "11",
    keywords: "faq free api key smart screen data macos linux telemetry export import",
    content: (
      <>
        <div className="space-y-3">
          {FAQS.map((item) => (
            <details
              key={item.q}
              className="group rounded-xl border border-line bg-white/[0.02] px-4 py-3 transition-colors open:border-ember/25"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-medium text-cream [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronRight className="size-4 shrink-0 text-faint transition-transform group-open:rotate-90" />
              </summary>
              <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </>
    ),
  },
]

export function DocsPage() {
  const [query, setQuery] = useState("")
  const [activeId, setActiveId] = useState("start")
  const contentRef = useRef<HTMLDivElement | null>(null)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return SECTIONS
    return SECTIONS.filter((section) =>
      `${section.title} ${section.keywords}`.toLowerCase().includes(needle),
    )
  }, [query])

  useEffect(() => {
    const nodes = Array.from(
      contentRef.current?.querySelectorAll<HTMLElement>("[data-doc-section]") ?? [],
    )
    if (nodes.length === 0) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId((entry.target as HTMLElement).dataset.docSection ?? "start")
          }
        }
      },
      { rootMargin: "-22% 0px -68% 0px", threshold: 0 },
    )
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [filtered])

  function jumpTo(id: string) {
    const target = document.getElementById(id)
    if (!target) return
    setActiveId(id)
    target.scrollIntoView({ behavior: "smooth", block: "start" })
    window.history.replaceState(null, "", `/docs#${id}`)
  }

  return (
    <div className="page-glow min-h-screen">
      <section className="relative overflow-hidden border-b border-line pb-12 pt-[calc(var(--nav-h)+58px)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,238,220,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,238,220,0.035)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_70%_80%_at_40%_0%,#000,transparent)]"
        />
        <div className="section-shell relative">
          <div className="kicker">Documentation</div>
          <div className="mt-4 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h1 className="display-title text-[clamp(2.3rem,5.4vw,4.2rem)] text-cream">
                Everything in the cockpit,{" "}
                <span className="serif-accent gradient-text-ember">documented.</span>
              </h1>
              <p className="mt-4 max-w-xl text-[15px] leading-[1.75] text-muted">
                Install Vulcan, learn the workspace, run the review loop and understand the
                isolated engine underneath. Built on OpenCode — see{" "}
                <button
                  type="button"
                  onClick={() => jumpTo("engine")}
                  className="text-amber underline decoration-amber/30 underline-offset-4 transition-colors hover:text-gold"
                >
                  Engine &amp; OpenCode base
                </button>
                .
              </p>
            </div>
            <div className="w-full max-w-sm">
              <label
                htmlFor="docs-search"
                className="mb-2 block font-mono text-[10px] uppercase tracking-[0.16em] text-faint"
              >
                Filter this page
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
                <input
                  id="docs-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search: worktrees, secrets, shortcuts…"
                  className="h-11 w-full rounded-xl border border-line bg-white/[0.035] pl-10 pr-10 text-[13.5px] text-cream outline-none transition-colors placeholder:text-faint focus:border-ember/40"
                />
                {query ? (
                  <button
                    type="button"
                    aria-label="Clear docs search"
                    onClick={() => setQuery("")}
                    className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-faint hover:bg-white/5 hover:text-cream"
                  >
                    <X className="size-3.5" />
                  </button>
                ) : null}
              </div>
              <p className="mt-2 text-[11px] text-faint">
                {filtered.length} of {SECTIONS.length} sections
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="section-shell py-12 sm:py-16">
        <div className="docs-shell">
          <aside className="docs-toc" aria-label="On this page">
            <div className="mb-2 hidden font-mono text-[10px] uppercase tracking-[0.16em] text-faint lg:block">
              On this page
            </div>
            <nav className="flex flex-col gap-0.5">
              {filtered.map((section) => {
                const Icon = NAV_ICONS[section.id] ?? BookOpen
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => jumpTo(section.id)}
                    className={cn("toc-link text-left", activeId === section.id && "is-active")}
                  >
                    <Icon className="size-3.5 shrink-0 opacity-70" />
                    <span className="font-mono text-[10px] opacity-50">{section.kicker}</span>
                    <span className="min-w-0 truncate">{section.title}</span>
                  </button>
                )
              })}
            </nav>
            <div className="mt-6 hidden rounded-xl border border-line bg-white/[0.02] p-3.5 lg:block">
              <p className="text-[12px] leading-relaxed text-muted">
                Running an older build? Check the{" "}
                <Link to="/changelog" className="text-amber hover:text-gold">
                  changelog
                </Link>{" "}
                or grab the latest from{" "}
                <Link to="/download" className="text-amber hover:text-gold">
                  downloads
                </Link>
                .
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="mt-4 hidden items-center gap-1.5 px-2.5 text-[11px] text-faint transition-colors hover:text-cream lg:inline-flex"
            >
              <ArrowUp className="size-3" /> Back to top
            </button>
          </aside>

          <main ref={contentRef} className="min-w-0">
            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-line bg-white/[0.02] px-6 py-16 text-center">
                <Search className="mx-auto size-6 text-faint" />
                <h2 className="mt-4 font-display text-[20px] font-semibold text-cream">
                  No sections match “{query.trim()}”
                </h2>
                <p className="mx-auto mt-2 max-w-sm text-[13.5px] text-muted">
                  Try a broader term like “worktree”, “secrets”, “review” or “shortcuts”.
                </p>
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="btn btn-soft mt-5"
                >
                  Clear filter
                </button>
              </div>
            ) : (
              filtered.map((section) => (
                <Reveal key={section.id}>
                  <section
                    id={section.id}
                    data-doc-section={section.id}
                    className="doc-section doc-prose"
                  >
                    <div className="mb-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-ember">
                      <span>{section.kicker}</span>
                      <span className="h-px w-8 bg-ember/40" />
                    </div>
                    <h2 className="display-title text-[clamp(1.7rem,3.2vw,2.4rem)] text-cream">
                      {section.title}
                    </h2>
                    <div className="mt-4">{section.content}</div>
                  </section>
                </Reveal>
              ))
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
