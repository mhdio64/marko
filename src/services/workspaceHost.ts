import { invoke } from "@tauri-apps/api/core";
import {
  open as tauriDialogOpen,
  save as tauriDialogSave,
  message as tauriMessage,
} from "@tauri-apps/plugin-dialog";

export interface WorkspaceHost {
  readFile(path: string): Promise<string>;
  saveFileAtomic(path: string, content: string): Promise<void>;
  openFileDialog(): Promise<string | null>;
  saveFileDialog(defaultTitle?: string): Promise<string | null>;
  openFolderDialog(): Promise<string | null>;
  listDirectoryFiles(path: string): Promise<string[]>;
  getCliArgs(): Promise<string[]>;
  promptSaveBeforeClose(title: string): Promise<"save" | "dont-save" | "cancel">;
  getRecentFiles(): string[];
  saveRecentFiles(files: string[]): void;
}

export const RECENT_FILES_STORAGE_KEY = "marko:recent-files";
const MAX_RECENT_FILES = 20;

/**
 * In-memory workspace host adapter for unit and integration testing without disk I/O.
 */
export class InMemoryWorkspaceHost implements WorkspaceHost {
  public files: Map<string, string>;
  public recentFiles: string[] = [];
  public nextFileDialogResult: string | null = null;
  public nextSaveDialogResult: string | null = null;
  public nextFolderDialogResult: string | null = null;
  public nextCliArgsResult: string[] = [];
  public nextListDirectoryResult: string[] | null = null;
  public nextListDirectoryError: string | null = null;
  public nextPromptResult: "save" | "dont-save" | "cancel" = "save";
  public saveFileAtomicErrors: Map<string, string> = new Map();

  constructor(initialFiles: Record<string, string> = {}) {
    this.files = new Map(Object.entries(initialFiles));
  }

  async readFile(path: string): Promise<string> {
    if (!this.files.has(path)) {
      throw new Error(`File not found: ${path}`);
    }
    return this.files.get(path)!;
  }

  async saveFileAtomic(path: string, content: string): Promise<void> {
    if (this.saveFileAtomicErrors.has(path)) {
      throw new Error(this.saveFileAtomicErrors.get(path)!);
    }
    this.files.set(path, content);
  }

  async openFileDialog(): Promise<string | null> {
    const res = this.nextFileDialogResult;
    this.nextFileDialogResult = null;
    return res;
  }

  async saveFileDialog(_defaultTitle?: string): Promise<string | null> {
    const res = this.nextSaveDialogResult;
    this.nextSaveDialogResult = null;
    return res;
  }

  async openFolderDialog(): Promise<string | null> {
    const res = this.nextFolderDialogResult;
    this.nextFolderDialogResult = null;
    return res;
  }

  async listDirectoryFiles(path: string): Promise<string[]> {
    if (this.nextListDirectoryError) {
      const err = this.nextListDirectoryError;
      this.nextListDirectoryError = null;
      throw new Error(err);
    }
    if (this.nextListDirectoryResult !== null) {
      const res = this.nextListDirectoryResult;
      this.nextListDirectoryResult = null;
      return res;
    }
    const normalizedDir = path.replace(/\\/g, "/").replace(/\/+$/, "");
    const matched: string[] = [];
    for (const filePath of this.files.keys()) {
      const normalizedPath = filePath.replace(/\\/g, "/");
      const isMd = normalizedPath.endsWith(".md") || normalizedPath.endsWith(".markdown");
      if (isMd && (normalizedDir === "" || normalizedPath.startsWith(normalizedDir + "/"))) {
        matched.push(filePath);
      }
    }
    return matched;
  }

  async getCliArgs(): Promise<string[]> {
    return [...this.nextCliArgsResult];
  }

  async promptSaveBeforeClose(_title: string): Promise<"save" | "dont-save" | "cancel"> {
    return this.nextPromptResult;
  }

  getRecentFiles(): string[] {
    return [...this.recentFiles];
  }

  saveRecentFiles(files: string[]): void {
    this.recentFiles = [...files].slice(0, MAX_RECENT_FILES);
  }
}

/**
 * Production Tauri workspace host adapter bridging to native Tauri commands and OS storage.
 */
export class TauriWorkspaceHost implements WorkspaceHost {
  async readFile(path: string): Promise<string> {
    return invoke<string>("read_file_content", { path });
  }

  async saveFileAtomic(path: string, content: string): Promise<void> {
    try {
      await invoke<void>("save_file_atomic", { path, content });
    } catch (error) {
      if (typeof error === "string") {
        throw new Error(error);
      }
      throw error;
    }
  }

  async openFileDialog(): Promise<string | null> {
    try {
      const selected = await tauriDialogOpen({
        multiple: false,
        directory: false,
        filters: [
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
      if (Array.isArray(selected)) {
        return selected[0] || null;
      }
      return selected;
    } catch (error) {
      console.warn("openFileDialog failed:", error);
      return null;
    }
  }

  async saveFileDialog(defaultTitle?: string): Promise<string | null> {
    const defaultPath = defaultTitle
      ? defaultTitle.endsWith(".md") || defaultTitle.endsWith(".markdown")
        ? defaultTitle
        : `${defaultTitle}.md`
      : undefined;
    try {
      const selected = await tauriDialogSave({
        defaultPath,
        title: "Save Markdown Document",
        filters: [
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

  async openFolderDialog(): Promise<string | null> {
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

  async listDirectoryFiles(path: string): Promise<string[]> {
    try {
      return await invoke<string[]>("list_directory_files", { path });
    } catch (error) {
      if (typeof error === "string") {
        throw new Error(error);
      }
      if (
        error instanceof TypeError &&
        (error.message.includes("invoke") || error.message.includes("__TAURI_INTERNALS__"))
      ) {
        throw new Error("Folder scanning is available only in the desktop application.");
      }
      throw error;
    }
  }

  async getCliArgs(): Promise<string[]> {
    try {
      return await invoke<string[]>("get_cli_args");
    } catch {
      return [];
    }
  }

  async promptSaveBeforeClose(title: string): Promise<"save" | "dont-save" | "cancel"> {
    try {
      const res = await tauriMessage(
        `Do you want to save the changes you made to "${title}"?`,
        {
          title: "Marko",
          kind: "warning",
          buttons: {
            yes: "Save",
            no: "Don't Save",
            cancel: "Cancel",
          },
        }
      );
      if (res === "Yes") return "save";
      if (res === "No") return "dont-save";
      return "cancel";
    } catch {
      return "cancel";
    }
  }

  getRecentFiles(): string[] {
    if (typeof localStorage === "undefined") return [];
    try {
      const stored = localStorage.getItem(RECENT_FILES_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  saveRecentFiles(files: string[]): void {
    if (typeof localStorage === "undefined") return;
    try {
      const trimmed = files.slice(0, MAX_RECENT_FILES);
      localStorage.setItem(RECENT_FILES_STORAGE_KEY, JSON.stringify(trimmed));
    } catch (err) {
      console.error("Failed to save recent files to localStorage", err);
    }
  }
}
