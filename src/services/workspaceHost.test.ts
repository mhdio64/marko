import { describe, it, expect } from "vitest";
import {
  InMemoryWorkspaceHost,
  WorkspaceHost,
} from "./workspaceHost";

describe("WorkspaceHost Port & InMemoryWorkspaceHost Adapter", () => {
  it("reads, writes, and lists virtual files in memory without disk I/O", async () => {
    const host: WorkspaceHost = new InMemoryWorkspaceHost({
      "doc1.md": "# Doc 1 content",
    });

    expect(await host.readFile("doc1.md")).toBe("# Doc 1 content");

    await host.saveFileAtomic("doc1.md", "# Doc 1 modified");
    expect(await host.readFile("doc1.md")).toBe("# Doc 1 modified");

    await host.saveFileAtomic("doc2.md", "# Doc 2 content");
    expect(await host.readFile("doc2.md")).toBe("# Doc 2 content");
  });

  it("throws clear error when reading nonexistent file", async () => {
    const host = new InMemoryWorkspaceHost();
    await expect(host.readFile("nonexistent.md")).rejects.toThrow("File not found: nonexistent.md");
  });

  it("tracks and persists recent files list", () => {
    const host = new InMemoryWorkspaceHost();
    expect(host.getRecentFiles()).toEqual([]);

    host.saveRecentFiles(["doc1.md", "doc2.md"]);
    expect(host.getRecentFiles()).toEqual(["doc1.md", "doc2.md"]);
  });

  it("allows setting mock file dialog responses", async () => {
    const host = new InMemoryWorkspaceHost();
    expect(await host.openFileDialog()).toBeNull();

    host.nextFileDialogResult = "picked.md";
    expect(await host.openFileDialog()).toBe("picked.md");
    // Resets after single pick
    expect(await host.openFileDialog()).toBeNull();
  });

  it("allows setting mock save file dialog responses", async () => {
    const host = new InMemoryWorkspaceHost();
    expect(await host.saveFileDialog()).toBeNull();

    host.nextSaveDialogResult = "/saved/path/new-doc.md";
    expect(await host.saveFileDialog("Untitled 1")).toBe("/saved/path/new-doc.md");
    // Resets after single pick
    expect(await host.saveFileDialog()).toBeNull();
  });

  it("handles promptSaveBeforeClose with configurable responses", async () => {
    const host = new InMemoryWorkspaceHost();
    // Default response is "save"
    expect(await host.promptSaveBeforeClose("Untitled 1")).toBe("save");

    host.nextPromptResult = "dont-save";
    expect(await host.promptSaveBeforeClose("Untitled 1")).toBe("dont-save");

    host.nextPromptResult = "cancel";
    expect(await host.promptSaveBeforeClose("Untitled 1")).toBe("cancel");
  });
});
