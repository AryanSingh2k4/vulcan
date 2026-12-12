import type {
  DiffFile,
  Message,
  Need,
  PlanStep,
  Task,
  TerminalLine,
  Workspace,
} from "./types"

const now = Date.now()
const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString()

export const workspaces: Workspace[] = [
  {
    id: "acme-web",
    name: "acme-web",
    path: "~/src/acme-web",
    branch: "feat/auth-refresh",
    dirty: true,
  },
  {
    id: "acme-api",
    name: "acme-api",
    path: "~/src/acme-api",
    branch: "main",
    dirty: false,
  },
  {
    id: "vulcan",
    name: "vulcan",
    path: "~/src/vulcan",
    branch: "feat/desktop",
    dirty: true,
  },
]

export const tasks: Task[] = [
  {
    id: "auth-refresh",
    workspaceId: "acme-web",
    title: "Auth refactor",
    goal: "Add refresh-token support to the auth middleware and cover expiry and malformed headers with tests.",
    status: "running",
    agent: "Builder",
    model: "claude-sonnet-4.6",
    progress: 0.68,
    elapsed: "4m 12s",
    cost: 0.42,
    tokens: 89_400,
    updatedAt: ago(1),
    unread: 1,
  },
  {
    id: "billing-tests",
    workspaceId: "acme-web",
    title: "Billing test suite",
    goal: "Repair the failing plan-upgrade tests and make the billing fixtures deterministic.",
    status: "needs_approval",
    agent: "Builder",
    model: "gpt-5.2-codex",
    progress: 0.4,
    elapsed: "2m 08s",
    cost: 0.21,
    tokens: 41_800,
    updatedAt: ago(8),
  },
  {
    id: "onboarding-flow",
    workspaceId: "acme-web",
    title: "Onboarding polish",
    goal: "Tighten the invite step copy and remove the dead legacy branch.",
    status: "running",
    agent: "Builder",
    model: "gemini-3-pro",
    progress: 0.55,
    elapsed: "6m 31s",
    cost: 0.34,
    tokens: 67_200,
    updatedAt: ago(12),
  },
  {
    id: "api-docs",
    workspaceId: "acme-api",
    title: "API reference",
    goal: "Generate the v2 reference and add examples for webhook retries.",
    status: "done",
    agent: "Scout",
    model: "claude-haiku-4.5",
    progress: 1,
    elapsed: "12m 04s",
    cost: 0.81,
    tokens: 152_000,
    updatedAt: ago(64),
  },
  {
    id: "search-index",
    workspaceId: "acme-api",
    title: "Search index drift",
    goal: "Fix the migration that leaves stale entries in the search index.",
    status: "failed",
    agent: "Builder",
    model: "gpt-5.2-codex",
    progress: 0.3,
    elapsed: "3m 44s",
    cost: 0.12,
    tokens: 24_100,
    updatedAt: ago(122),
  },
]

export const needs: Need[] = [
  {
    id: "need-auth-review",
    taskId: "auth-refresh",
    kind: "review",
    title: "Auth refactor is ready for review",
    detail: "3 files changed · +91 −9 · auth tests passing",
    createdAt: ago(1),
    urgency: "high",
  },
  {
    id: "need-billing-approval",
    taskId: "billing-tests",
    kind: "approval",
    title: "Edit billing/plans.ts",
    detail: "Rewrite the upgrade path and update the fixture snapshot.",
    createdAt: ago(8),
    urgency: "high",
  },
  {
    id: "need-search-failed",
    taskId: "search-index",
    kind: "failed",
    title: "Migration 0042 failed",
    detail: "duplicate key value violates unique constraint \"search_documents_pkey\"",
    createdAt: ago(24),
    urgency: "normal",
  },
  {
    id: "need-onboarding-question",
    taskId: "onboarding-flow",
    kind: "question",
    title: "Keep the legacy invite step?",
    detail: "The old flow still links to /invite/legacy. Removing it will break saved emails.",
    createdAt: ago(37),
    urgency: "normal",
  },
]

