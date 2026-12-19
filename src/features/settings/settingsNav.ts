import type { LucideIcon } from "lucide-react"
import {
  AlarmClock,
  BarChart3,
  Blocks,
  Bot,
  Cable,
  FolderGit2,
  Folders,
  Globe2,
  Info,
  Keyboard,
  KeyRound,
  Lock,
  Package,
  Palette,
  Search,
  Settings2,
  ShieldCheck,
  Terminal,
  WandSparkles,
} from "lucide-react"

export type SettingsSectionId =
  | "general"
  | "appearance"
  | "models"
  | "providers"
  | "browser"
  | "shortcuts"
  | "subagents"
  | "permissions"
  | "plugins"
  | "mcp"
  | "skills"
  | "commands"
  | "automations"
  | "websearch"
  | "secrets"
  | "usage"
  | "projects"
  | "worktrees"
  | "about"

export type SettingsGroupId = "basics" | "agentCapabilities" | "dataAndStats"

export interface SettingsSectionDefinition {
  id: SettingsSectionId
  label: string
  icon: LucideIcon
  groupId: SettingsGroupId
  description: string
  keywords?: string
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
    description: "Terminal shell, data directory, and engine details for this workspace.",
    keywords: "directory terminal shell engine version workspace server flags",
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
    keywords: "model provider engine default",
  },
  {
    id: "providers",
    label: "Providers",
    icon: KeyRound,
    groupId: "basics",
    description:
      "Model providers, stored credentials, and service integrations reported by the local engine.",
    keywords:
      "provider credential api key oauth integration connect disconnect github model",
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
    id: "shortcuts",
    label: "Keyboard Shortcuts",
    icon: Keyboard,
    groupId: "basics",
    description: "Read-only reference for the shortcuts wired into this build.",
    keywords: "keyboard hotkey binding command",
  },
  {
    id: "subagents",
    label: "Subagents",
    icon: Bot,
    groupId: "agentCapabilities",
    description: "Specialized agents the engine can delegate work to.",
    keywords: "agents subagents delegation model permissions",
  },
  {
    id: "permissions",
    label: "Permissions",
    icon: ShieldCheck,
    groupId: "agentCapabilities",
    description:
      "Saved permission rules and pending approval requests held by the local engine.",
    keywords: "permission approval allow deny saved rules tools action resource",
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
    id: "websearch",
    label: "Web search",
    icon: Search,
    groupId: "agentCapabilities",
    description: "Search providers configured for the engine and a live query tester.",
    keywords: "web search provider query test results",
  },
  {
    id: "secrets",
    label: "Secrets",
    icon: Lock,
    groupId: "agentCapabilities",
    description: "Environment secrets stored by the engine for tools and shell commands.",
    keywords: "secrets environment variables env keys project global",
  },
  {
    id: "usage",
    label: "Usage stats",
    icon: BarChart3,
    groupId: "dataAndStats",
    description: "Session, token, cost, and usage limits reported by the local engine.",
    keywords: "usage tokens cost sessions stats models limits budget",
  },
  {
    id: "projects",
    label: "Project Management",
    icon: Folders,
    groupId: "dataAndStats",
    description: "Folders registered as projects with the local engine.",
    keywords: "projects folders workspace sandbox vcs name start command icon",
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
    id: "about",
    label: "About",
    icon: Info,
    groupId: "dataAndStats",
    description: "Vulcan version, credits, and the open-source engine underneath.",
    keywords: "about version credits license privacy engine third-party",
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
