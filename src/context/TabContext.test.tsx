import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import React from "react";
import { TabProvider, useTabs } from "./TabContext";
import * as fileService from "../services/fileService";

vi.mock("../services/fileService", () => ({
  readFileContent: vi.fn(),
  saveFileAtomic: vi.fn(),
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

  it("closes clean tab immediately without confirmation prompt", () => {
    const confirmSpy = vi.spyOn(window, "confirm");
    const { result } = renderHook(() => useTabs(), { wrapper });

    act(() => {
      result.current.createUntitledTab();
    });

    const tabToClose = result.current.tabs[0].id;
    act(() => {
      const closed = result.current.closeTab(tabToClose);
      expect(closed).toBe(true);
    });

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(result.current.tabs.find((t) => t.id === tabToClose)).toBeUndefined();
  });

  it("prompts before closing dirty tab and cancels if prompt rejected", () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    const { result } = renderHook(() => useTabs(), { wrapper });
    const tabId = result.current.tabs[0].id;

    act(() => {
      result.current.updateTabContent(tabId, "dirty content");
    });

    let closed = false;
    act(() => {
      closed = result.current.closeTab(tabId);
    });

    expect(confirmSpy).toHaveBeenCalled();
    expect(closed).toBe(false);
    expect(result.current.tabs.find((t) => t.id === tabId)).toBeDefined();
    confirmSpy.mockRestore();
  });

  it("closes dirty tab when prompt is confirmed and leaves tabs empty if last tab closed", () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    const { result } = renderHook(() => useTabs(), { wrapper });
    const tabId = result.current.tabs[0].id;

    act(() => {
      result.current.updateTabContent(tabId, "dirty content");
    });

    let closed = false;
    act(() => {
      closed = result.current.closeTab(tabId);
    });

    expect(confirmSpy).toHaveBeenCalled();
    expect(closed).toBe(true);
    expect(result.current.tabs).toHaveLength(0);
    expect(result.current.activeTabId).toBeNull();
    expect(result.current.activeTab).toBeNull();
    confirmSpy.mockRestore();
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
