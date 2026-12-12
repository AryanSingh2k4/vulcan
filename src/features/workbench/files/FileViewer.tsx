import { useEffect, useMemo, useState, type ReactNode } from "react"
import { AlertCircle, ChevronRight, FileWarning, LoaderCircle, X } from "lucide-react"
import { Button } from "../../../components/ui/button"
import { readFileBytes, toEngineConnection } from "../../../lib/engine/fs"
import type { EngineConnection } from "../../../lib/engine/types"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"

const MAX_TEXT_BYTES = 512 * 1024
const MAX_IMAGE_BYTES = 32 * 1024 * 1024

const IMAGE_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  bmp: "image/bmp",
  ico: "image/x-icon",
  avif: "image/avif",
}

const TEXT_EXTENSIONS = new Set([
  "txt",
  "text",
  "log",
  "md",
  "mdx",
  "markdown",
  "json",
  "jsonc",
  "json5",
  "yml",
  "yaml",
  "toml",
  "ini",
  "cfg",
  "conf",
  "env",
  "properties",
  "xml",
  "html",
  "htm",
  "css",
  "scss",
  "sass",
  "less",
  "styl",
  "js",
  "jsx",
  "mjs",
  "cjs",
  "ts",
  "tsx",
  "mts",
  "cts",
  "vue",
  "svelte",
  "astro",
  "py",
  "pyi",
  "rb",
  "php",
  "go",
  "rs",
  "java",
  "kt",
  "kts",
  "scala",
  "clj",
  "ex",
  "exs",
  "erl",
  "hrl",
  "hs",
  "lhs",
  "ml",
  "mli",
  "c",
  "h",
  "cc",
  "cpp",
  "cxx",
  "hpp",
  "hh",
  "cs",
  "fs",
  "fsi",
  "fsx",
  "swift",
  "m",
  "mm",
  "dart",
  "lua",
  "pl",
  "pm",
  "r",
  "jl",
  "sql",
  "graphql",
  "gql",
  "proto",
  "sh",
  "bash",
  "zsh",
  "fish",
  "ps1",
  "psm1",
  "bat",
  "cmd",
  "dockerfile",
  "makefile",
  "cmake",
  "gradle",
  "lock",
  "csv",
  "tsv",
  "diff",
  "patch",
  "gitignore",
  "gitattributes",
  "editorconfig",
])

const TEXT_FILENAMES = new Set([
  "dockerfile",
  "makefile",
  "gnumakefile",
  "cmakelists.txt",
  "readme",
  "license",
  "licence",
  "changelog",
  "procfile",
  "gemfile",
  "rakefile",
  "brewfile",
  ".gitignore",
  ".gitattributes",
  ".gitmodules",
  ".editorconfig",
  ".env",
  ".npmrc",
  ".nvmrc",
  ".prettierrc",
  ".eslintrc",
  ".babelrc",
])

type FileViewState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "empty" }
  | { kind: "too-large"; bytes: number }
  | { kind: "text"; text: string; truncated: boolean; bytes: number }
  | { kind: "image"; url: string; bytes: number; mediaType: string }
  | { kind: "binary"; bytes: number }

interface FileViewerProps {
  path: string
  directory?: string
  connection?: EngineConnection | null
  onClose?: () => void
  className?: string
}

function fileNameOf(path: string): string {
  const segments = path.replace(/\\/g, "/").replace(/\/+$/, "").split("/").filter(Boolean)
  return segments[segments.length - 1] ?? path
}

function fileExtension(path: string): string {
  const name = fileNameOf(path).toLowerCase()
  const dot = name.lastIndexOf(".")
  return dot > 0 ? name.slice(dot + 1) : ""
}

