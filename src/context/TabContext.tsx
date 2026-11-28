import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useRef,
  useEffect,
} from "react";
import {
  WorkspaceHost,
  TauriWorkspaceHost,
} from "../services/workspaceHost";

export interface Tab {
  id: string;
  filePath?: string;
  title: string;
  content: string;
  isDirty: boolean;
  lastSavedContent?: string;
  saveStatus?: "idle" | "saving" | "saved" | "error";
  saveError?: string | null;
}

export interface TabContextType {
  tabs: Tab[];
  activeTabId: string | null;
  activeTab: Tab | null;
  recentFiles: string[];
  host: WorkspaceHost;
  openTab: (filePath?: string, initialContent?: string) => Promise<string>;
  createUntitledTab: (initialContent?: string) => string;
  closeTab: (tabId: string, force?: boolean) => Promise<boolean>;
  switchTab: (tabId: string) => void;
  updateTabContent: (tabId: string, content: string) => void;
  saveTab: (tabId: string) => Promise<boolean>;
  flushTabSave: (tabId: string) => Promise<void>;
  clearRecentFiles: () => void;
}

const TabContext = createContext<TabContextType | null>(null);

function getBasename(path: string): string {
  const normalized = path.replace(/\\/g, "/");
  const segments = normalized.split("/").filter(Boolean);
  return segments.pop() || "Untitled";
}

let tabCounter = 1;
function generateTabId(): string {
  return `tab-${Date.now()}-${tabCounter++}`;
}

export interface TabProviderProps {
  children: React.ReactNode;
  host?: WorkspaceHost;
  autoSaveDebounceMs?: number;
}

