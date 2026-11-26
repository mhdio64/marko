import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import React from "react";
import { TabProvider, useTabs } from "./TabContext";
import * as fileService from "../services/fileService";
import { InMemoryWorkspaceHost } from "../services/workspaceHost";

vi.mock("../services/fileService", () => ({
  readFileContent: vi.fn(),
  saveFileAtomic: vi.fn(),
  saveFileDialog: vi.fn(),
  listDirectoryFiles: vi.fn(),
  getCliArgs: vi.fn(),
}));

const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <TabProvider>{children}</TabProvider>
);

describe("TabContext", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("initializes with an untitled tab", () => {
    const { result } = renderHook(() => useTabs(), { wrapper });
    expect(result.current.tabs).toHaveLength(1);
    expect(result.current.tabs[0].title).toBe("Untitled 1");
    expect(result.current.tabs[0].isDirty).toBe(false);
    expect(result.current.activeTabId).toBe(result.current.tabs[0].id);
  });

  it("creates a new untitled tab", () => {
    const { result } = renderHook(() => useTabs(), { wrapper });

    act(() => {
      result.current.createUntitledTab();
    });

    expect(result.current.tabs).toHaveLength(2);
    expect(result.current.tabs[1].title).toBe("Untitled 2");
    expect(result.current.activeTabId).toBe(result.current.tabs[1].id);
  });

  it("opens a file and tracks it in tabs and recentFiles", async () => {
    vi.mocked(fileService.readFileContent).mockResolvedValueOnce("# File 1 Content");

    const { result } = renderHook(() => useTabs(), { wrapper });

    await act(async () => {
      await result.current.openTab("/workspace/docs/guide.md");
    });

    expect(fileService.readFileContent).toHaveBeenCalledWith("/workspace/docs/guide.md");
    const openedTab = result.current.tabs.find((t) => t.filePath === "/workspace/docs/guide.md");
    expect(openedTab).toBeDefined();
    expect(openedTab?.title).toBe("guide.md");
    expect(openedTab?.content).toBe("# File 1 Content");
    expect(openedTab?.isDirty).toBe(false);
    expect(result.current.activeTabId).toBe(openedTab?.id);

    // Recent files should include the opened path
    expect(result.current.recentFiles).toContain("/workspace/docs/guide.md");
    const stored = JSON.parse(localStorage.getItem("marko:recent-files") || "[]");
    expect(stored).toContain("/workspace/docs/guide.md");
  });

  it("switches to existing tab if already opened rather than duplicating", async () => {
    vi.mocked(fileService.readFileContent).mockResolvedValueOnce("# Hello");

    const { result } = renderHook(() => useTabs(), { wrapper });

    let firstTabId = "";
    await act(async () => {
      firstTabId = await result.current.openTab("/docs/readme.md");
    });

    act(() => {
      result.current.createUntitledTab();
    });
    expect(result.current.activeTabId).not.toBe(firstTabId);

    // Open readme.md again
    await act(async () => {
      const secondCallId = await result.current.openTab("/docs/readme.md");
      expect(secondCallId).toBe(firstTabId);
    });

    // Should switch to first tab without creating a duplicate
    expect(result.current.activeTabId).toBe(firstTabId);
    const matches = result.current.tabs.filter((t) => t.filePath === "/docs/readme.md");
    expect(matches).toHaveLength(1);
  });

  it("switches active tab when switchTab is called", () => {
    const { result } = renderHook(() => useTabs(), { wrapper });

    act(() => {
      result.current.createUntitledTab();
    });

    const firstTabId = result.current.tabs[0].id;
    const secondTabId = result.current.tabs[1].id;
    expect(result.current.activeTabId).toBe(secondTabId);

    act(() => {
      result.current.switchTab(firstTabId);
    });
    expect(result.current.activeTabId).toBe(firstTabId);
  });

  it("tracks dirty state when content changes and clears when content restored", () => {
    const { result } = renderHook(() => useTabs(), { wrapper });
    const tabId = result.current.tabs[0].id;

    act(() => {
      result.current.updateTabContent(tabId, "# Modified Content");
    });

    expect(result.current.tabs[0].isDirty).toBe(true);
    expect(result.current.tabs[0].content).toBe("# Modified Content");

    // Restoring to original content clears dirty state
    act(() => {
      result.current.updateTabContent(tabId, "");
    });
    expect(result.current.tabs[0].isDirty).toBe(false);
  });

  it("saves tab content and resets isDirty", async () => {
    vi.mocked(fileService.readFileContent).mockResolvedValueOnce("# Initial Content");
    vi.mocked(fileService.saveFileAtomic).mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useTabs(), { wrapper });

    let tabId = "";
    await act(async () => {
      tabId = await result.current.openTab("/path/note.md");
    });

    act(() => {
      result.current.updateTabContent(tabId, "# Updated Note Content");
    });
    expect(result.current.activeTab?.isDirty).toBe(true);

    await act(async () => {
      await result.current.saveTab(tabId);
    });

    expect(fileService.saveFileAtomic).toHaveBeenCalledWith("/path/note.md", "# Updated Note Content");
    expect(result.current.activeTab?.isDirty).toBe(false);
  });

  it("closes clean tab immediately without confirmation prompt", async () => {
    const host = new InMemoryWorkspaceHost();
    const promptSpy = vi.spyOn(host, "promptSaveBeforeClose");
    const customWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <TabProvider host={host}>{children}</TabProvider>
    );

    const { result } = renderHook(() => useTabs(), { wrapper: customWrapper });

    act(() => {
      result.current.createUntitledTab();
    });

    const tabToClose = result.current.tabs[0].id;
    let closed = false;
    await act(async () => {
      closed = await result.current.closeTab(tabToClose);
    });

    expect(closed).toBe(true);
    expect(promptSpy).not.toHaveBeenCalled();
    expect(result.current.tabs.find((t) => t.id === tabToClose)).toBeUndefined();
  });

  it("prompts before closing dirty tab and keeps tab open if Cancel is selected", async () => {
    const host = new InMemoryWorkspaceHost();
    host.nextPromptResult = "cancel";
    const promptSpy = vi.spyOn(host, "promptSaveBeforeClose");

    const customWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <TabProvider host={host}>{children}</TabProvider>
    );

    const { result } = renderHook(() => useTabs(), { wrapper: customWrapper });
    const tabId = result.current.tabs[0].id;

    act(() => {
      result.current.updateTabContent(tabId, "dirty content");
    });

    let closed = true;
    await act(async () => {
      closed = await result.current.closeTab(tabId);
    });

    expect(promptSpy).toHaveBeenCalledWith("Untitled 1");
    expect(closed).toBe(false);
    expect(result.current.tabs.find((t) => t.id === tabId)).toBeDefined();
    expect(result.current.tabs[0].content).toBe("dirty content");
  });

  it("closes dirty tab without saving when Don't Save is selected", async () => {
    const host = new InMemoryWorkspaceHost();
    host.nextPromptResult = "dont-save";
    const saveSpy = vi.spyOn(host, "saveFileAtomic");

    const customWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <TabProvider host={host}>{children}</TabProvider>
    );

    const { result } = renderHook(() => useTabs(), { wrapper: customWrapper });
    const tabId = result.current.tabs[0].id;

    act(() => {
      result.current.updateTabContent(tabId, "dirty content to discard");
    });

    let closed = false;
    await act(async () => {
      closed = await result.current.closeTab(tabId);
    });

    expect(closed).toBe(true);
    expect(saveSpy).not.toHaveBeenCalled();
    expect(result.current.tabs).toHaveLength(0);
  });

  it("prompts Save on dirty untitled tab, keeps tab open if Save As dialog is cancelled", async () => {
    const host = new InMemoryWorkspaceHost();
    host.nextPromptResult = "save";
    host.nextSaveDialogResult = null; // user cancels save file dialog
    const saveDialogSpy = vi.spyOn(host, "saveFileDialog");

    const customWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <TabProvider host={host}>{children}</TabProvider>
    );

    const { result } = renderHook(() => useTabs(), { wrapper: customWrapper });
    const tabId = result.current.tabs[0].id;

    act(() => {
      result.current.updateTabContent(tabId, "untitled notes");
    });

    let closed = true;
    await act(async () => {
      closed = await result.current.closeTab(tabId);
    });

    expect(saveDialogSpy).toHaveBeenCalledWith("Untitled 1");
    expect(closed).toBe(false);
    expect(result.current.tabs.find((t) => t.id === tabId)).toBeDefined();
    expect(result.current.tabs[0].isDirty).toBe(true);
  });

  it("prompts Save on dirty untitled tab, saves atomically and closes tab when path is selected", async () => {
    const host = new InMemoryWorkspaceHost();
    host.nextPromptResult = "save";
    host.nextSaveDialogResult = "/workspace/my-new-note.md";
    const saveSpy = vi.spyOn(host, "saveFileAtomic");

    const customWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <TabProvider host={host}>{children}</TabProvider>
    );

    const { result } = renderHook(() => useTabs(), { wrapper: customWrapper });
    const tabId = result.current.tabs[0].id;

    act(() => {
      result.current.updateTabContent(tabId, "# Fresh notes");
    });

    let closed = false;
    await act(async () => {
      closed = await result.current.closeTab(tabId);
    });

    expect(saveSpy).toHaveBeenCalledWith("/workspace/my-new-note.md", "# Fresh notes");
    expect(closed).toBe(true);
    expect(result.current.tabs).toHaveLength(0);
    expect(host.files.get("/workspace/my-new-note.md")).toBe("# Fresh notes");
    expect(host.getRecentFiles()).toContain("/workspace/my-new-note.md");
  });

  it("prompts Save on dirty untitled tab, keeps tab open with error status if atomic save throws", async () => {
    const host = new InMemoryWorkspaceHost();
    host.nextPromptResult = "save";
    host.nextSaveDialogResult = "/workspace/error-note.md";
    host.saveFileAtomicErrors.set("/workspace/error-note.md", "Permission denied");

    const customWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <TabProvider host={host}>{children}</TabProvider>
    );

    const { result } = renderHook(() => useTabs(), { wrapper: customWrapper });
    const tabId = result.current.tabs[0].id;

    act(() => {
      result.current.updateTabContent(tabId, "content causing write error");
    });

    let closed = true;
    await act(async () => {
      closed = await result.current.closeTab(tabId);
    });

    // Tab must remain open when save fails
    expect(closed).toBe(false);
    const tab = result.current.tabs.find((t) => t.id === tabId);
    expect(tab).toBeDefined();
    expect(tab?.saveStatus).toBe("error");
    expect(tab?.saveError).toBe("Permission denied");
    expect(tab?.isDirty).toBe(true);
  });

  it("prompts Save on dirty existing tab, saves directly to existing path and closes tab", async () => {
    const host = new InMemoryWorkspaceHost({ "/docs/report.md": "original report" });
    host.nextPromptResult = "save";
    const saveSpy = vi.spyOn(host, "saveFileAtomic");
    const saveDialogSpy = vi.spyOn(host, "saveFileDialog");

    const customWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <TabProvider host={host}>{children}</TabProvider>
    );

    const { result } = renderHook(() => useTabs(), { wrapper: customWrapper });

    let docTabId = "";
    await act(async () => {
      docTabId = await result.current.openTab("/docs/report.md");
    });

    act(() => {
      result.current.updateTabContent(docTabId, "updated report content");
    });

    let closed = false;
    await act(async () => {
      closed = await result.current.closeTab(docTabId);
    });

    expect(saveDialogSpy).not.toHaveBeenCalled(); // No Save As dialog for existing file
    expect(saveSpy).toHaveBeenCalledWith("/docs/report.md", "updated report content");
    expect(closed).toBe(true);
    expect(host.files.get("/docs/report.md")).toBe("updated report content");
  });

  it("saveTab on untitled tab triggers saveFileDialog and updates tab title, path, and recentFiles", async () => {
    const host = new InMemoryWorkspaceHost();
    host.nextSaveDialogResult = "/projects/notes/architecture.md";

    const customWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <TabProvider host={host}>{children}</TabProvider>
    );

    const { result } = renderHook(() => useTabs(), { wrapper: customWrapper });
    const tabId = result.current.tabs[0].id;

    act(() => {
      result.current.updateTabContent(tabId, "# Architecture Plan");
    });

    let saved = false;
    await act(async () => {
      saved = await result.current.saveTab(tabId);
    });

    expect(saved).toBe(true);
    const tab = result.current.tabs[0];
    expect(tab.filePath).toBe("/projects/notes/architecture.md");
    expect(tab.title).toBe("architecture.md");
    expect(tab.isDirty).toBe(false);
    expect(tab.saveStatus).toBe("saved");
    expect(host.files.get("/projects/notes/architecture.md")).toBe("# Architecture Plan");
    expect(host.getRecentFiles()).toContain("/projects/notes/architecture.md");
  });

  it("saveTab on untitled tab returns false and leaves tab dirty if dialog is cancelled", async () => {
    const host = new InMemoryWorkspaceHost();
    host.nextSaveDialogResult = null; // user cancelled dialog

    const customWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <TabProvider host={host}>{children}</TabProvider>
    );

    const { result } = renderHook(() => useTabs(), { wrapper: customWrapper });
    const tabId = result.current.tabs[0].id;

    act(() => {
      result.current.updateTabContent(tabId, "# Unsaved Draft");
    });

    let saved = true;
    await act(async () => {
      saved = await result.current.saveTab(tabId);
    });

    expect(saved).toBe(false);
    const tab = result.current.tabs[0];
    expect(tab.filePath).toBeUndefined();
    expect(tab.isDirty).toBe(true);
  });

  it("flushes pending debounced save when switching tabs with InMemoryWorkspaceHost", async () => {
    const { InMemoryWorkspaceHost } = await import("../services/workspaceHost");
    const host = new InMemoryWorkspaceHost({ "/docs/sample.md": "original content" });

    const customWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <TabProvider host={host} autoSaveDebounceMs={1000}>{children}</TabProvider>
    );

    const { result } = renderHook(() => useTabs(), { wrapper: customWrapper });

    let docTabId = "";
    await act(async () => {
      docTabId = await result.current.openTab("/docs/sample.md");
    });

    act(() => {
      result.current.updateTabContent(docTabId, "modified content before switch");
    });

    // Content in memory host is NOT yet updated (debounce timer is 1000ms)
    expect(host.files.get("/docs/sample.md")).toBe("original content");

    // Now switch away or create untitled tab before 1000ms
    await act(async () => {
      result.current.createUntitledTab();
    });

    // Flush on switch must immediately persist to host!
    expect(host.files.get("/docs/sample.md")).toBe("modified content before switch");
    const savedTab = result.current.tabs.find((t) => t.id === docTabId);
    expect(savedTab?.isDirty).toBe(false);
    expect(savedTab?.saveStatus).toBe("saved");
  });
});