function isTextFile(path: string): boolean {
  const name = fileNameOf(path).toLowerCase()
  if (TEXT_FILENAMES.has(name)) return true
  return TEXT_EXTENSIONS.has(fileExtension(path))
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function FileViewer({
  path,
  directory,
  connection,
  onClose,
  className,
}: FileViewerProps) {
  const storeEngine = useVulcanStore((state) => state.engine)
  const storeDirectory = useVulcanStore((state) => {
    const task = state.tasks.find((item) => item.id === state.activeTaskId)
    const workspace = task
      ? state.workspaces.find((item) => item.id === task.workspaceId)
      : undefined
    return task?.directory || workspace?.path || state.workspaces[0]?.path || ""
  })

  const resolvedConnection =
    connection !== undefined ? connection : toEngineConnection(storeEngine)
  const resolvedDirectory = directory ?? storeDirectory
  const baseUrl = resolvedConnection?.baseUrl ?? ""
  const password = resolvedConnection?.password

  const [state, setState] = useState<FileViewState>({ kind: "loading" })

  useEffect(() => {
    if (!baseUrl || !resolvedDirectory || !path) {
      setState({ kind: "error", message: "Connect the engine to view files." })
      return
    }

    const controller = new AbortController()
    let objectUrl: string | null = null
    setState({ kind: "loading" })

    void (async () => {
      try {
        const buffer = await readFileBytes(
          { baseUrl, password },
          resolvedDirectory,
          path,
          controller.signal,
        )
        if (controller.signal.aborted) return

        if (buffer.byteLength === 0) {
          setState({ kind: "empty" })
          return
        }

        const extension = fileExtension(path)
        const mediaType = Object.hasOwn(IMAGE_TYPES, extension)
          ? IMAGE_TYPES[extension]
          : undefined
        if (mediaType) {
          if (buffer.byteLength > MAX_IMAGE_BYTES) {
            setState({ kind: "too-large", bytes: buffer.byteLength })
            return
          }
          objectUrl = URL.createObjectURL(new Blob([buffer], { type: mediaType }))
          setState({
            kind: "image",
            url: objectUrl,
            bytes: buffer.byteLength,
            mediaType,
          })
          return
        }

        if (!isTextFile(path)) {
          setState({ kind: "binary", bytes: buffer.byteLength })
          return
        }

        const truncated = buffer.byteLength > MAX_TEXT_BYTES
        const slice = truncated ? buffer.slice(0, MAX_TEXT_BYTES) : buffer
        const text = new TextDecoder("utf-8").decode(slice)
        setState({ kind: "text", text, truncated, bytes: buffer.byteLength })
      } catch (error) {
        if (controller.signal.aborted) return
        setState({ kind: "error", message: messageOf(error) })
      }
    })()

    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [baseUrl, password, path, resolvedDirectory])

  const segments = path.replace(/\\/g, "/").split("/").filter(Boolean)
  const rootName =
    resolvedDirectory
      .replace(/\\/g, "/")
      .replace(/\/+$/, "")
      .split("/")
      .filter(Boolean)
      .pop() ?? "Workspace"
  const fileName = fileNameOf(path)

  const normalizedText = state.kind === "text" ? state.text.replace(/\r\n?/g, "\n") : ""
  const lineCount =
    state.kind === "text"
      ? normalizedText.length === 0
        ? 0
        : normalizedText.split("\n").length
      : 0
  const lineNumbers = useMemo(
    () =>
      Array.from({ length: lineCount }, (_, index) => index + 1).join("\n"),
    [lineCount],
  )

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <div className="flex h-10 shrink-0 items-center gap-2 border-b border-border px-3">
        <nav
          aria-label="File path"
          title={path}
          className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden text-ui-caption"
        >
          <span className="max-w-40 shrink-0 truncate text-foreground-subtle">{rootName}</span>
          {segments.map((segment, index) => (
            <span key={`${index}-${segment}`} className="flex min-w-0 items-center gap-1">
              <ChevronRight
                aria-hidden="true"
                className="size-3 shrink-0 text-foreground-subtlest"
              />
              <span
                className={cn(
                  "truncate",
                  index === segments.length - 1 ? "text-foreground" : "text-foreground-subtle",
                )}
              >
                {segment}
              </span>
            </span>
          ))}
        </nav>
        {onClose ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Close file"
            title="Close file"
            onClick={onClose}
            className="shrink-0 text-foreground-subtlest hover:bg-surface-hover hover:text-foreground"
          >
            <X aria-hidden="true" className="size-3.5" />
          </Button>
        ) : null}
      </div>

      {state.kind === "loading" ? (
        <FileViewerNotice
          icon={<LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
          title="Loading file"
        />
      ) : state.kind === "error" ? (
        <FileViewerNotice
          icon={<AlertCircle aria-hidden="true" className="size-4" />}
          title="Could not open this file"
          description={state.message}
        />
      ) : state.kind === "empty" ? (
        <FileViewerNotice
          icon={<FileWarning aria-hidden="true" className="size-4" />}
          title="Empty file"
        />
      ) : state.kind === "too-large" ? (
        <FileViewerNotice
          icon={<FileWarning aria-hidden="true" className="size-4" />}
          title="File is too large to preview"
          description={`${formatBytes(state.bytes)} · Preview limit is 32 MB.`}
        />
      ) : state.kind === "binary" ? (
        <FileViewerNotice
          icon={<FileWarning aria-hidden="true" className="size-4" />}
          title="Binary file"
          description={`${formatBytes(state.bytes)} · Preview isn't available.`}
        />
      ) : state.kind === "image" ? (
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-background p-3">
          <img
            src={state.url}
            alt={fileName}
            draggable={false}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          {state.truncated ? (
            <div className="shrink-0 bg-warning/30 px-3 py-1.5 text-ui-xs text-foreground">
              Showing the first 512 KiB of {formatBytes(state.bytes)}.
            </div>
          ) : null}

          <div className="min-h-0 flex-1 overflow-auto">
            <div className="flex min-w-max">
              <pre
                aria-hidden="true"
                className="sticky left-0 z-10 m-0 shrink-0 select-none border-r border-border-subtle bg-panel py-3 pl-3 pr-3 text-right font-mono text-[12px] leading-5 text-foreground-subtlest"
              >
                {lineNumbers}
              </pre>
              <pre className="m-0 py-3 pl-3 pr-6 font-mono text-[12px] leading-5 text-foreground">
                {normalizedText}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function FileViewerNotice({
  icon,
  title,
  description,
}: {
  icon: ReactNode
  title: string
  description?: string
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
      <span className="flex size-9 items-center justify-center rounded-xl border border-border bg-surface text-foreground-subtlest">
        {icon}
      </span>
      <p className="text-ui-base text-foreground-subtle">{title}</p>
      {description ? (
        <p className="max-w-full break-words text-ui-xs leading-relaxed text-foreground-subtlest">
          {description}
        </p>
      ) : null}
    </div>
  )
}
