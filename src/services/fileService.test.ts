import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  readFileContent,
  saveFileAtomic,
  listDirectoryFiles,
  getCliArgs,
} from "./fileService";
import * as tauriCore from "@tauri-apps/api/core";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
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
});
