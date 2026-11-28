import { useState, useEffect, useCallback } from "react";
import { TabProvider, useTabs } from "./context/TabContext";
import { TabBar } from "./components/TabBar";
import { Sidebar } from "./components/Sidebar";
import { Editor } from "./components/Editor";
import { ThemeToggle } from "./components/ThemeToggle";
import { ExportMenu } from "./components/ExportMenu";
import { RecentFilesMenu } from "./components/RecentFilesMenu";
import { PanelLeft, FolderOpen } from "lucide-react";
import "./App.css";

function AppContent() {
  // Sidebar is hidden by default per user request
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { activeTab, updateTabContent, openTab, saveTab, host } = useTabs();

  const handleOpenFile = useCallback(async () => {
    try {
      const selected = await host.openFileDialog();
      if (typeof selected === "string" && selected.trim()) {
        await openTab(selected);
      }
    } catch (err) {
      console.warn("Failed to open file via dialog:", err);
    }
  }, [openTab, host]);

  // Global Ctrl+O / Cmd+O to open file, Ctrl+S / Cmd+S to save active document, Ctrl+B to toggle sidebar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "o") {
        e.preventDefault();
        handleOpenFile();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S")) {
        e.preventDefault();
        if (activeTab) {
          saveTab(activeTab.id);
        }
      } else if ((e.ctrlKey || e.metaKey) && (e.key === "b" || e.key === "B")) {
        e.preventDefault();
        setIsSidebarOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleOpenFile, activeTab, saveTab]);

  // Handle OS file association and CLI arguments on startup
  useEffect(() => {
    host
      .getCliArgs()
      .then((args) => {
        if (args && args.length > 0) {
          const fileArgs = args.filter((a) => !a.startsWith("-"));
          for (const fileArg of fileArgs) {
            openTab(fileArg);
          }
        }
      })
      .catch((err) => {
        console.error("Failed to retrieve CLI startup args:", err);
      });
  }, [openTab, host]);

  return (
    <div className="marko-app">
      <header className="marko-header">
        <div className="marko-header-left">
          <button
            type="button"
            className="marko-sidebar-toggle-btn"
            aria-label="Toggle sidebar"
            onClick={() => setIsSidebarOpen((prev) => !prev)}
            title="Toggle sidebar (Ctrl+B)"
          >
            <PanelLeft size={15} />
          </button>
          <div className="marko-brand" title="Marko Markdown Editor">
            <span className="marko-logo-symbol">
              <img src="/app-icon.png" alt="Marko" className="marko-logo-img" />
            </span>
            <span className="marko-title">Marko</span>
          </div>
          <span className="header-divider" />
        </div>

        <div className="marko-header-center">
          <TabBar />
        </div>

        <div className="marko-header-actions">
          <span className="header-divider" />
          <button
            type="button"
            className="marko-header-action-btn"
            aria-label="Open file"
            onClick={handleOpenFile}
            title="Open File (Ctrl+O)"
            data-testid="header-open-file-btn"
          >
            <FolderOpen size={15} />
          </button>
          <RecentFilesMenu />
          <ExportMenu />
          <ThemeToggle />
        </div>
      </header>

      <main className="marko-main">
        <Sidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />
        <div className="marko-workspace">
          <div className="marko-workspace-body" data-testid="viewer-content">
            {activeTab ? (
              <Editor
                key={activeTab.id}
                content={activeTab.content}
                saveStatus={activeTab.saveStatus}
                saveError={activeTab.saveError}
                onContentChange={(newContent) => {
                  updateTabContent(activeTab.id, newContent);
                }}
                onSave={() => {
                  saveTab(activeTab.id);
                }}
              />
            ) : (
              <div className="marko-no-tab">
                <div className="viewer-empty-state">
                  <p className="viewer-empty-title">No document opened</p>
                  <p className="viewer-empty-subtitle">
                    Open a markdown file from your computer or create a new document.
                  </p>
                  <div className="viewer-empty-actions">
                    <button
                      type="button"
                      className="viewer-open-btn"
                      onClick={handleOpenFile}
                      data-testid="no-tab-open-file-btn"
                      title="Open file via file picker"
                    >
                      <FolderOpen size={15} style={{ marginRight: 6, verticalAlign: "middle" }} />
                      Open File
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function App() {
  return (
    <TabProvider>
      <AppContent />
    </TabProvider>
  );
}

export default App;
