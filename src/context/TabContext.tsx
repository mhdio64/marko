import React, { createContext, useContext, useState, useCallback, useMemo } from "react";
import { readFileContent, saveFileAtomic } from "../services/fileService";

export interface Tab {
  id: string;
  filePath?: string;
  title: string;
  content: string;
  isDirty: boolean;
  lastSavedContent?: string;
}

export interface TabContextType {
  tabs: Tab[];
  activeTabId: string | null;
  activeTab: Tab | null;
  recentFiles: string[];
  openTab: (filePath?: string, initialContent?: string) => Promise<string>;
  createUntitledTab: (initialContent?: string) => string;
  closeTab: (tabId: string, force?: boolean) => boolean;
  switchTab: (tabId: string) => void;
  updateTabContent: (tabId: string, content: string) => void;
  saveTab: (tabId: string) => Promise<void>;
  clearRecentFiles: () => void;
}

const TabContext = createContext<TabContextType | null>(null);

const RECENT_FILES_STORAGE_KEY = "marko:recent-files";
const MAX_RECENT_FILES = 20;

function getBasename(path: string): string {
  const normalized = path.replace(/\\/g, "/");
  const segments = normalized.split("/").filter(Boolean);
  return segments.pop() || "Untitled";
}

let tabCounter = 1;
function generateTabId(): string {
  return `tab-${Date.now()}-${tabCounter++}`;
}

export const TabProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [untitledCounter, setUntitledCounter] = useState(1);
  const [tabs, setTabs] = useState<Tab[]>(() => [
    {
      id: "tab-initial-1",
      title: "Untitled 1",
      content: "",
      isDirty: false,
      lastSavedContent: "",
    },
  ]);
  const [activeTabId, setActiveTabId] = useState<string | null>("tab-initial-1");

  const [recentFiles, setRecentFiles] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(RECENT_FILES_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const addToRecentFiles = useCallback((filePath: string) => {
    if (!filePath.trim()) return;
    setRecentFiles((prev) => {
      const filtered = prev.filter((p) => p !== filePath);
      const updated = [filePath, ...filtered].slice(0, MAX_RECENT_FILES);
      try {
        localStorage.setItem(RECENT_FILES_STORAGE_KEY, JSON.stringify(updated));
      } catch (err) {
        console.error("Failed to save recent files to localStorage", err);
      }
      return updated;
    });
  }, []);

  const clearRecentFiles = useCallback(() => {
    setRecentFiles([]);
    try {
      localStorage.removeItem(RECENT_FILES_STORAGE_KEY);
    } catch (err) {
      console.error("Failed to clear recent files from localStorage", err);
    }
  }, []);

  const switchTab = useCallback((tabId: string) => {
    setActiveTabId(tabId);
  }, []);

  const createUntitledTab = useCallback(
    (initialContent = "") => {
      const nextCount = untitledCounter + 1;
      setUntitledCounter(nextCount);
      const newId = generateTabId();
      const newTab: Tab = {
        id: newId,
        title: `Untitled ${nextCount}`,
        content: initialContent,
        isDirty: false,
        lastSavedContent: initialContent,
      };

      setTabs((prev) => [...prev, newTab]);
      setActiveTabId(newId);
      return newId;
    },
    [untitledCounter]
  );

  const openTab = useCallback(
    async (filePath?: string, initialContent?: string): Promise<string> => {
      if (!filePath) {
        return createUntitledTab(initialContent);
      }

      // Check if file is already open in an existing tab
      const existing = tabs.find((t) => t.filePath === filePath);
      if (existing) {
        setActiveTabId(existing.id);
        return existing.id;
      }

      // Load file content if not provided
      let content = initialContent;
      if (content === undefined) {
        content = await readFileContent(filePath);
      }

      const title = getBasename(filePath);
      const newId = generateTabId();
      const newTab: Tab = {
        id: newId,
        filePath,
        title,
        content: content || "",
        isDirty: false,
        lastSavedContent: content || "",
      };

      setTabs((prev) => {
        // If there is only one pristine empty untitled tab, replace it
        if (
          prev.length === 1 &&
          !prev[0].filePath &&
          !prev[0].isDirty &&
          prev[0].content === ""
        ) {
          return [newTab];
        }
        return [...prev, newTab];
      });

      setActiveTabId(newId);
      addToRecentFiles(filePath);
      return newId;
    },
    [tabs, createUntitledTab, addToRecentFiles]
  );

  const updateTabContent = useCallback((tabId: string, content: string) => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== tabId) return t;
        const lastSaved = t.lastSavedContent ?? "";
        return {
          ...t,
          content,
          isDirty: content !== lastSaved,
        };
      })
    );
  }, []);

  const saveTab = useCallback(async (tabId: string) => {
    setTabs((prev) => {
      const target = prev.find((t) => t.id === tabId);
      if (!target || !target.filePath) return prev;

      // Trigger async save
      saveFileAtomic(target.filePath, target.content)
        .then(() => {
          setTabs((curr) =>
            curr.map((t) =>
              t.id === tabId
                ? { ...t, isDirty: false, lastSavedContent: t.content }
                : t
            )
          );
        })
        .catch((err) => {
          console.error("Failed to save tab file:", err);
        });

      return prev;
    });
  }, []);

  const closeTab = useCallback(
    (tabId: string, force = false): boolean => {
      const tabToClose = tabs.find((t) => t.id === tabId);
      if (!tabToClose) return false;

      if (tabToClose.isDirty && !force) {
        const confirmed = window.confirm(
          `Save changes to "${tabToClose.title}" before closing?`
        );
        if (!confirmed) {
          return false;
        }
      }

      const remaining = tabs.filter((t) => t.id !== tabId);

      if (remaining.length === 0) {
        // Create new untitled tab if all tabs are closed
        const nextCount = untitledCounter + 1;
        setUntitledCounter(nextCount);
        const newId = generateTabId();
        const fallbackTab: Tab = {
          id: newId,
          title: `Untitled ${nextCount}`,
          content: "",
          isDirty: false,
          lastSavedContent: "",
        };
        setTabs([fallbackTab]);
        setActiveTabId(newId);
        return true;
      }

      setTabs(remaining);
      if (activeTabId === tabId) {
        const closedIndex = tabs.findIndex((t) => t.id === tabId);
        const nextActiveIndex = Math.max(0, closedIndex - 1);
        setActiveTabId(remaining[nextActiveIndex]?.id || remaining[0].id);
      }

      return true;
    },
    [tabs, activeTabId, untitledCounter]
  );

  const activeTab = useMemo(() => {
    return tabs.find((t) => t.id === activeTabId) || tabs[0] || null;
  }, [tabs, activeTabId]);

  const value = useMemo<TabContextType>(
    () => ({
      tabs,
      activeTabId,
      activeTab,
      recentFiles,
      openTab,
      createUntitledTab,
      closeTab,
      switchTab,
      updateTabContent,
      saveTab,
      clearRecentFiles,
    }),
    [
      tabs,
      activeTabId,
      activeTab,
      recentFiles,
      openTab,
      createUntitledTab,
      closeTab,
      switchTab,
      updateTabContent,
      saveTab,
      clearRecentFiles,
    ]
  );

  return <TabContext.Provider value={value}>{children}</TabContext.Provider>;
};

export function useTabs(): TabContextType {
  const context = useContext(TabContext);
  if (!context) {
    throw new Error("useTabs must be used within a TabProvider");
  }
  return context;
}
