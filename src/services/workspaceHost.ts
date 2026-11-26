import {
  readFileContent,
  saveFileAtomic,
  openFileDialog as tauriOpenFileDialog,
} from "./fileService";

export interface WorkspaceHost {
  readFile(path: string): Promise<string>;
  saveFileAtomic(path: string, content: string): Promise<void>;
  openFileDialog(): Promise<string | null>;
  confirmDiscard(title: string): Promise<boolean>;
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
  public confirmDiscardResponse: boolean = true;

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
    this.files.set(path, content);
  }

  async openFileDialog(): Promise<string | null> {
    const res = this.nextFileDialogResult;
    this.nextFileDialogResult = null;
    return res;
  }

  async confirmDiscard(_title: string): Promise<boolean> {
    return this.confirmDiscardResponse;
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

  async confirmDiscard(title: string): Promise<boolean> {
    if (typeof window !== "undefined" && typeof window.confirm === "function") {
      return window.confirm(`Save changes to "${title}" before closing?`);
    }
    return true;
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
