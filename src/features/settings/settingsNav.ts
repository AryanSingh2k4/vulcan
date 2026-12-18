import type { LucideIcon } from "lucide-react"
import {
  AlarmClock,
  Anchor,
  Archive,
  BarChart3,
  Bot,
  Brain,
  Blocks,
  Cable,
  FileSearch,
  FolderGit2,
  Folders,
  Globe2,
  HardDrive,
  Keyboard,
  Monitor,
  Package,
  Palette,
  RefreshCw,
  Settings2,
  Share2,
  SlidersHorizontal,
  Terminal,
  User,
  WandSparkles,
} from "lucide-react"

export type SettingsSectionId =
  | "general"
  | "appearance"
  | "models"
  | "browser"
  | "computerUse"
  | "remoteDevices"
  | "shortcuts"
  | "workspaceSearch"
  | "personalization"
  | "behavior"
  | "memory"
  | "subagents"
  | "plugins"
  | "mcp"
  | "skills"
  | "commands"
  | "automations"
  | "hooks"
  | "dataSync"
  | "usage"
  | "projects"
  | "worktrees"
  | "archives"
  | "shares"

export type SettingsGroupId = "basics" | "agentCapabilities" | "dataAndStats"

export interface PlaceholderRow {
  label: string
  description: string
}

export interface SettingsSectionDefinition {
  id: SettingsSectionId
  label: string
  icon: LucideIcon
  groupId: SettingsGroupId
  description: string
  keywords?: string
  placeholder?: {
    note: string
    rows: PlaceholderRow[]
  }
}

export interface SettingsNavGroup {
  id: SettingsGroupId
  label: string
  sections: SettingsSectionDefinition[]
}

