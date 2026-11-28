import React, { useState, useCallback, useEffect } from "react";
import { useTabs } from "../context/TabContext";
import { X, Folder, FileText, FolderSearch, FolderOpen } from "lucide-react";
import "./Sidebar.css";

export interface SidebarProps {
  isOpen: boolean;
  onClose?: () => void;
  className?: string;
}

function getBasename(path: string): string {
  const normalized = path.replace(/\\/g, "/");
  const segments = normalized.split("/").filter(Boolean);
  return segments.pop() || path;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  className = "",
}) => {
  const { openTab, activeTab, host } = useTabs();
  const [folderPath, setFolderPath] = useState("");
  const [folderFiles, setFolderFiles] = useState<string[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [hasScanned, setHasScanned] = useState(false);

  // Resizable sidebar state
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    try {
      const saved = localStorage.getItem("marko:sidebar-width");
      return saved ? Math.max(180, Math.min(500, parseInt(saved, 10))) : 260;
    } catch {
      return 260;
    }
  });
  const [isResizing, setIsResizing] = useState(false);

  const startResizing = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  useEffect(() => {
    if (!isResizing) return;
    const handleMouseMove = (e: MouseEvent) => {
      const newWidth = Math.max(180, Math.min(500, e.clientX));
      setSidebarWidth(newWidth);
    };
    const handleMouseUp = () => {
      setIsResizing(false);
      try {
        localStorage.setItem("marko:sidebar-width", String(sidebarWidth));
      } catch {
        // ignore
      }
    };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing, sidebarWidth]);

  const scanDirectory = useCallback(async (path: string) => {
    if (!path.trim()) return;
    setIsScanning(true);
    setScanError(null);
    setHasScanned(false);

    try {
      const files = await host.listDirectoryFiles(path.trim());
      setFolderFiles(files);
      setHasScanned(true);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : String(err) || "Failed to scan folder";
      setScanError(msg);
      setFolderFiles([]);
      setHasScanned(true);
    } finally {
      setIsScanning(false);
    }
  }, []);

  const handleScanFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    await scanDirectory(folderPath);
  };

  const handleBrowseFolder = async () => {
    try {
      const selected = await host.openFolderDialog();
      if (selected) {
        setFolderPath(selected);
        await scanDirectory(selected);
      }
    } catch (err) {
      console.warn("Failed to browse folder:", err);
    }
  };

  const handleOpenFile = async () => {
    try {
      const selected = await host.openFileDialog();
      if (typeof selected === "string" && selected.trim()) {
        await openTab(selected);
      }
    } catch (err) {
      console.warn("Failed to open file:", err);
    }
  };

  return (
    <aside
      className={`marko-sidebar ${isOpen ? "open" : "collapsed"} ${className}`}
      style={isOpen ? { width: `${sidebarWidth}px`, minWidth: `${sidebarWidth}px` } : undefined}
      aria-label="Workspace sidebar"
    >
      <div className="sidebar-header">
        <span className="sidebar-title">Explorer</span>
        <div className="sidebar-header-actions">
          <button
            type="button"
            className="sidebar-open-file-btn"
            aria-label="Open file"
            onClick={handleOpenFile}
            title="Open file (choose from file manager)"
            data-testid="sidebar-open-file-btn"
          >
            <FolderOpen size={13} style={{ marginRight: 4, verticalAlign: "middle" }} />
            Open
          </button>
          {onClose && (
            <button
              type="button"
              className="sidebar-close-btn"
              aria-label="Close sidebar"
              onClick={onClose}
              title="Close sidebar"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Pinned Top: Workspace Folder Controls (Never displaced, sticks to top) */}
      <div className="sidebar-folder-controls">
        <div className="sidebar-section-header">
          <h3 className="sidebar-section-title">
            <Folder size={13} style={{ marginRight: 6, verticalAlign: "middle" }} />
            Workspace Folder
          </h3>
          {hasScanned && folderPath && (
            <span className="sidebar-folder-badge" title={folderPath}>
              {getBasename(folderPath)}
            </span>
          )}
        </div>
        <form className="sidebar-folder-form" onSubmit={handleScanFolder}>
          <div className="sidebar-folder-input-row">
            <input
              type="text"
              className="sidebar-folder-input"
              placeholder="Folder path..."
              aria-label="Folder path"
              value={folderPath}
              onChange={(e) => setFolderPath(e.target.value)}
              disabled={isScanning}
            />
            <button
              type="button"
              className="sidebar-browse-btn"
              onClick={handleBrowseFolder}
              disabled={isScanning}
              title="Browse workspace folder"
              aria-label="Browse folder"
              data-testid="sidebar-browse-folder-btn"
            >
              <FolderOpen size={13} />
            </button>
          </div>
          <button
            type="submit"
            className="sidebar-folder-btn"
            disabled={isScanning || !folderPath.trim()}
          >
            <FolderSearch size={13} style={{ marginRight: 4, verticalAlign: "middle" }} />
            {isScanning ? "Scanning..." : "Open Folder"}
          </button>
        </form>

        {scanError && (
          <div role="alert" className="sidebar-error-banner">
            {scanError}
          </div>
        )}
      </div>

      {/* Scrollable Workspace Folder Markdown Files */}
      <div className="sidebar-content">
        <div className="sidebar-file-list">
          {hasScanned && folderFiles.length === 0 && !scanError && (
            <p className="sidebar-empty">No markdown files found</p>
          )}
          {folderFiles.map((file) => {
            const isActive = activeTab?.filePath === file || activeTab?.id === file;
            return (
              <button
                key={file}
                type="button"
                className={`sidebar-file-item ${isActive ? "active" : ""}`}
                title={file}
                onClick={() => openTab(file)}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="file-icon">
                  <FileText size={13} />
                </span>
                <span className="file-name" dir="auto">
                  <bdi>{getBasename(file)}</bdi>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Resize Splitter */}
      <div
        className={`sidebar-resizer ${isResizing ? "resizing" : ""}`}
        onMouseDown={startResizing}
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize sidebar"
        title="Drag to resize sidebar"
      />
    </aside>
  );
};
