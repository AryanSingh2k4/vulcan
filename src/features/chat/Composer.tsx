import * as DropdownMenu from "@radix-ui/react-dropdown-menu"
import {
  AlertCircle,
  ArrowUp,
  Bot,
  Check,
  ChevronDown,
  Clock,
  Paperclip,
  ShieldAlert,
  ShieldCheck,
  Square,
  X,
} from "lucide-react"
import { useEffect, useId, useMemo, useRef, useState } from "react"
import type { ChangeEvent, KeyboardEvent } from "react"
import { Tooltip } from "../../components/ui/tooltip"
import type { EngineCommand, Task } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { inTauri } from "../../lib/tauri"
import { cn } from "../../lib/utils"
import { ModelPicker } from "../layout/ModelPicker"
import { filterSlashCommands, slashCommandQuery } from "./chatLogic"
import {
  attachmentFromPath,
  mergeAttachments,
  type AttachmentFile,
  type PromptDelivery,
} from "./chatExtras"

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error)

export function Composer({ task }: { task: Task }) {
  const sendMessage = useVulcanStore((state) => state.sendMessage)
  const stopTask = useVulcanStore((state) => state.stopTask)
  const accessMode = useVulcanStore((state) => state.accessMode)
  const setAccessMode = useVulcanStore((state) => state.setAccessMode)
  const commands = useVulcanStore((state) => state.commands)
  const agents = useVulcanStore((state) => state.agents)
  const setAgent = useVulcanStore((state) => state.setAgent)
  const actionError = useVulcanStore((state) => state.actionError)
  const actionStatus = useVulcanStore((state) => state.actionStatus)
  const clearActionStatus = useVulcanStore((state) => state.clearActionStatus)
  const inboxCount = useVulcanStore((state) => state.inboxes[task.id]?.length ?? 0)
  const [value, setValue] = useState("")
  const [activeCommandIndex, setActiveCommandIndex] = useState(0)
  const [menuDismissed, setMenuDismissed] = useState(false)
  const [attachments, setAttachments] = useState<AttachmentFile[]>([])
  const [attachError, setAttachError] = useState<string | null>(null)
  const [delivery, setDelivery] = useState<PromptDelivery>("steer")
  const ref = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const slashListId = useId()
  const running = task.status === "running"
  const showStop = running && value.trim().length === 0
  const showDelivery = running || inboxCount > 0
  const askBefore = accessMode === "ask"

  const primaryAgents = useMemo(
    () => agents.filter((agent) => agent.mode !== "subagent"),
    [agents],
  )
  const activeAgent = primaryAgents.find((agent) => agent.id === task.agent)
  const activeAgentLabel = activeAgent?.name ?? (task.agent || "Agent")

  const slashQuery = slashCommandQuery(value)
  const slashMatches = useMemo(
    () => (slashQuery === null ? [] : filterSlashCommands(commands, slashQuery)),
    [commands, slashQuery],
  )
  const slashOpen = !menuDismissed && slashQuery !== null && slashMatches.length > 0
  const safeCommandIndex =
    slashMatches.length === 0 ? 0 : Math.min(activeCommandIndex, slashMatches.length - 1)

  useEffect(() => {
    setActiveCommandIndex(0)
  }, [slashQuery])

  useEffect(() => {
    if (!showDelivery) setDelivery("steer")
  }, [showDelivery])

  useEffect(() => {
    const element = ref.current
    if (!element) return
    element.style.height = "0px"
    element.style.height = `${Math.min(160, element.scrollHeight)}px`
  }, [value])

  function addAttachmentsFromPaths(paths: string[]) {
    if (paths.length === 0) return
    const parsed: AttachmentFile[] = []
    const failures: string[] = []
    for (const path of paths) {
      try {
        parsed.push(attachmentFromPath(path))
      } catch (error) {
        failures.push(`${path}: ${errorMessage(error)}`)
      }
    }
    if (parsed.length > 0) {
      setAttachments((current) => mergeAttachments(current, parsed))
    }
    if (failures.length > 0) {
      setAttachError(`Could not attach ${failures.join(", ")}`)
    }
  }

  async function pickAttachments() {
    setAttachError(null)
    if (inTauri()) {
      try {
        const { open } = await import("@tauri-apps/plugin-dialog")
        const selection = await open({ multiple: true, title: "Attach files" })
        const paths = Array.isArray(selection)
          ? selection
          : typeof selection === "string"
            ? [selection]
            : []
        addAttachmentsFromPaths(paths)
      } catch (error) {
        setAttachError(errorMessage(error))
      }
      return
    }
    fileInputRef.current?.click()
  }

  function handleBrowserFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ""
    addAttachmentsFromPaths(files.map((file) => file.name))
  }

  function removeAttachment(uri: string) {
    setAttachments((current) => current.filter((item) => item.uri !== uri))
  }

  function submit() {
    if (!value.trim()) return
    const files =
      attachments.length > 0
        ? attachments.map((item) => ({ uri: item.uri, name: item.name }))
        : undefined
    const options =
      files || showDelivery
        ? {
            ...(files ? { files } : {}),
            ...(showDelivery ? { delivery } : {}),
          }
        : undefined
    sendMessage(task.id, value, options)
    setValue("")
    setAttachments([])
    setAttachError(null)
    setMenuDismissed(false)
    if (ref.current) ref.current.style.height = "0px"
  }

  function applyCommand(command: EngineCommand) {
    setValue(`/${command.name} `)
    setMenuDismissed(false)
    setActiveCommandIndex(0)
    window.requestAnimationFrame(() => {
      const element = ref.current
      if (!element) return
      element.focus()
      const end = element.value.length
      element.setSelectionRange(end, end)
    })
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (slashOpen) {
      if (event.key === "ArrowDown") {
        event.preventDefault()
        setActiveCommandIndex((index) => (index + 1) % slashMatches.length)
        return
      }
      if (event.key === "ArrowUp") {
        event.preventDefault()
        setActiveCommandIndex(
          (index) => (index - 1 + slashMatches.length) % slashMatches.length,
        )
        return
      }
      if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
        event.preventDefault()
        const command = slashMatches[safeCommandIndex]
        if (command) applyCommand(command)
        return
      }
      if (event.key === "Tab" && !event.shiftKey) {
        event.preventDefault()
        const command = slashMatches[safeCommandIndex]
        if (command) applyCommand(command)
        return
      }
      if (event.key === "Escape") {
        event.preventDefault()
        setMenuDismissed(true)
        return
      }
    }

    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      submit()
    }
    if (event.key === "Escape") event.currentTarget.blur()
  }

  const statusText = actionError ?? actionStatus

  return (
    <div className="w-full shrink-0">
      <div className="mx-auto w-full max-w-[1152px] px-4 pb-4 pt-1">
        {statusText ? (
          <div
            role={actionError ? "alert" : "status"}
            className={cn(
              "mb-2 flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-ui-xs",
              actionError
                ? "border-destructive/25 bg-destructive-surface text-destructive-surface-foreground"
                : "border-border bg-surface text-foreground-subtle",
            )}
          >
            {actionError ? (
              <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Check className="size-3.5 shrink-0 text-success" aria-hidden="true" />
            )}
            <span className="min-w-0 flex-1 break-words">{statusText}</span>
            <button
              type="button"
              aria-label="Dismiss status message"
              onClick={clearActionStatus}
              className="grid size-5 shrink-0 place-items-center rounded-md text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <form
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            tabIndex={-1}
            aria-hidden="true"
            onChange={handleBrowserFiles}
          />
          <div className="chat-composer-input-surface relative w-full">
            {slashOpen ? (
              <div
                id={slashListId}
                role="listbox"
                aria-label="Slash commands"
                className="absolute bottom-full left-0 z-30 mb-2 w-full max-w-xl animate-vulcan-fade-in overflow-hidden rounded-xl border border-popover-border bg-menu text-foreground shadow-md"
              >
                <div className="px-2.5 py-1.5 text-ui-xs text-foreground-subtle">
                  Commands
                </div>
                <div className="max-h-64 overflow-y-auto p-1 pt-0">
                  {slashMatches.map((command, index) => {
                    const active = index === safeCommandIndex
                    return (
                      <button
                        key={command.name}
                        id={`${slashListId}-option-${index}`}
                        type="button"
                        role="option"
                        aria-selected={active}
                        tabIndex={-1}
                        onMouseDown={(event) => {
                          event.preventDefault()
                          applyCommand(command)
                        }}
                        onMouseEnter={() => setActiveCommandIndex(index)}
                        className={cn(
                          "flex w-full items-baseline gap-2 rounded-md px-2 py-1.5 text-left outline-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
                          active ? "bg-menu-hover" : "hover:bg-menu-hover/60",
                        )}
                      >
                        <span className="shrink-0 font-mono text-ui-sm text-foreground">
                          /{command.name}
                        </span>
                        {command.description ? (
                          <span className="min-w-0 flex-1 truncate text-ui-sm text-foreground-subtle">
                            {command.description}
                          </span>
                        ) : null}
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : null}

            <div
              className={cn(
                "@container/composer relative flex flex-col gap-3 overflow-hidden rounded-2xl border-[0.5px] border-input-border bg-input p-3",
                "shadow-(--shadow-composer-soft) transition-colors",
                "hover:border-input-border-hover focus-within:border-input-border-focused focus-within:bg-input-focused",
              )}
            >
              {attachments.length > 0 ? (
                <div className="flex flex-wrap gap-1.5" aria-label="Attachments">
                  {attachments.map((item) => (
                    <span
                      key={item.uri}
                      className="inline-flex max-w-full items-center gap-1 rounded-lg border border-border bg-surface py-0.5 pl-2 pr-1 text-ui-xs text-foreground"
                    >
                      <Paperclip
                        className="size-3 shrink-0 text-foreground-subtle"
                        aria-hidden="true"
                      />
                      <span className="max-w-48 truncate" title={item.path}>
                        {item.name}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove attachment ${item.name}`}
                        title={`Remove ${item.name}`}
                        onClick={() => removeAttachment(item.uri)}
                        className="grid size-4 shrink-0 place-items-center rounded text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
                      >
                        <X className="size-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : null}

              {attachError ? (
                <div
                  role="alert"
                  className="flex items-center gap-1.5 rounded-lg border border-destructive/25 bg-destructive-surface px-2 py-1 text-ui-xs text-destructive-surface-foreground"
                >
                  <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1 break-words">{attachError}</span>
                  <button
                    type="button"
                    aria-label="Dismiss attachment error"
                    onClick={() => setAttachError(null)}
                    className="grid size-4 shrink-0 place-items-center rounded text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </div>
              ) : null}

              <textarea
                ref={ref}
                value={value}
                rows={1}
                role="combobox"
                aria-label="Message"
                aria-autocomplete="list"
                aria-expanded={slashOpen}
                aria-controls={slashOpen ? slashListId : undefined}
                aria-activedescendant={
                  slashOpen ? `${slashListId}-option-${safeCommandIndex}` : undefined
                }
                onChange={(event) => {
                  setValue(event.target.value)
                  setMenuDismissed(false)
                }}
                onKeyDown={handleKeyDown}
                placeholder={
                  running
                    ? delivery === "queue"
                      ? "Keep typing to queue follow-up changes"
                      : "Keep typing to steer the current run"
                    : "Ask for follow-up changes"
                }
                className="max-h-40 min-h-10 w-full resize-none overflow-y-auto bg-transparent text-ui-base leading-5 text-foreground outline-none placeholder:text-foreground-subtlest"
              />

              <div className="flex items-end gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-1">
                  <Tooltip content="Attach files">
                    <button
                      type="button"
                      aria-label="Attach files"
                      onClick={() => void pickAttachments()}
                      className="grid size-7 shrink-0 place-items-center rounded-lg text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
                    >
                      <Paperclip className="size-4" aria-hidden="true" />
                    </button>
                  </Tooltip>

                  <DropdownMenu.Root>
                    <DropdownMenu.Trigger asChild>
                      <button
                        type="button"
                        aria-label={askBefore ? "Ask before changes" : "Full access"}
                        title={
                          askBefore
                            ? "Every engine permission request waits for your approval"
                            : "Engine permission requests are approved automatically"
                        }
                        className={cn(
                          "group/mode flex h-7 min-w-0 shrink items-center gap-1 rounded-lg px-2 text-ui-base transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused data-[state=open]:bg-hover",
                          askBefore ? "text-icon-blue" : "text-warning",
                        )}
                      >
                        {askBefore ? (
                          <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <ShieldAlert className="size-4 shrink-0" aria-hidden="true" />
                        )}
                        <span className="hidden truncate @min-[26rem]/composer:inline">
                          {askBefore ? "Ask before changes" : "Full access"}
                        </span>
                        <ChevronDown
                          className="size-3.5 shrink-0 text-foreground-subtle"
                          aria-hidden="true"
                        />
                      </button>
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Portal>
                      <DropdownMenu.Content
                        align="start"
                        side="top"
                        sideOffset={6}
                        className="z-50 w-80 animate-vulcan-fade-in rounded-lg border border-popover-border bg-menu p-1 text-foreground shadow-md"
                      >
                        <div className="px-2 py-1.5 text-ui-sm text-foreground-subtle">
                          Permissions
                        </div>
                        <DropdownMenu.Item
                          onSelect={() => setAccessMode("ask")}
                          className="relative flex cursor-default items-start gap-2 rounded-md px-2 py-2 pr-8 text-left outline-none data-[highlighted]:bg-menu-hover"
                        >
                          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-icon-blue" />
                          <span className="min-w-0 flex-1">
                            <span className="block text-ui-base text-foreground">
                              Ask before changes
                            </span>
                            <span className="mt-0.5 block text-ui-xs leading-4 text-foreground-subtle">
                              Every file edit, command and network request waits for your
                              approval.
                            </span>
                          </span>
                          {askBefore ? (
                            <Check className="absolute right-2 top-2.5 size-4 text-foreground-subtle" />
                          ) : null}
                        </DropdownMenu.Item>
                        <DropdownMenu.Item
                          onSelect={() => setAccessMode("full")}
                          className="relative flex cursor-default items-start gap-2 rounded-md px-2 py-2 pr-8 text-left outline-none data-[highlighted]:bg-menu-hover"
                        >
                          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning" />
                          <span className="min-w-0 flex-1">
                            <span className="block text-ui-base text-foreground">Full access</span>
                            <span className="mt-0.5 block text-ui-xs leading-4 text-foreground-subtle">
                              Vulcan answers the engine&apos;s permission requests automatically.
                              Only use this in a folder you trust.
                            </span>
                          </span>
                          {!askBefore ? (
                            <Check className="absolute right-2 top-2.5 size-4 text-foreground-subtle" />
                          ) : null}
                        </DropdownMenu.Item>
                      </DropdownMenu.Content>
                    </DropdownMenu.Portal>
                  </DropdownMenu.Root>

                  {primaryAgents.length > 0 ? (
                    <DropdownMenu.Root>
                      <DropdownMenu.Trigger asChild>
                        <button
                          type="button"
                          aria-label={`Change agent (current: ${activeAgentLabel})`}
                          title="Change agent"
                          className="group/agent flex h-7 min-w-0 shrink items-center gap-1 rounded-lg px-2 text-ui-base text-foreground transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused data-[state=open]:bg-hover"
                        >
                          <Bot
                            className="size-4 shrink-0 text-foreground-subtle"
                            aria-hidden="true"
                          />
                          <span className="hidden max-w-40 truncate @min-[26rem]/composer:inline">
                            {activeAgentLabel}
                          </span>
                          <ChevronDown
                            className="size-3.5 shrink-0 text-foreground-subtle"
                            aria-hidden="true"
                          />
                        </button>
                      </DropdownMenu.Trigger>
                      <DropdownMenu.Portal>
                        <DropdownMenu.Content
                          align="start"
                          side="top"
                          sideOffset={6}
                          className="z-50 max-h-72 w-64 animate-vulcan-fade-in overflow-y-auto rounded-lg border border-popover-border bg-menu p-1 text-foreground shadow-md"
                        >
                          <div className="px-2 py-1.5 text-ui-sm text-foreground-subtle">
                            Agent
                          </div>
                          {primaryAgents.map((agent) => {
                            const active = agent.id === task.agent
                            return (
                              <DropdownMenu.Item
                                key={agent.id}
                                onSelect={() => void setAgent(agent.id)}
                                className="relative flex cursor-default items-start gap-2 rounded-md px-2 py-2 pr-8 text-left outline-none data-[highlighted]:bg-menu-hover"
                              >
                                <Bot
                                  className="mt-0.5 size-4 shrink-0 text-foreground-subtle"
                                  aria-hidden="true"
                                />
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-ui-base text-foreground">
                                    {agent.name}
                                  </span>
                                  {agent.description ? (
                                    <span className="mt-0.5 line-clamp-2 block text-ui-xs leading-4 text-foreground-subtle">
                                      {agent.description}
                                    </span>
                                  ) : null}
                                </span>
                                {active ? (
                                  <Check
                                    className="absolute right-2 top-2.5 size-4 text-foreground-subtle"
                                    aria-hidden="true"
                                  />
                                ) : null}
                              </DropdownMenu.Item>
                            )
                          })}
                        </DropdownMenu.Content>
                      </DropdownMenu.Portal>
                    </DropdownMenu.Root>
                  ) : null}

                  {showDelivery ? (
                    <div
                      role="group"
                      aria-label="Message delivery"
                      className="flex h-7 shrink-0 items-center rounded-lg border border-border bg-surface p-0.5"
                    >
                      <button
                        type="button"
                        aria-pressed={delivery === "steer"}
                        onClick={() => setDelivery("steer")}
                        title="Steer interrupts and redirects the current run"
                        className={cn(
                          "inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-ui-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
                          delivery === "steer"
                            ? "bg-surface-hover text-foreground"
                            : "text-foreground-subtle hover:text-foreground",
                        )}
                      >
                        <ArrowUp className="size-3" aria-hidden="true" />
                        Steer
                      </button>
                      <button
                        type="button"
                        aria-pressed={delivery === "queue"}
                        onClick={() => setDelivery("queue")}
                        title="Queue waits for the current run to finish"
                        className={cn(
                          "inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-ui-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
                          delivery === "queue"
                            ? "bg-surface-hover text-foreground"
                            : "text-foreground-subtle hover:text-foreground",
                        )}
                      >
                        <Clock className="size-3" aria-hidden="true" />
                        Queue
                      </button>
                    </div>
                  ) : null}
                </div>

                <div className="ml-auto flex shrink-0 items-center justify-end gap-1.5">
                  <ModelPicker compact />

                  {showStop ? (
                    <Tooltip content="Stop">
                      <button
                        type="button"
                        aria-label="Stop this run"
                        onClick={() => stopTask(task.id)}
                        className="grid size-7 place-items-center rounded-full bg-secondary text-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
                      >
                        <Square className="size-4 fill-current" />
                      </button>
                    </Tooltip>
                  ) : (
                    <button
                      type="submit"
                      aria-label="Send message"
                      disabled={!value.trim()}
                      className="grid size-7 place-items-center rounded-full bg-brand text-foreground-inverse transition-colors hover:bg-brand/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused disabled:cursor-default disabled:bg-tag disabled:text-foreground-subtlest"
                    >
                      <ArrowUp className="size-4" strokeWidth={2.2} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
