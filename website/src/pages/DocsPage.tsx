import { ArrowUp, Search, X } from "lucide-react"
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { CodeBlock } from "../components/CodeBlock"
import { SITE } from "../content/site"
import { cn } from "../lib/cn"
import { Link } from "../lib/router"

interface DocSection {
  id: string
  title: string
  group: string
  keywords: string
  content: ReactNode
}

function Callout({ children, tone = "warm" }: { children: ReactNode; tone?: "warm" | "blue" }) {
  return (
    <div
      className={cn(
        "mt-5 rounded-xl border p-4 text-[14px] leading-[1.7] text-ink/80",
        tone === "blue"
          ? "border-blue/20 bg-blue-soft/60"
          : "border-accent/20 bg-accent-soft/60",
      )}
    >
      {children}
    </div>
  )
}

function Kbd({ children }: { children: ReactNode }) {
  return <span className="kbd">{children}</span>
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
  ["Plan / Changes / Terminal / Browser / Files", "Ctrl + 1 … 5", "Workbench"],
  ["Go back / forward", "Ctrl + [ / ]", "Global"],
  ["Send message", "Enter", "Composer"],
  ["Insert newline", "Shift + Enter", "Composer"],
]

const FAQS: Array<{ q: string; a: string }> = [
  {
    q: "Is Vulcan free?",
    a: "Vulcan is an independent desktop client with its source on GitHub. Model usage is billed by whichever provider you connect; free catalog entries may be available depending on your provider.",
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

const SECTIONS: DocSection[] = [
  {
    id: "overview",
    title: "Overview",
    group: "Get started",
    keywords:
      "install requirements download first launch folder workspace provider model prompt windows webview2 git opencode",
    content: (
      <>
        <p>
          Vulcan is a Windows desktop cockpit for a local coding agent. It runs an isolated engine
          on your machine, scopes it to one project folder, and keeps the plan, edits, diffs,
          approvals and jobs visible while the agent works.
        </p>
        <p>
          <strong>Built on OpenCode.</strong> OpenCode is the open-source coding agent underneath
          Vulcan. Vulcan adds the desktop cockpit, workspace shell, review loop and settings on top
          of it — see the <a href="#engine">Engine &amp; OpenCode base</a> section for how the
          isolation works.
        </p>
        <h3>Requirements</h3>
        <ul>
          <li>Windows 10 or 11 (x64) with Microsoft Edge WebView2.</li>
          <li>Git on your PATH for diffs, commits, branches and worktrees.</li>
          <li>A model provider or credential available in the engine catalog.</li>
        </ul>
        <h3>Install and launch</h3>
        <ol>
          <li>
            Download the Windows installer or MSI from the <Link to="/download">download page</Link>.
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
        </ol>
        <Callout>
          <span>
            <strong>Folder selection lives on the new-chat screen.</strong> The sidebar footer only
            holds the settings menu and sidebar toggle — choose or change your project folder from a
            fresh chat.
          </span>
        </Callout>
      </>
    ),
  },
  {
    id: "workspace",
    title: "Workspace tour",
    group: "Get started",
    keywords:
      "sidebar task list projects new chat header branch switcher task actions side pane tabs jobs terminal browser files",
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
            <strong>Task list</strong> supports search and an attention filter. The filter menu also
            holds “New worktree”. Tasks are grouped under their project folders; each row shows
            status and age, and a hover menu exposes rename, fork, archive, move, export, import and
            delete.
          </li>
          <li>
            The footer holds the Vulcan identity, a sidebar hide button and the settings gear. It
            never doubles as a folder picker.
          </li>
        </ul>
        <h3>Header</h3>
        <ul>
          <li>Task title, status dot and active agent sit on the left.</li>
          <li>
            The branch chip opens a real branch switcher: filter branches, see current, default and
            base refs, switch branches, create a branch from any base, or initialize a git repository
            in a plain folder.
          </li>
          <li>Terminal, side pane and task actions live on the right.</li>
        </ul>
        <h3>Side pane tabs</h3>
        <table>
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
      </>
    ),
  },
  {
    id: "composer",
    title: "Composer & sessions",
    group: "Get started",
    keywords:
      "composer slash commands agent picker model attachments steer queue context meter inbox compact",
    content: (
      <>
        <h3>Slash commands and agent picker</h3>
        <p>
          Slash commands come from the engine command list (for example <code>/review</code>,{" "}
          <code>/init</code>, <code>/goal</code>, <code>/automation</code>). Type <code>/</code> to
          open the menu. The agent picker switches the primary agent; the model picker switches the
          session model from the engine catalog.
        </p>
        <h3>Attachments</h3>
        <p>
          The paperclip uses a real file picker and sends local files to the engine as{" "}
          <code>file://</code> attachments. Chips can be removed before sending, and sent messages
          keep their attachment names.
        </p>
        <h3>Steer, queue and the inbox</h3>
        <p>
          While a run is active, the delivery control switches between <strong>Steer</strong> (redirect
          the current run) and <strong>Queue</strong> (wait for the current run to finish). Pending
          prompts appear in the inbox strip above the composer, where you can switch delivery or
          cancel them.
        </p>
        <h3>Context meter</h3>
        <p>
          The context meter above the composer shows the engine&apos;s context estimate against the
          model window. Click it for the bucket breakdown, compaction count and a{" "}
          <strong>Compact context</strong> action.
        </p>
        <h3>Permissions chip</h3>
        <p>
          <strong>Ask before changes</strong> surfaces every engine permission request.{" "}
          <strong>Full access</strong> answers requests automatically while still recording the
          approval card. The choice persists locally.
        </p>
      </>
    ),
  },
  {
    id: "review",
    title: "Review loop",
    group: "Daily use",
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
          code={`git status --porcelain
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
    group: "Daily use",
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
    group: "Daily use",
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
    group: "Daily use",
    keywords:
      "settings general appearance providers permissions secrets web search mcp skills commands automations plugins usage projects worktrees about",
    content: (
      <>
        <p>
          Every settings page maps to a real engine API or local preference. Sections without an
          engine endpoint were removed rather than left as placeholders.
        </p>
        <table>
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
    group: "Platform",
    keywords:
      "opencode base engine architecture isolated port 4319 private config data state cache database password process license mit",
    content: (
      <>
        <Callout>
          <span>
            <strong>Vulcan is built on OpenCode.</strong> OpenCode is an open-source coding agent
            (MIT license) and serves as the local engine underneath Vulcan. Vulcan adds the desktop
            cockpit, workspace shell, review loop, settings surfaces and native Windows integration
            on top of it.
          </span>
        </Callout>
        <p>
          OpenCode runs as a private child process started by Vulcan on{" "}
          <code>127.0.0.1:4319</code> with a per-launch password. It is deliberately not
          OpenCode&apos;s default port, and Vulcan keeps its own isolated directories:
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
            <strong>What the engine owns:</strong> sessions, messages, streaming events, tool calls,
            permissions, forms, diffs, worktrees, providers, credentials, secrets, MCP servers,
            skills, commands, plugins, automations, web search, jobs, PTY terminals and usage
            statistics.
          </li>
          <li>
            <strong>What Vulcan keeps locally:</strong> theme, UI font size, approval posture,
            review comments, dismissed needs and the chosen workspace folder.
          </li>
        </ul>
        <p>
          Learn more about the base project at{" "}
          <a href="https://opencode.ai" target="_blank" rel="noopener noreferrer">
            opencode.ai
          </a>{" "}
          or its source at{" "}
          <a href="https://github.com/sst/opencode" target="_blank" rel="noopener noreferrer">
            github.com/sst/opencode
          </a>
          . Vulcan is an independent project and is not affiliated with or endorsed by the OpenCode
          project.
        </p>
      </>
    ),
  },
  {
    id: "shortcuts",
    title: "Keyboard shortcuts",
    group: "Platform",
    keywords: "keyboard hotkey shortcuts keys ctrl command palette sidebar terminal settings",
    content: (
      <>
        <p>
          These bindings are wired into the app shell and composer. The same table is available in
          Settings → Keyboard Shortcuts.
        </p>
        <table>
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
                <td>
                  <code>{binding}</code>
                </td>
                <td>{scope}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Folder selection is intentionally not bound to a global shortcut — open a fresh chat to
          choose a workspace folder.
        </p>
      </>
    ),
  },
  {
    id: "privacy",
    title: "Data & privacy",
    group: "Platform",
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
            <strong>Secrets:</strong> stored by the engine for tools and shell commands. The UI only
            shows secret names, scope and timestamps — never values after they are written.
          </li>
          <li>
            <strong>Network:</strong> requests go to the model providers, integrations and web tools
            you configure. The desktop UI talks to the engine on <code>127.0.0.1</code>.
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
    group: "Platform",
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
            GitHub
          </a>
          .
        </p>
      </>
    ),
  },
  {
    id: "faq",
    title: "FAQ",
    group: "Help",
    keywords: "faq free api key smart screen data macos linux telemetry export import",
    content: (
      <>
        <div className="mt-5 space-y-2.5">
          {FAQS.map((item) => (
            <details key={item.q} className="faq-item rounded-xl border border-line bg-card px-4 py-3">
              <summary className="flex items-center justify-between gap-4 text-[14.5px] font-medium text-ink">
                {item.q}
                <span className="faq-chevron grid size-5 shrink-0 place-items-center rounded-full border border-line text-muted">
                  <span className="relative block size-2.5">
                    <span className="absolute left-0 top-1/2 h-[1.5px] w-2.5 -translate-y-1/2 bg-current" />
                    <span className="absolute left-1/2 top-0 h-2.5 w-[1.5px] -translate-x-1/2 bg-current" />
                  </span>
                </span>
              </summary>
              <p className="mt-2.5 pr-6 text-[14px] leading-[1.7] text-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </>
    ),
  },
]

const GROUP_ORDER = ["Get started", "Daily use", "Platform", "Help"]

export function DocsPage() {
  const [query, setQuery] = useState("")
  const [activeId, setActiveId] = useState("overview")
  const contentRef = useRef<HTMLDivElement | null>(null)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return SECTIONS
    return SECTIONS.filter((section) =>
      `${section.title} ${section.group} ${section.keywords}`.toLowerCase().includes(needle),
    )
  }, [query])

  const grouped = useMemo(
    () =>
      GROUP_ORDER.map((group) => ({
        group,
        sections: filtered.filter((section) => section.group === group),
      })).filter((item) => item.sections.length > 0),
    [filtered],
  )

  useEffect(() => {
    const nodes = Array.from(
      contentRef.current?.querySelectorAll<HTMLElement>("[data-doc-section]") ?? [],
    )
    if (nodes.length === 0) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId((entry.target as HTMLElement).dataset.docSection ?? "overview")
          }
        }
      },
      { rootMargin: "-18% 0px -72% 0px", threshold: 0 },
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

  const activeSection = SECTIONS.find((section) => section.id === activeId)

  return (
    <div className="min-h-screen bg-paper pb-24 pt-[calc(72px+40px)]">
      <div className="site-container">
        {/* compact docs header */}
        <div className="border-b border-line pb-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="text-[13px] font-semibold text-accent">Documentation</div>
              <h1 className="mt-2 text-[clamp(2rem,4vw,2.8rem)] font-semibold leading-[1.05] tracking-[-0.045em] text-ink">
                Documentation
              </h1>
              <p className="mt-3 max-w-[620px] text-[15px] leading-relaxed text-muted">
                Install Vulcan, learn the workspace, run the review loop and understand the isolated
                engine underneath. Built on OpenCode — see{" "}
                <button
                  type="button"
                  onClick={() => jumpTo("engine")}
                  className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink"
                >
                  Engine &amp; OpenCode base
                </button>
                .
              </p>
            </div>
            <div className="w-full max-w-[340px] shrink-0">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
                <input
                  id="docs-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search documentation…"
                  aria-label="Search documentation"
                  className="h-11 w-full rounded-xl border border-line bg-card pl-10 pr-10 text-[14px] text-ink outline-none transition-colors placeholder:text-faint focus:border-line-strong"
                />
                {query ? (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setQuery("")}
                    className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-faint hover:bg-paper hover:text-ink"
                  >
                    <X className="size-3.5" />
                  </button>
                ) : null}
              </div>
              <p className="mt-2 text-[12px] text-faint">
                {filtered.length} of {SECTIONS.length} sections
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[210px_minmax(0,1fr)] xl:grid-cols-[210px_minmax(0,1fr)_190px] xl:gap-14">
          {/* Left nav */}
          <aside className="hidden lg:block">
            <nav aria-label="Documentation" className="sticky top-[96px] flex flex-col gap-6">
              {grouped.map(({ group, sections }) => (
                <div key={group}>
                  <div className="mb-2 px-2.5 text-[11.5px] font-semibold text-faint">{group}</div>
                  <div className="flex flex-col">
                    {sections.map((section) => (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() => jumpTo(section.id)}
                        className={cn(
                          "rounded-lg px-2.5 py-1.5 text-left text-[13.5px] transition-colors",
                          activeId === section.id
                            ? "bg-card font-medium text-ink shadow-soft"
                            : "text-muted hover:bg-card/70 hover:text-ink",
                        )}
                      >
                        {section.title}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </nav>
          </aside>

          {/* Mobile section picker */}
          <div className="lg:hidden">
            <div className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
              {filtered.map((section) => (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => jumpTo(section.id)}
                  className={cn(
                    "shrink-0 rounded-full border px-3 py-1.5 text-[12.5px]",
                    activeId === section.id
                      ? "border-ink bg-ink text-white"
                      : "border-line bg-card text-muted",
                  )}
                >
                  {section.title}
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <main ref={contentRef} className="min-w-0 max-w-[760px]">
            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-line bg-card px-6 py-16 text-center">
                <Search className="mx-auto size-5 text-faint" />
                <h2 className="mt-3 text-[18px] font-semibold text-ink">
                  No sections match “{query.trim()}”
                </h2>
                <p className="mx-auto mt-1.5 max-w-sm text-[13.5px] text-muted">
                  Try a broader term like “worktree”, “secrets”, “review” or “shortcuts”.
                </p>
                <button type="button" onClick={() => setQuery("")} className="btn btn-light btn-sm mt-5">
                  Clear search
                </button>
              </div>
            ) : (
              filtered.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  data-doc-section={section.id}
                  className="doc-prose scroll-mt-24 border-b border-line pb-12 pt-2 first:pt-0 [&:not(:first-child)]:pt-12"
                >
                  <div className="mb-1 text-[12.5px] font-semibold text-accent">{section.group}</div>
                  <h2>{section.title}</h2>
                  <div className="mt-3">{section.content}</div>
                </section>
              ))
            )}
          </main>

          {/* Right on-this-page */}
          <aside className="hidden xl:block">
            <div className="sticky top-[96px]">
              <div className="mb-3 text-[11.5px] font-semibold text-faint">On this page</div>
              <div className="flex flex-col border-l border-line">
                {filtered.map((section) => (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => jumpTo(section.id)}
                    className={cn(
                      "-ml-px border-l-[1.5px] py-1.5 pl-3 text-left text-[12.5px] transition-colors",
                      activeId === section.id
                        ? "border-ink font-medium text-ink"
                        : "border-transparent text-muted hover:text-ink",
                    )}
                  >
                    {section.title}
                  </button>
                ))}
              </div>
              {activeSection ? (
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                  className="mt-6 inline-flex items-center gap-1.5 text-[12px] text-faint transition-colors hover:text-ink"
                >
                  <ArrowUp className="size-3" /> Back to top
                </button>
              ) : null}
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