const SECTIONS: SettingsSectionDefinition[] = [
  {
    id: "general",
    label: "General",
    icon: Settings2,
    groupId: "basics",
    description: "Language, display, terminal shell, and engine details for this workspace.",
    keywords: "language zoom directory terminal shell engine version workspace",
  },
  {
    id: "appearance",
    label: "Appearance",
    icon: Palette,
    groupId: "basics",
    description: "Theme and interface typography for every Vulcan surface.",
    keywords: "theme dark light font size typography",
  },
  {
    id: "models",
    label: "Model settings",
    icon: Package,
    groupId: "basics",
    description:
      "Choose the model that new requests use. The list is reported by the local engine.",
    keywords: "model provider engine",
  },
  {
    id: "browser",
    label: "Browser Use",
    icon: Globe2,
    groupId: "basics",
    description: "Connect a browser MCP server so the agent can drive its own browser.",
    keywords: "browser automation playwright puppeteer chrome selenium mcp",
  },
  {
    id: "computerUse",
    label: "Computer Use",
    icon: Monitor,
    groupId: "basics",
    description: "Give the agent control of this machine's desktop.",
    keywords: "computer control desktop screen",
    placeholder: {
      note: "Computer Use requires an accessibility-gated desktop automation helper that is not bundled with this build, so the agent cannot control the pointer or keyboard.",
      rows: [
        {
          label: "Pointer and keyboard control",
          description: "No desktop automation helper is registered with the local engine.",
        },
        {
          label: "System permissions",
          description:
            "Desktop accessibility permissions cannot be requested or checked from this build.",
        },
      ],
    },
  },
  {
    id: "remoteDevices",
    label: "Remote devices",
    icon: HardDrive,
    groupId: "basics",
    description: "Connect other machines and continue work started elsewhere.",
    keywords: "remote device machine ssh",
    placeholder: {
      note: "Device pairing relies on the Vulcan source server, which is not running in this build.",
      rows: [
        {
          label: "Paired devices",
          description: "No remote devices are paired or discovered in this build.",
        },
        {
          label: "Session handoff",
          description: "Sessions cannot be continued from another machine without the source server.",
        },
      ],
    },
  },
  {
    id: "shortcuts",
    label: "Keyboard Shortcuts",
    icon: Keyboard,
    groupId: "basics",
    description: "Read-only reference for the shortcuts wired into this build.",
    keywords: "keyboard hotkey binding command",
  },
  {
    id: "workspaceSearch",
    label: "Workspace Search Scope",
    icon: FileSearch,
    groupId: "basics",
    description: "Control which files the agent can find through workspace search.",
    keywords: "search ignore files scope",
    placeholder: {
      note: "Workspace search follows the local engine's own ignore rules. A per-workspace scope editor is not available yet.",
      rows: [
        {
          label: "Search rules",
          description:
            "Ignore files and engine defaults determine which workspace files the agent can search.",
        },
        {
          label: "Per-workspace overrides",
          description:
            "Excluded paths and searching ignored files are not configurable from this page.",
        },
      ],
    },
  },
  {
    id: "personalization",
    label: "Personalization",
    icon: User,
    groupId: "agentCapabilities",
    description: "Standing instructions that apply to every conversation.",
    keywords: "custom instructions agents AGENTS.md",
    placeholder: {
      note: "Standing instructions such as workspace AGENTS.md files and engine profile instructions are read from workspace and engine configuration. Editing them from this page is not available yet.",
      rows: [
        {
          label: "Workspace instructions",
          description: "Place an AGENTS.md file in the workspace root for the engine to pick up.",
        },
        {
          label: "Engine profile instructions",
          description:
            "Profile-level instructions are managed by the engine outside Vulcan for now.",
        },
      ],
    },
  },
  {
    id: "behavior",
    label: "Behavior and tools",
    icon: SlidersHorizontal,
    groupId: "agentCapabilities",
    description: "Approval policy and the tools the agent may use.",
    keywords: "approval tools permissions behavior",
    placeholder: {
      note: "The approval posture for a run is set from the permissions chip in the composer. This page cannot change the engine's stored default policy.",
      rows: [
        {
          label: "Approval mode",
          description:
            "Choose the permission mode for the active task from the permissions chip in the composer.",
        },
        {
          label: "Tool access",
          description:
            "Tools come from the engine, its configured agents, plugins, skills, and MCP servers.",
        },
      ],
    },
  },
  {
    id: "memory",
    label: "Memory",
    icon: Brain,
    groupId: "agentCapabilities",
    description: "Facts the agent remembers across sessions.",
    keywords: "memory recall",
    placeholder: {
      note: "Memory is not exposed by the local engine yet, so there is nothing to review or clear from this build.",
      rows: [
        {
          label: "Stored memories",
          description: "The local engine reports no memory store for this workspace.",
        },
        {
          label: "Memory controls",
          description: "Recall and clearing options will appear here if the engine adds support.",
        },
      ],
    },
  },
  {
    id: "subagents",
    label: "Subagents",
    icon: Bot,
    groupId: "agentCapabilities",
    description: "Specialized agents the engine can delegate work to.",
    keywords: "agents subagents delegation",
  },
  {
    id: "plugins",
    label: "Plugins",
    icon: Blocks,
    groupId: "agentCapabilities",
    description: "Engine plugins and extensions installed for this workspace.",
    keywords: "plugins extensions updates features",
  },
  {
    id: "mcp",
    label: "MCP Servers",
    icon: Cable,
    groupId: "agentCapabilities",
    description: "Model Context Protocol servers that add tools to the engine.",
    keywords: "mcp server tools connect disconnect local remote",
  },
  {
    id: "skills",
    label: "Skills",
    icon: WandSparkles,
    groupId: "agentCapabilities",
    description: "Reusable instructions the engine can load on demand.",
    keywords: "skills abilities autoinvoke content",
  },
  {
    id: "commands",
    label: "Commands",
    icon: Terminal,
    groupId: "agentCapabilities",
    description: "Reusable prompts available from the composer.",
    keywords: "commands prompts slash",
  },
  {
    id: "automations",
    label: "Automations",
    icon: AlarmClock,
    groupId: "agentCapabilities",
    description: "Scheduled prompts and recurring agent work run by the engine.",
    keywords: "automations schedule cron interval at prompt shell",
  },
  {
    id: "hooks",
    label: "Hooks",
    icon: Anchor,
    groupId: "agentCapabilities",
    description: "Scripts that run around agent tool calls.",
    keywords: "hooks events scripts",
    placeholder: {
      note: "Hooks are read from workspace and engine configuration. Adding or editing hooks from the settings page is not wired up yet.",
      rows: [
        {
          label: "Workspace hooks",
          description:
            "Scripts registered in workspace configuration run around agent lifecycle events.",
        },
        {
          label: "Engine hooks",
          description: "Engine-level hook definitions are managed outside Vulcan.",
        },
      ],
    },
  },
  {
    id: "dataSync",
    label: "Data sync",
    icon: RefreshCw,
    groupId: "dataAndStats",
    description: "Keep sessions and settings aligned across devices.",
    keywords: "sync remote backup",
    placeholder: {
      note: "Data sync requires the Vulcan source server, which is not running in this build.",
      rows: [
        {
          label: "Sync status",
          description: "No source server is connected, so sessions and settings stay on this machine.",
        },
        {
          label: "Paired devices",
          description: "Unavailable until the source server is configured.",
        },
      ],
    },
  },
  {
    id: "usage",
    label: "Usage stats",
    icon: BarChart3,
    groupId: "dataAndStats",
    description: "Session, token, and cost totals reported by the local engine.",
    keywords: "usage tokens cost sessions stats models",
  },
  {
    id: "projects",
    label: "Project Management",
    icon: Folders,
    groupId: "dataAndStats",
    description: "Folders registered as projects with the local engine.",
    keywords: "projects folders workspace sandbox vcs",
  },
  {
    id: "worktrees",
    label: "Worktrees",
    icon: FolderGit2,
    groupId: "dataAndStats",
    description: "Git worktrees managed by the engine for parallel tasks.",
    keywords: "git worktree branch task",
  },
  {
    id: "archives",
    label: "Archive management",
    icon: Archive,
    groupId: "dataAndStats",
    description: "Finished tasks that were moved out of the active list.",
    keywords: "archive restore completed tasks",
    placeholder: {
      note: "Tasks archived from the task list are hidden by the engine. Browsing or restoring archived tasks from settings is not available yet.",
      rows: [
        {
          label: "Archived tasks",
          description: "Archived sessions stay with the engine and are not listed here.",
        },
        {
          label: "Restore",
          description: "Restoring an archived task is not supported from this page.",
        },
      ],
    },
  },
  {
    id: "shares",
    label: "Shares",
    icon: Share2,
    groupId: "dataAndStats",
    description: "Conversations shared outside this workspace.",
    keywords: "share link public conversation",
    placeholder: {
      note: "Share links are created by the hosted Vulcan service and are not available in this build.",
      rows: [
        {
          label: "Public links",
          description: "No hosted sharing service is connected.",
        },
        {
          label: "Active shares",
          description: "There are no share links to manage in this build.",
        },
      ],
    },
  },
]

const GROUPS: Array<{ id: SettingsGroupId; label: string }> = [
  { id: "basics", label: "Basics" },
  { id: "agentCapabilities", label: "Agent capabilities" },
  { id: "dataAndStats", label: "Data and statistics" },
]

export const SETTINGS_NAV_GROUPS: SettingsNavGroup[] = GROUPS.map((group) => ({
  ...group,
  sections: SECTIONS.filter((section) => section.groupId === group.id),
}))

export function findSettingsGroup(id: SettingsGroupId): SettingsNavGroup {
  return SETTINGS_NAV_GROUPS.find((group) => group.id === id) ?? SETTINGS_NAV_GROUPS[0]
}

export function findSettingsSection(id: string): SettingsSectionDefinition | undefined {
  return SECTIONS.find((section) => section.id === id)
}
