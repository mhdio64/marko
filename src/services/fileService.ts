import { invoke } from "@tauri-apps/api/core";

/**
 * Reads a UTF-8 file asynchronously from disk via Tauri IPC command.
 * @param path Absolute or relative path to the file.
 * @returns File contents as a string.
 */
export async function readFileContent(path: string): Promise<string> {
  return invoke<string>("read_file_content", { path });
}

/**
 * Saves file content atomically via Tauri IPC command.
 * @param path Absolute or relative path to the file.
 * @param content UTF-8 string content to write.
 */
export async function saveFileAtomic(path: string, content: string): Promise<void> {
  try {
    await invoke<void>("save_file_atomic", { path, content });
  } catch (error) {
    if (typeof error === "string") {
      throw new Error(error);
    }
    throw error;
  }
}
