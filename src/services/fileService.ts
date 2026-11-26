import { invoke } from "@tauri-apps/api/core";
import {
  open as tauriDialogOpen,
  save as tauriDialogSave,
} from "@tauri-apps/plugin-dialog";

export interface FileDialogFilter {
  name: string;
  extensions: string[];
}

export interface OpenFileDialogOptions {
  multiple?: boolean;
  filters?: FileDialogFilter[];
}

export interface SaveFileDialogOptions {
  defaultPath?: string;
  title?: string;
  filters?: FileDialogFilter[];
}

/**
 * Opens the native OS file save dialog to choose destination for Markdown file.
 * @returns Path of chosen file location, or null if cancelled.
 */
export async function saveFileDialog(
  options?: SaveFileDialogOptions
): Promise<string | null> {
  try {
    const selected = await tauriDialogSave({
      defaultPath: options?.defaultPath,
      title: options?.title ?? "Save Markdown Document",
      filters: options?.filters ?? [
        {
          name: "Markdown Files",
          extensions: ["md", "markdown", "txt"],
        },
        {
          name: "All Files",
          extensions: ["*"],
        },
      ],
    });
    return selected;
  } catch (error) {
    console.warn("saveFileDialog failed:", error);
    return null;
  }
}

/**
 * Opens the native OS file picker dialog to select Markdown files.
 * @returns Path of selected file (or files if multiple), or null if cancelled.
 */
export async function openFileDialog(
  options?: OpenFileDialogOptions
): Promise<string | string[] | null> {
  try {
    const selected = await tauriDialogOpen({
      multiple: options?.multiple ?? false,
      directory: false,
      filters: options?.filters ?? [
        {
          name: "Markdown Files",
          extensions: ["md", "markdown", "txt"],
        },
        {
          name: "All Files",
          extensions: ["*"],
        },
      ],
    });
    return selected;
  } catch (error) {
    console.warn("openFileDialog failed:", error);
    return null;
  }
}

/**
 * Opens the native OS folder picker dialog to select a workspace directory.
 * @returns Path of selected directory, or null if cancelled.
 */
export async function openFolderDialog(): Promise<string | null> {
  try {
    const selected = await tauriDialogOpen({
      directory: true,
      multiple: false,
    });
    if (Array.isArray(selected)) {
      return selected[0] || null;
    }
    return selected;
  } catch (error) {
    console.warn("openFolderDialog failed:", error);
    return null;
  }
}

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

/**
 * Scans a directory for markdown files (.md / .markdown) via Tauri IPC command.
 * @param path Absolute or relative path to the directory.
 * @returns Array of file paths found.
 */
export async function listDirectoryFiles(path: string): Promise<string[]> {
  try {
    return await invoke<string[]>("list_directory_files", { path });
  } catch (error) {
    if (typeof error === "string") {
      throw new Error(error);
    }
    throw error;
  }
}

/**
 * Gets command-line arguments passed to the application on startup.
 */
export async function getCliArgs(): Promise<string[]> {
  try {
    return await invoke<string[]>("get_cli_args");
  } catch {
    return [];
  }
}
