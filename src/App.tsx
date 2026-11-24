import { useState, useEffect } from "react";
import { TabProvider, useTabs } from "./context/TabContext";
import { TabBar } from "./components/TabBar";
import { Sidebar } from "./components/Sidebar";
import { Viewer } from "./components/Viewer";
import { ThemeToggle } from "./components/ThemeToggle";
import { ExportMenu } from "./components/ExportMenu";
import { getCliArgs } from "./services/fileService";
import "./App.css";

function AppContent() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const { activeTab, updateTabContent, openTab } = useTabs();

  // Handle OS file association and CLI arguments on startup
  useEffect(() => {
    getCliArgs()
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
  }, [openTab]);

  return (
    <div className="marko-app">
      <header className="marko-header">
        <div className="marko-header-left">
          <button
            type="button"
            className="marko-sidebar-toggle-btn"
            aria-label="Toggle sidebar"
            onClick={() => setIsSidebarOpen((prev) => !prev)}
            title="Toggle sidebar"
          >
            ☰
          </button>
          <div className="marko-brand">
            <span className="marko-logo-symbol">M</span>
            <span className="marko-title">Marko</span>
          </div>
        </div>
        <div className="marko-header-actions">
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
          <TabBar />
          <div className="marko-workspace-body">
            {activeTab ? (
              <Viewer
                key={activeTab.id}
                filePath={activeTab.filePath}
                initialContent={activeTab.content}
                onContentChange={(newContent) => {
                  updateTabContent(activeTab.id, newContent);
                }}
                onFileLoaded={(path, content) => {
                  openTab(path, content);
                }}
              />
            ) : (
              <div className="marko-no-tab" data-testid="viewer-content">
                No document opened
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
