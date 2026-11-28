import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  InMemoryWorkspaceHost,
  TauriWorkspaceHost,
  WorkspaceHost,
} from "./workspaceHost";
import * as tauriCore from "@tauri-apps/api/core";
import * as tauriDialog from "@tauri-apps/plugin-dialog";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

vi.mock("@tauri-apps/plugin-dialog", () => ({
  open: vi.fn(),
  save: vi.fn(),
  message: vi.fn(),
}));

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
    expect(await host.promptSaveBeforeClose("Untitled 1")).toBe("save");

    host.nextPromptResult = "dont-save";
    expect(await host.promptSaveBeforeClose("Untitled 1")).toBe("dont-save");

    host.nextPromptResult = "cancel";
    expect(await host.promptSaveBeforeClose("Untitled 1")).toBe("cancel");
  });

  it("simulates folder browsing and directory scanning dynamically from in-memory files", async () => {
    const host = new InMemoryWorkspaceHost({
      "/workspace/project/readme.md": "# Readme",
      "/workspace/project/notes.markdown": "# Notes",
      "/workspace/project/image.png": "binary",
      "/other/doc.md": "# Other",
    });

    // Default openFolderDialog
    expect(await host.openFolderDialog()).toBeNull();
    host.nextFolderDialogResult = "/workspace/project";
    expect(await host.openFolderDialog()).toBe("/workspace/project");
    expect(await host.openFolderDialog()).toBeNull();

    // Dynamic scanning
    const files = await host.listDirectoryFiles("/workspace/project");
    expect(files).toContain("/workspace/project/readme.md");
    expect(files).toContain("/workspace/project/notes.markdown");
    expect(files).not.toContain("/workspace/project/image.png");
    expect(files).not.toContain("/other/doc.md");

    // Manual list directory override
    host.nextListDirectoryResult = ["/custom/override.md"];
    expect(await host.listDirectoryFiles("/any")).toEqual(["/custom/override.md"]);
    expect(await host.listDirectoryFiles("/workspace/project")).toHaveLength(2);

    // List directory error simulation
    host.nextListDirectoryError = "Directory not found";
    await expect(host.listDirectoryFiles("/bad")).rejects.toThrow("Directory not found");
  });

  it("simulates CLI arguments retrieval", async () => {
    const host = new InMemoryWorkspaceHost();
    expect(await host.getCliArgs()).toEqual([]);

    host.nextCliArgsResult = ["--debug", "/path/to/file.md"];
    expect(await host.getCliArgs()).toEqual(["--debug", "/path/to/file.md"]);
  });
});

describe("TauriWorkspaceHost Production Adapter", () => {
  let host: TauriWorkspaceHost;

  beforeEach(() => {
    vi.clearAllMocks();
    host = new TauriWorkspaceHost();
  });

  it("delegates readFile to read_file_content IPC", async () => {
    vi.mocked(tauriCore.invoke).mockResolvedValueOnce("# Native File");
    const content = await host.readFile("/path/test.md");
    expect(tauriCore.invoke).toHaveBeenCalledWith("read_file_content", { path: "/path/test.md" });
    expect(content).toBe("# Native File");
  });

  it("delegates saveFileAtomic to save_file_atomic IPC", async () => {
    vi.mocked(tauriCore.invoke).mockResolvedValueOnce(undefined);
    await host.saveFileAtomic("/path/test.md", "# Saved");
    expect(tauriCore.invoke).toHaveBeenCalledWith("save_file_atomic", {
      path: "/path/test.md",
      content: "# Saved",
    });
  });

  it("delegates listDirectoryFiles to list_directory_files IPC", async () => {
    vi.mocked(tauriCore.invoke).mockResolvedValueOnce(["/path/a.md", "/path/b.md"]);
    const files = await host.listDirectoryFiles("/path");
    expect(tauriCore.invoke).toHaveBeenCalledWith("list_directory_files", { path: "/path" });
    expect(files).toEqual(["/path/a.md", "/path/b.md"]);
  });

  it("delegates getCliArgs to get_cli_args IPC", async () => {
    vi.mocked(tauriCore.invoke).mockResolvedValueOnce(["doc.md"]);
    const args = await host.getCliArgs();
    expect(tauriCore.invoke).toHaveBeenCalledWith("get_cli_args");
    expect(args).toEqual(["doc.md"]);
  });

  it("delegates openFolderDialog to native dialog open with directory flag", async () => {
    vi.mocked(tauriDialog.open).mockResolvedValueOnce("/chosen/folder");
    const folder = await host.openFolderDialog();
    expect(tauriDialog.open).toHaveBeenCalledWith({ directory: true, multiple: false });
    expect(folder).toBe("/chosen/folder");
  });

  it("delegates openFileDialog to native dialog open with markdown filters", async () => {
    vi.mocked(tauriDialog.open).mockResolvedValueOnce("/chosen/file.md");
    const file = await host.openFileDialog();
    expect(tauriDialog.open).toHaveBeenCalledWith(
      expect.objectContaining({ directory: false, multiple: false })
    );
    expect(file).toBe("/chosen/file.md");
  });

  it("delegates saveFileDialog to native dialog save", async () => {
    vi.mocked(tauriDialog.save).mockResolvedValueOnce("/dest/new.md");
    const path = await host.saveFileDialog("Document");
    expect(tauriDialog.save).toHaveBeenCalledWith(
      expect.objectContaining({ defaultPath: "Document.md" })
    );
    expect(path).toBe("/dest/new.md");
  });
});