export const TabProvider: React.FC<TabProviderProps> = ({
  children,
  host,
  autoSaveDebounceMs = 600,
}) => {
  const effectiveHost = useMemo(() => host || new TauriWorkspaceHost(), [host]);

  const [untitledCounter, setUntitledCounter] = useState(1);
  const [tabs, setTabs] = useState<Tab[]>(() => [
    {
      id: "tab-initial-1",
      title: "Untitled 1",
      content: "",
      isDirty: false,
      lastSavedContent: "",
      saveStatus: "idle",
      saveError: null,
    },
  ]);
  const [activeTabId, setActiveTabId] = useState<string | null>("tab-initial-1");

  const [recentFiles, setRecentFiles] = useState<string[]>(() => {
    return effectiveHost.getRecentFiles();
  });

  const latestTabsRef = useRef<Tab[]>(tabs);
  latestTabsRef.current = tabs;

  const debounceTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map()
  );

  const clearTimerForTab = useCallback((tabId: string) => {
    const existing = debounceTimersRef.current.get(tabId);
    if (existing) {
      clearTimeout(existing);
      debounceTimersRef.current.delete(tabId);
    }
  }, []);

  useEffect(() => {
    return () => {
      debounceTimersRef.current.forEach((timer) => clearTimeout(timer));
      debounceTimersRef.current.clear();
    };
  }, []);

  const addToRecentFiles = useCallback(
    (filePath: string) => {
      if (!filePath.trim()) return;
      setRecentFiles((prev) => {
        const filtered = prev.filter((p) => p !== filePath);
        const updated = [filePath, ...filtered].slice(0, 20);
        effectiveHost.saveRecentFiles(updated);
        return updated;
      });
    },
    [effectiveHost]
  );

  const clearRecentFiles = useCallback(() => {
    setRecentFiles([]);
    effectiveHost.saveRecentFiles([]);
  }, [effectiveHost]);

  const performSaveAtomic = useCallback(
    async (
      tabId: string,
      contentToSave: string,
      filePath: string,
      title?: string
    ): Promise<boolean> => {
      setTabs((prev) =>
        prev.map((t) =>
          t.id === tabId ? { ...t, saveStatus: "saving", saveError: null } : t
        )
      );
      try {
        await effectiveHost.saveFileAtomic(filePath, contentToSave);
        setTabs((prev) =>
          prev.map((t) =>
            t.id === tabId
              ? {
                  ...t,
                  filePath,
                  title: title ?? t.title,
                  isDirty: false,
                  lastSavedContent: contentToSave,
                  saveStatus: "saved",
                  saveError: null,
                }
              : t
          )
        );
        return true;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        setTabs((prev) =>
          prev.map((t) =>
            t.id === tabId ? { ...t, saveStatus: "error", saveError: msg } : t
          )
        );
        return false;
      }
    },
    [effectiveHost]
  );

  const flushTabSave = useCallback(
    async (tabId: string) => {
      clearTimerForTab(tabId);
      const target = latestTabsRef.current.find((t) => t.id === tabId);
      if (target && target.filePath && target.isDirty) {
        await performSaveAtomic(target.id, target.content, target.filePath);
      }
    },
    [clearTimerForTab, performSaveAtomic]
  );

  const switchTab = useCallback(
    (tabId: string) => {
      if (activeTabId && activeTabId !== tabId) {
        // Flush active tab if dirty before switching away
        flushTabSave(activeTabId);
      }
      setActiveTabId(tabId);
    },
    [activeTabId, flushTabSave]
  );

  const createUntitledTab = useCallback(
    (initialContent = "") => {
      if (activeTabId) {
        flushTabSave(activeTabId);
      }
      const nextCount = untitledCounter + 1;
      setUntitledCounter(nextCount);
      const newId = generateTabId();
      const newTab: Tab = {
        id: newId,
        title: `Untitled ${nextCount}`,
        content: initialContent,
        isDirty: false,
        lastSavedContent: initialContent,
        saveStatus: "idle",
        saveError: null,
      };

      setTabs((prev) => [...prev, newTab]);
      setActiveTabId(newId);
      return newId;
    },
    [untitledCounter, activeTabId, flushTabSave]
  );

  const openTab = useCallback(
    async (filePath?: string, initialContent?: string): Promise<string> => {
      if (!filePath) {
        return createUntitledTab(initialContent);
      }

      // Check if file is already open in an existing tab
      const existing = latestTabsRef.current.find((t) => t.filePath === filePath);
      if (existing) {
        switchTab(existing.id);
        return existing.id;
      }

      if (activeTabId) {
        await flushTabSave(activeTabId);
      }

      // Load file content if not provided
      let content = initialContent;
      if (content === undefined) {
        content = await effectiveHost.readFile(filePath);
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
        saveStatus: "saved",
        saveError: null,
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
    [createUntitledTab, switchTab, activeTabId, flushTabSave, effectiveHost, addToRecentFiles]
  );

  const updateTabContent = useCallback(
    (tabId: string, content: string) => {
      clearTimerForTab(tabId);

      setTabs((prev) =>
        prev.map((t) => {
          if (t.id !== tabId) return t;
          const lastSaved = t.lastSavedContent ?? "";
          const isDirty = content !== lastSaved;
          return {
            ...t,
            content,
            isDirty,
            saveStatus: isDirty && t.filePath ? "saving" : t.saveStatus,
          };
        })
      );

      // Schedule debounced auto-save if file has an established path
      const target = latestTabsRef.current.find((t) => t.id === tabId);
      if (target && target.filePath) {
        const timer = setTimeout(() => {
          const current = latestTabsRef.current.find((t) => t.id === tabId);
          if (current && current.filePath) {
            performSaveAtomic(tabId, current.content, current.filePath);
          }
        }, autoSaveDebounceMs);
        debounceTimersRef.current.set(tabId, timer);
      }
    },
    [autoSaveDebounceMs, clearTimerForTab, performSaveAtomic]
  );

  const saveTab = useCallback(
    async (tabId: string): Promise<boolean> => {
      clearTimerForTab(tabId);
      const target = latestTabsRef.current.find((t) => t.id === tabId);
      if (!target) return false;

      let targetPath = target.filePath;
      let newTitle: string | undefined = undefined;

      if (!targetPath) {
        const selected = await effectiveHost.saveFileDialog(target.title);
        if (!selected || !selected.trim()) {
          return false;
        }
        targetPath = selected.trim();
        newTitle = getBasename(targetPath);
      }

      const success = await performSaveAtomic(
        tabId,
        target.content,
        targetPath,
        newTitle
      );
      if (success) {
        addToRecentFiles(targetPath);
        return true;
      }
      return false;
    },
    [clearTimerForTab, effectiveHost, performSaveAtomic, addToRecentFiles]
  );

  const closeTab = useCallback(
    async (tabId: string, force = false): Promise<boolean> => {
      const tabToClose = latestTabsRef.current.find((t) => t.id === tabId);
      if (!tabToClose) return false;

      if (tabToClose.isDirty && !force) {
        const choice = await effectiveHost.promptSaveBeforeClose(tabToClose.title);
        if (choice === "cancel") {
          return false;
        }
        if (choice === "save") {
          const saved = await saveTab(tabId);
          if (!saved) {
            return false;
          }
        }
        // if choice === "dont-save", we proceed to close without saving
      }

      clearTimerForTab(tabId);

      const remaining = latestTabsRef.current.filter((t) => t.id !== tabId);

      if (remaining.length === 0) {
        setTabs([]);
        setActiveTabId(null);
        return true;
      }

      setTabs(remaining);
      if (activeTabId === tabId) {
        const closedIndex = latestTabsRef.current.findIndex((t) => t.id === tabId);
        const nextActiveIndex = Math.max(0, closedIndex - 1);
        setActiveTabId(remaining[nextActiveIndex]?.id || remaining[0].id);
      }

      return true;
    },
    [clearTimerForTab, effectiveHost, saveTab, activeTabId]
  );

  const activeTab = useMemo(() => {
    if (!activeTabId || tabs.length === 0) {
      return null;
    }
    return tabs.find((t) => t.id === activeTabId) || null;
  }, [tabs, activeTabId]);

  const value = useMemo<TabContextType>(
    () => ({
      tabs,
      activeTabId,
      activeTab,
      recentFiles,
      host: effectiveHost,
      openTab,
      createUntitledTab,
      closeTab,
      switchTab,
      updateTabContent,
      saveTab,
      flushTabSave,
      clearRecentFiles,
    }),
    [
      tabs,
      activeTabId,
      activeTab,
      recentFiles,
      effectiveHost,
      openTab,
      createUntitledTab,
      closeTab,
      switchTab,
      updateTabContent,
      saveTab,
      flushTabSave,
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
