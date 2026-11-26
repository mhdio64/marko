import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  readFileContent,
  saveFileAtomic,
  listDirectoryFiles,
  getCliArgs,
  openFileDialog,
  openFolderDialog,
  saveFileDialog,
} from "./fileService";
import * as tauriCore from "@tauri-apps/api/core";
import * as tauriDialog from "@tauri-apps/plugin-dialog";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

vi.mock("@tauri-apps/plugin-dialog", () => ({
  open: vi.fn(),
  save: vi.fn(),
}));

describe("fileService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("readFileContent", () => {
    it("calls read_file_content IPC with path", async () => {
      vi.mocked(tauriCore.invoke).mockResolvedValueOnce("# Test Content");
      const result = await readFileContent("test.md");
      expect(tauriCore.invoke).toHaveBeenCalledWith("read_file_content", {
        path: "test.md",
      });
      expect(result).toBe("# Test Content");
    });
  });

  describe("saveFileAtomic", () => {
    it("calls save_file_atomic IPC with path and content", async () => {
      vi.mocked(tauriCore.invoke).mockResolvedValueOnce(undefined);
      await saveFileAtomic("test.md", "# New Content");
      expect(tauriCore.invoke).toHaveBeenCalledWith("save_file_atomic", {
        path: "test.md",
        content: "# New Content",
      });
    });

    it("propagates error when IPC fails", async () => {
      vi.mocked(tauriCore.invoke).mockRejectedValueOnce(
        "Failed to save file: Parent directory does not exist"
      );
      await expect(
        saveFileAtomic("invalid/dir/test.md", "content")
      ).rejects.toThrow("Failed to save file: Parent directory does not exist");
    });
  });

  describe("listDirectoryFiles", () => {
    it("calls list_directory_files IPC with path and returns files", async () => {
      const mockFiles = ["/docs/note1.md", "/docs/note2.markdown"];
      vi.mocked(tauriCore.invoke).mockResolvedValueOnce(mockFiles);

      const files = await listDirectoryFiles("/docs");
      expect(tauriCore.invoke).toHaveBeenCalledWith("list_directory_files", {
        path: "/docs",
      });
      expect(files).toEqual(mockFiles);
    });

    it("throws an error when list_directory_files rejects", async () => {
      vi.mocked(tauriCore.invoke).mockRejectedValueOnce(
        "Directory '/missing' does not exist"
      );

      await expect(listDirectoryFiles("/missing")).rejects.toThrow(
        "Directory '/missing' does not exist"
      );
    });
  });

  describe("getCliArgs", () => {
    it("returns CLI args from get_cli_args IPC", async () => {
      vi.mocked(tauriCore.invoke).mockResolvedValueOnce(["file.md"]);
      const args = await getCliArgs();
      expect(tauriCore.invoke).toHaveBeenCalledWith("get_cli_args");
      expect(args).toEqual(["file.md"]);
    });

    it("returns empty array if get_cli_args rejects", async () => {
      vi.mocked(tauriCore.invoke).mockRejectedValueOnce(new Error("IPC failed"));
      const args = await getCliArgs();
      expect(args).toEqual([]);
    });
  });

  describe("openFileDialog", () => {
    it("opens native file dialog with default markdown filters and returns chosen file path", async () => {
      vi.mocked(tauriDialog.open).mockResolvedValueOnce("/path/to/notes.md");
      const result = await openFileDialog();

      expect(tauriDialog.open).toHaveBeenCalledWith({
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
      expect(result).toBe("/path/to/notes.md");
    });

    it("returns null if user cancels the file dialog", async () => {
      vi.mocked(tauriDialog.open).mockResolvedValueOnce(null);
      const result = await openFileDialog();
      expect(result).toBeNull();
    });

    it("returns null gracefully if dialog throws an error", async () => {
      vi.mocked(tauriDialog.open).mockRejectedValueOnce(new Error("Native dialog error"));
      const result = await openFileDialog();
      expect(result).toBeNull();
    });
  });

  describe("openFolderDialog", () => {
    it("opens native folder dialog with directory: true and returns chosen directory", async () => {
      vi.mocked(tauriDialog.open).mockResolvedValueOnce("/path/to/workspace");
      const result = await openFolderDialog();

      expect(tauriDialog.open).toHaveBeenCalledWith({
        directory: true,
        multiple: false,
      });
      expect(result).toBe("/path/to/workspace");
    });

    it("returns first item if returned as array", async () => {
      vi.mocked(tauriDialog.open).mockResolvedValueOnce(["/path/to/folder"]);
      const result = await openFolderDialog();
      expect(result).toBe("/path/to/folder");
    });

    it("returns null if cancelled or if dialog throws", async () => {
      vi.mocked(tauriDialog.open).mockResolvedValueOnce(null);
      const result = await openFolderDialog();
      expect(result).toBeNull();

      vi.mocked(tauriDialog.open).mockRejectedValueOnce(new Error("Cancelled"));
      const result2 = await openFolderDialog();
      expect(result2).toBeNull();
    });
  });

  describe("saveFileDialog", () => {
    it("opens native save dialog with default title and markdown filters", async () => {
      vi.mocked(tauriDialog.save).mockResolvedValueOnce("/path/to/saved.md");
      const result = await saveFileDialog({ defaultPath: "Untitled 1.md" });

      expect(tauriDialog.save).toHaveBeenCalledWith({
        defaultPath: "Untitled 1.md",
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
      expect(result).toBe("/path/to/saved.md");
    });

    it("returns null if save dialog is cancelled or throws", async () => {
      vi.mocked(tauriDialog.save).mockResolvedValueOnce(null);
      const res1 = await saveFileDialog();
      expect(res1).toBeNull();

      vi.mocked(tauriDialog.save).mockRejectedValueOnce(new Error("Save dialog failed"));
      const res2 = await saveFileDialog();
      expect(res2).toBeNull();
    });
  });
});