export const messagesByTask: Record<string, Message[]> = {
  "auth-refresh": [
    {
      id: "m1",
      role: "user",
      content:
        "Refactor the auth middleware to support refresh tokens, then add tests. Keep the public API unchanged.",
      createdAt: ago(5),
    },
    {
      id: "m2",
      role: "assistant",
      content:
        "I’ll start by reading the middleware and the token helpers, then make the smallest change that adds refresh support without touching call sites.",
      createdAt: ago(4),
      tools: [
        {
          id: "t1",
          kind: "read",
          title: "Read",
          target: "src/auth/middleware.ts",
          status: "done",
          duration: "0.2s",
          detail: "84 lines",
        },
        {
          id: "t2",
          kind: "read",
          title: "Read",
          target: "src/auth/tokens.ts",
          status: "done",
          duration: "0.1s",
          detail: "52 lines",
        },
        {
          id: "t3",
          kind: "search",
          title: "Search",
          target: "createSession(",
          status: "done",
          duration: "0.3s",
          detail: "6 matches",
        },
      ],
    },
    {
      id: "m3",
      role: "assistant",
      content:
        "The middleware only reads the access token today. I’m adding a refresh path behind the existing helper and keeping the bearer fallback for older clients. The change is isolated to two files plus tests.",
      createdAt: ago(3),
      tools: [
        {
          id: "t4",
          kind: "edit",
          title: "Edit",
          target: "src/auth/middleware.ts",
          status: "awaiting_approval",
          additions: 18,
          deletions: 7,
        },
      ],
      approval: {
        id: "approval-auth-edit",
        toolCallId: "t4",
        title: "Edit src/auth/middleware.ts",
        target: "src/auth/middleware.ts",
        risk: "medium",
        additions: 18,
        deletions: 7,
        status: "pending",
      },
    },
  ],
  "billing-tests": [
    {
      id: "b1",
      role: "user",
      content: "The billing upgrade tests are failing on the annual plan. Fix them and keep the snapshots stable.",
      createdAt: ago(14),
    },
    {
      id: "b2",
      role: "assistant",
      content:
        "The failure is a fixture mismatch: the annual plan now expects a prorated credit. I’ll update the plan resolver and the fixture together so the snapshot stays deterministic.",
      createdAt: ago(12),
      tools: [
        {
          id: "bt1",
          kind: "read",
          title: "Read",
          target: "src/billing/plans.ts",
          status: "done",
          duration: "0.2s",
        },
        {
          id: "bt2",
          kind: "bash",
          title: "Bash",
          target: "bun test billing",
          status: "failed",
          duration: "1.4s",
          detail: "2 failing",
        },
      ],
    },
  ],
  "onboarding-flow": [
    {
      id: "o1",
      role: "user",
      content: "Polish the onboarding invite step and remove the dead legacy branch.",
      createdAt: ago(18),
    },
    {
      id: "o2",
      role: "assistant",
      content:
        "I found one decision that needs you: the legacy invite link is still referenced in saved emails. I can keep a redirect for one release, or remove it now and accept broken links.",
      createdAt: ago(12),
    },
  ],
  "api-docs": [
    {
      id: "d1",
      role: "user",
      content: "Generate the v2 API reference and add examples for webhook retries.",
      createdAt: ago(80),
    },
    {
      id: "d2",
      role: "assistant",
      content:
        "Done. I generated the v2 reference, added three webhook retry examples, and linked the new pages from the index.",
      createdAt: ago(64),
    },
  ],
  "search-index": [
    {
      id: "s1",
      role: "user",
      content: "Fix the migration that leaves stale entries in the search index.",
      createdAt: ago(130),
    },
    {
      id: "s2",
      role: "assistant",
      content:
        "Migration 0042 failed on a duplicate primary key. I stopped before retrying because the table may contain partially migrated rows.",
      createdAt: ago(122),
      tools: [
        {
          id: "st1",
          kind: "bash",
          title: "Bash",
          target: "bun run migrate",
          status: "failed",
          duration: "2.1s",
          detail: "exit code 1",
        },
      ],
    },
  ],
}

