import React, { useState, useCallback } from "react";
import { useTabs } from "../context/TabContext";
import { listDirectoryFiles, openFileDialog, openFolderDialog } from "../services/fileService";
import { X, Clock, Folder, FileText, Trash2, FolderSearch, FolderOpen } from "lucide-react";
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
  const { recentFiles, openTab, clearRecentFiles } = useTabs();
  const [folderPath, setFolderPath] = useState("");
  const [folderFiles, setFolderFiles] = useState<string[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [hasScanned, setHasScanned] = useState(false);

  const scanDirectory = useCallback(async (path: string) => {
    if (!path.trim()) return;
    setIsScanning(true);
    setScanError(null);
    setHasScanned(false);

    try {
      const files = await listDirectoryFiles(path.trim());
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
      const selected = await openFolderDialog();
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
      const selected = await openFileDialog();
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
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="sidebar-content">
        {/* Section 1: Recent Files */}
        <section className="sidebar-section">
          <div className="sidebar-section-header">
            <h3 className="sidebar-section-title">
              <Clock size={13} style={{ marginRight: 6, verticalAlign: "middle" }} />
              Recent Files
            </h3>
            {recentFiles.length > 0 && (
              <button
                type="button"
                className="sidebar-action-btn"
                onClick={clearRecentFiles}
                title="Clear recent files"
              >
                <Trash2 size={12} style={{ marginRight: 3, verticalAlign: "middle" }} />
                Clear
              </button>
            )}
          </div>
          <div className="sidebar-file-list">
            {recentFiles.length === 0 ? (
              <p className="sidebar-empty">No recent files</p>
            ) : (
              recentFiles.map((file) => (
                <button
                  key={file}
                  type="button"
                  className="sidebar-file-item"
                  title={file}
                  onClick={() => openTab(file)}
                >
                  <span className="file-icon">
                    <FileText size={13} />
                  </span>
                  <span className="file-name">{getBasename(file)}</span>
                </button>
              ))
            )}
          </div>
        </section>

        {/* Section 2: Workspace Folder */}
        <section className="sidebar-section">
          <div className="sidebar-section-header">
            <h3 className="sidebar-section-title">
              <Folder size={13} style={{ marginRight: 6, verticalAlign: "middle" }} />
              Workspace Folder
            </h3>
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

          <div className="sidebar-file-list">
            {hasScanned && folderFiles.length === 0 && !scanError && (
              <p className="sidebar-empty">No markdown files found</p>
            )}
            {folderFiles.map((file) => (
              <button
                key={file}
                type="button"
                className="sidebar-file-item"
                title={file}
                onClick={() => openTab(file)}
              >
                <span className="file-icon">
                  <FileText size={13} />
                </span>
                <span className="file-name">{getBasename(file)}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </aside>
  );
};
