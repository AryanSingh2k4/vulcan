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

export type PlaceholderRow =
  | {
      kind: "switch"
      label: string
      description: string
      checked?: boolean
    }
  | {
      kind: "select"
      label: string
      description: string
      value: string
      options?: string[]
    }
  | {
      kind: "input"
      label: string
      description: string
      placeholder: string
    }
  | {
      kind: "button"
      label: string
      description: string
      actionLabel: string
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
    description: "Language, display, and shell defaults for this workspace.",
    keywords: "language zoom directory terminal shell",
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
    description: "Let the agent drive a local browser session.",
    keywords: "browser automation chrome",
    placeholder: {
      note: "Browser automation needs a managed browser runtime. Vulcan has not connected one yet, so the browser is unavailable.",
      rows: [
        {
          kind: "switch",
          label: "Enable browser use",
          description: "Allow the agent to open pages and interact with them.",
        },
        {
          kind: "select",
          label: "Browser profile",
          description: "Profile used when a browser session starts.",
          value: "Default profile",
        },
      ],
    },
  },
  {
    id: "computerUse",
    label: "Computer Use",
    icon: Monitor,
    groupId: "basics",
    description: "Give the agent control of this machine's desktop.",
    keywords: "computer control desktop screen",
    placeholder: {
      note: "Desktop control requires a signed automation helper. It is not bundled with this build.",
      rows: [
        {
          kind: "switch",
          label: "Enable computer use",
          description: "Allow the agent to move the pointer and type on this machine.",
        },
        {
          kind: "button",
          label: "Accessibility permission",
          description: "The desktop permission required for computer control.",
          actionLabel: "Check permissions",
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
          kind: "button",
          label: "Paired devices",
          description: "Machines that can hand off sessions to this workspace.",
          actionLabel: "Add device",
        },
        {
          kind: "switch",
          label: "Allow remote connections",
          description: "Accept sessions from paired devices on the local network.",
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
      note: "Workspace search currently follows the engine's own ignore rules. A per-workspace scope editor is not available yet.",
      rows: [
        {
          kind: "input",
          label: "Excluded paths",
          description: "Globs that search should always skip.",
          placeholder: "node_modules, dist, .git",
        },
        {
          kind: "switch",
          label: "Search ignored files",
          description: "Include files matched by ignore rules in results.",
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
    keywords: "custom instructions agents",
    placeholder: {
      note: "Custom instructions are stored by the engine, and this client has no editing endpoint yet.",
      rows: [
        {
          kind: "input",
          label: "Custom instructions",
          description: "Guidance the agent should follow in every session.",
          placeholder: "Prefer small, reviewable changes.",
        },
        {
          kind: "button",
          label: "Save instructions",
          description: "Writes the instructions to the engine profile.",
          actionLabel: "Save instructions",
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
      note: "Set the approval posture from the permissions chip in the composer. This page cannot change the engine's stored default policy.",
      rows: [
        {
          kind: "select",
          label: "Approval mode",
          description: "How the agent asks before running tools.",
          value: "Ask every time",
          options: ["Ask every time", "Auto-approve edits"],
        },
        {
          kind: "switch",
          label: "Auto-approve file edits",
          description: "Apply patches without a review prompt.",
          checked: true,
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
          kind: "switch",
          label: "Enable memory",
          description: "Let the agent store useful facts between sessions.",
        },
        {
          kind: "button",
          label: "Stored memories",
          description: "Remove everything the agent has remembered.",
          actionLabel: "Clear all memory",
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
    description: "Extend Vulcan with installed plugins and views.",
    keywords: "plugins extensions",
    placeholder: {
      note: "Plugin management needs the extension host, which is not available in this build.",
      rows: [
        {
          kind: "button",
          label: "Plugin store",
          description: "Browse plugins published for Vulcan.",
          actionLabel: "Browse plugins",
        },
        {
          kind: "switch",
          label: "Enable plugins",
          description: "Load installed plugins at startup.",
          checked: true,
        },
      ],
    },
  },
  {
    id: "mcp",
    label: "MCP Servers",
    icon: Cable,
    groupId: "agentCapabilities",
    description: "Model Context Protocol servers that add tools.",
    keywords: "mcp server tools",
    placeholder: {
      note: "MCP server configuration is owned by the engine, and this client cannot edit it yet.",
      rows: [
        {
          kind: "button",
          label: "Configured servers",
          description: "Servers available to the current workspace.",
          actionLabel: "Add MCP server",
        },
        {
          kind: "input",
          label: "Server command",
          description: "Command used to launch a stdio server.",
          placeholder: "npx @modelcontextprotocol/server-filesystem",
        },
      ],
    },
  },
  {
    id: "skills",
    label: "Skills",
    icon: WandSparkles,
    groupId: "agentCapabilities",
    description: "Reusable instructions the agent can load on demand.",
    keywords: "skills abilities",
    placeholder: {
      note: "Skills are discovered from the workspace and engine profile. There is no skill editor in this build.",
      rows: [
        {
          kind: "button",
          label: "Available skills",
          description: "Skills found for this workspace.",
          actionLabel: "Add skill",
        },
        {
          kind: "switch",
          label: "Enable workspace skills",
          description: "Load skills defined inside the workspace.",
          checked: true,
        },
      ],
    },
  },
  {
    id: "commands",
    label: "Commands",
    icon: Terminal,
    groupId: "agentCapabilities",
    description: "Reusable prompts available from the composer.",
    keywords: "commands prompts slash",
    placeholder: {
      note: "Commands come from the engine's command directory. This build can list them but not create new ones.",
      rows: [
        {
          kind: "button",
          label: "Custom commands",
          description: "Prompts exposed with a leading slash.",
          actionLabel: "New command",
        },
        {
          kind: "input",
          label: "Command name",
          description: "The word typed after the slash.",
          placeholder: "review",
        },
      ],
    },
  },
  {
    id: "automations",
    label: "Automations",
    icon: AlarmClock,
    groupId: "agentCapabilities",
    description: "Scheduled prompts and recurring agent work.",
    keywords: "automations schedule cron",
    placeholder: {
      note: "Automations need the background scheduler, which is not running in this build.",
      rows: [
        {
          kind: "button",
          label: "Scheduled work",
          description: "Prompts that run on a schedule.",
          actionLabel: "New automation",
        },
        {
          kind: "switch",
          label: "Run automations",
          description: "Allow scheduled work to start on this machine.",
          checked: true,
        },
      ],
    },
  },
  {
    id: "hooks",
    label: "Hooks",
    icon: Anchor,
    groupId: "agentCapabilities",
    description: "Scripts that run around agent tool calls.",
    keywords: "hooks events scripts",
    placeholder: {
      note: "Hooks are read from workspace configuration. Editing them from the settings page is not wired up yet.",
      rows: [
        {
          kind: "button",
          label: "Configured hooks",
          description: "Scripts registered for agent lifecycle events.",
          actionLabel: "Add hook",
        },
        {
          kind: "select",
          label: "Event",
          description: "Lifecycle moment the hook listens for.",
          value: "Post tool use",
          options: ["Pre tool use", "Post tool use", "Session end"],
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
      note: "Data sync requires the Vulcan source server. It is not available in this build.",
      rows: [
        {
          kind: "switch",
          label: "Enable data sync",
          description: "Copy sessions and preferences to paired devices.",
        },
        {
          kind: "button",
          label: "Last sync",
          description: "Push local changes to the paired devices now.",
          actionLabel: "Sync now",
        },
      ],
    },
  },
  {
    id: "usage",
    label: "Usage stats",
    icon: BarChart3,
    groupId: "dataAndStats",
    description: "Session, token, and cost totals for every task in this workspace.",
    keywords: "usage tokens cost sessions stats",
  },
  {
    id: "projects",
    label: "Project Management",
    icon: Folders,
    groupId: "dataAndStats",
    description: "Folders Vulcan treats as projects.",
    keywords: "projects folders workspace",
    placeholder: {
      note: "Projects are inferred from the sessions returned by the engine. Explicit project management is not available yet.",
      rows: [
        {
          kind: "input",
          label: "Project path",
          description: "Folder to add as a project.",
          placeholder: "C:\\Users\\you\\code\\project",
        },
        {
          kind: "button",
          label: "Add project",
          description: "Register a folder for future sessions.",
          actionLabel: "Add project",
        },
      ],
    },
  },
  {
    id: "worktrees",
    label: "Worktrees",
    icon: FolderGit2,
    groupId: "dataAndStats",
    description: "Git worktrees managed for parallel work.",
    keywords: "git worktree branch",
    placeholder: {
      note: "Managed worktrees are a desktop git capability that this build does not ship.",
      rows: [
        {
          kind: "input",
          label: "Branch name",
          description: "Branch created inside the new worktree.",
          placeholder: "feature/parallel-work",
        },
        {
          kind: "button",
          label: "New worktree",
          description: "Create an isolated checkout for a task.",
          actionLabel: "Create worktree",
        },
      ],
    },
  },
  {
    id: "archives",
    label: "Archive management",
    icon: Archive,
    groupId: "dataAndStats",
    description: "Finished tasks that were moved out of the active list.",
    keywords: "archive restore completed tasks",
    placeholder: {
      note: "Task archiving is not persisted by this build, so there is nothing to manage yet.",
      rows: [
        {
          kind: "switch",
          label: "Auto-archive finished tasks",
          description: "Move completed tasks out of the active list.",
        },
        {
          kind: "button",
          label: "Archived tasks",
          description: "Bring a previous task back into the list.",
          actionLabel: "Restore archived tasks",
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
      note: "Share links are created by the hosted service and are not available in this build.",
      rows: [
        {
          kind: "switch",
          label: "Public sharing",
          description: "Allow conversations to be published as links.",
        },
        {
          kind: "button",
          label: "Active share links",
          description: "Create a link for the current conversation.",
          actionLabel: "Create share link",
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