export const plansByTask: Record<string, PlanStep[]> = {
  "auth-refresh": [
    {
      id: "p1",
      title: "Inspect auth middleware and token helpers",
      status: "done",
      detail: "Read 2 files, searched 6 call sites",
    },
    {
      id: "p2",
      title: "Add refresh-token parsing and validation",
      status: "done",
      detail: "Kept the bearer fallback for older clients",
    },
    {
      id: "p3",
      title: "Cover expiry and malformed headers with tests",
      status: "running",
      detail: "Writing middleware.test.ts",
    },
    {
      id: "p4",
      title: "Run the auth test suite",
      status: "pending",
      detail: "bun test auth",
    },
    {
      id: "p5",
      title: "Summarize behavior changes for review",
      status: "pending",
    },
  ],
  "billing-tests": [
    { id: "bp1", title: "Reproduce the annual-plan failure", status: "done" },
    { id: "bp2", title: "Update the plan resolver", status: "running" },
    { id: "bp3", title: "Stabilize the fixture snapshot", status: "pending" },
  ],
  "onboarding-flow": [
    { id: "op1", title: "Audit the invite step", status: "done" },
    { id: "op2", title: "Remove the legacy branch", status: "running" },
    { id: "op3", title: "Decide on the legacy redirect", status: "pending" },
  ],
  "api-docs": [{ id: "dp1", title: "Generate v2 reference", status: "done" }],
  "search-index": [
    { id: "sp1", title: "Inspect migration 0042", status: "done" },
    { id: "sp2", title: "Resolve duplicate keys", status: "pending" },
  ],
}

export const diffsByTask: Record<string, DiffFile[]> = {
  "auth-refresh": [
    {
      path: "src/auth/middleware.ts",
      status: "modified",
      additions: 18,
      deletions: 7,
      lines: [
        { type: "hunk", content: "@@ -38,7 +38,12 @@" },
        { type: "context", oldNumber: 38, newNumber: 38, content: "export async function authenticate(req: Request) {" },
        {
          type: "remove",
          oldNumber: 39,
          newNumber: 39,
          content: "  const token = req.headers.authorization?.replace(\"Bearer \", \"\")",
        },
        {
          type: "add",
          oldNumber: 39,
          newNumber: 39,
          content: "  const token = readBearer(req)",
        },
        {
          type: "add",
          oldNumber: 39,
          newNumber: 40,
          content: "  if (!token) return unauthorized(\"missing_token\")",
        },
        {
          type: "add",
          oldNumber: 39,
          newNumber: 41,
          content: "  if (isExpired(token)) return refreshOrUnauthorized(req, token)",
        },
        { type: "context", oldNumber: 40, newNumber: 42, content: "  const session = await verifySession(token)" },
        { type: "context", oldNumber: 41, newNumber: 43, content: "  if (!session) return unauthorized(\"invalid_token\")" },
        { type: "add", oldNumber: 42, newNumber: 44, content: "  req.session = session" },
        { type: "context", oldNumber: 43, newNumber: 45, content: "  return session" },
        { type: "context", oldNumber: 44, newNumber: 46, content: "}" },
      ],
    },
    {
      path: "src/auth/tokens.ts",
      status: "modified",
      additions: 9,
      deletions: 2,
      lines: [
        { type: "hunk", content: "@@ -12,8 +12,15 @@" },
        { type: "context", oldNumber: 12, newNumber: 12, content: "export function readBearer(req: Request) {" },
        {
          type: "remove",
          oldNumber: 13,
          newNumber: 13,
          content: "  return req.headers.authorization?.slice(7)",
        },
        {
          type: "add",
          oldNumber: 13,
          newNumber: 13,
          content: "  const header = req.headers.authorization",
        },
        {
          type: "add",
          oldNumber: 13,
          newNumber: 14,
          content: "  if (!header?.startsWith(\"Bearer \")) return undefined",
        },
        {
          type: "add",
          oldNumber: 13,
          newNumber: 15,
          content: "  return header.slice(7).trim() || undefined",
        },
      ],
    },
    {
      path: "src/auth/middleware.test.ts",
      status: "added",
      additions: 64,
      deletions: 0,
      lines: [
        { type: "hunk", content: "@@ -0,0 +1,12 @@" },
        { type: "add", oldNumber: 0, newNumber: 1, content: "import { describe, expect, it } from \"bun:test\"" },
        { type: "add", oldNumber: 0, newNumber: 2, content: "import { authenticate } from \"./middleware\"" },
        { type: "add", oldNumber: 0, newNumber: 3, content: "" },
        { type: "add", oldNumber: 0, newNumber: 4, content: "describe(\"authenticate\", () => {" },
        { type: "add", oldNumber: 0, newNumber: 5, content: "  it(\"rejects a missing bearer token\", async () => {" },
        { type: "add", oldNumber: 0, newNumber: 6, content: "    await expect(authenticate(request({}))).rejects.toThrow(\"missing_token\")" },
        { type: "add", oldNumber: 0, newNumber: 7, content: "  })" },
        { type: "add", oldNumber: 0, newNumber: 8, content: "})" },
      ],
    },
  ],
  "billing-tests": [
    {
      path: "src/billing/plans.ts",
      status: "modified",
      additions: 12,
      deletions: 4,
      lines: [
        { type: "hunk", content: "@@ -22,7 +22,15 @@" },
        { type: "context", oldNumber: 22, newNumber: 22, content: "export function resolveUpgrade(plan: Plan, cycle: Cycle) {" },
        { type: "add", oldNumber: 22, newNumber: 23, content: "  if (cycle === \"annual\") {" },
        { type: "add", oldNumber: 22, newNumber: 24, content: "    return { ...plan, credit: prorate(plan, cycle) }" },
        { type: "add", oldNumber: 22, newNumber: 25, content: "  }" },
        { type: "context", oldNumber: 23, newNumber: 26, content: "  return plan" },
        { type: "context", oldNumber: 24, newNumber: 27, content: "}" },
      ],
    },
  ],
  "onboarding-flow": [],
  "api-docs": [],
  "search-index": [],
}

