import {
  readFileContent,
  saveFileAtomic,
  openFileDialog as tauriOpenFileDialog,
  saveFileDialog as tauriSaveFileDialog,
} from "./fileService";
import { message as tauriMessage } from "@tauri-apps/plugin-dialog";

export interface WorkspaceHost {
  readFile(path: string): Promise<string>;
  saveFileAtomic(path: string, content: string): Promise<void>;
  openFileDialog(): Promise<string | null>;
  saveFileDialog(defaultTitle?: string): Promise<string | null>;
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
    return readFileContent(path);
  }

  async saveFileAtomic(path: string, content: string): Promise<void> {
    return saveFileAtomic(path, content);
  }

  async openFileDialog(): Promise<string | null> {
    const selected = await tauriOpenFileDialog();
    if (Array.isArray(selected)) {
      return selected[0] || null;
    }
    return selected;
  }

  async saveFileDialog(defaultTitle?: string): Promise<string | null> {
    const defaultPath = defaultTitle
      ? defaultTitle.endsWith(".md") || defaultTitle.endsWith(".markdown")
        ? defaultTitle
        : `${defaultTitle}.md`
      : undefined;
    return tauriSaveFileDialog({ defaultPath });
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
