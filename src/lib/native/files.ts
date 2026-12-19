import { inTauri, invoke } from "../tauri"

/** Reads a UTF-8 text file chosen by the user through a native dialog. */
export async function readTextFile(path: string): Promise<string> {
  if (!inTauri()) throw new Error("File access is only available in the desktop app.")
  return invoke<string>("read_text_file", { path })
}

/** Writes UTF-8 text to a path chosen by the user through a native dialog. */
export async function writeTextFile(path: string, content: string): Promise<void> {
  if (!inTauri()) throw new Error("File access is only available in the desktop app.")
  await invoke<void>("write_text_file", { path, content })
}