export const terminalByTask: Record<string, TerminalLine[]> = {
  "auth-refresh": [
    { type: "command", content: "bun test auth" },
    { type: "output", content: "auth/middleware.test.ts:" },
    { type: "success", content: "✓ rejects a missing bearer token (3ms)" },
    { type: "success", content: "✓ accepts a valid refresh token (5ms)" },
    { type: "success", content: "✓ rejects an expired refresh token (4ms)" },
    { type: "muted", content: "" },
    { type: "output", content: "3 pass, 0 fail, 18 expect() calls" },
    { type: "muted", content: "Ran 3 tests across 1 file in 42ms" },
    { type: "command", content: "git status --short" },
    { type: "output", content: " M src/auth/middleware.ts" },
    { type: "output", content: " M src/auth/tokens.ts" },
    { type: "output", content: "?? src/auth/middleware.test.ts" },
  ],
  "billing-tests": [
    { type: "command", content: "bun test billing" },
    { type: "success", content: "✓ applies monthly proration (6ms)" },
    { type: "error", content: "✗ applies annual proration (8ms)" },
    { type: "muted", content: "expected 120, received 100" },
    { type: "error", content: "1 pass, 1 fail" },
  ],
  "onboarding-flow": [
    { type: "command", content: "bun run dev" },
    { type: "output", content: "ready in 412ms" },
    { type: "muted", content: "Local: http://localhost:5173" },
  ],
  "api-docs": [{ type: "success", content: "Generated 12 pages in 4.2s" }],
  "search-index": [
    { type: "command", content: "bun run migrate" },
    { type: "error", content: "error: duplicate key value violates unique constraint" },
    { type: "muted", content: "DETAIL: Key (id)=(doc_1842) already exists." },
    { type: "error", content: "Process exited with code 1" },
  ],
}

export const modelOptions = [
  { id: "claude-sonnet-4.6", label: "Claude Sonnet 4.6", provider: "Anthropic" },
  { id: "gpt-5.2-codex", label: "GPT-5.2 Codex", provider: "OpenAI" },
  { id: "gemini-3-pro", label: "Gemini 3 Pro", provider: "Google" },
  { id: "glm-5.4", label: "GLM-5.4", provider: "Z.ai" },
]

export const taskTemplates = [
  "Fix a failing test",
  "Implement a feature",
  "Review a pull request",
  "Investigate a bug",
]
