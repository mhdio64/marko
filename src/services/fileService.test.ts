import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileContent, saveFileAtomic } from "./fileService";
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
});
