import React, { useState, useEffect, useRef } from "react";
import { useTabs } from "../context/TabContext";
import { Clock, FileText, Trash2 } from "lucide-react";
import "./RecentFilesMenu.css";

function getBasename(path: string): string {
  const normalized = path.replace(/\\/g, "/");
  const segments = normalized.split("/").filter(Boolean);
  return segments.pop() || path;
}

export const RecentFilesMenu: React.FC = () => {
  const { recentFiles, openTab, clearRecentFiles, activeTab } = useTabs();
  const [isOpen, setIsOpen] = useState(false);
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) {
        clearTimeout(clearTimerRef.current);
      }
    };
  }, []);

  const handleClear = () => {
    if (isConfirmingClear) {
      clearRecentFiles();
      setIsConfirmingClear(false);
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    } else {
      setIsConfirmingClear(true);
      clearTimerRef.current = setTimeout(() => {
        setIsConfirmingClear(false);
      }, 3000);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      setIsConfirmingClear(false);
      return;
    }

    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleOpenFile = async (path: string) => {
    setIsOpen(false);
    await openTab(path);
  };

  return (
    <div className="recent-files-menu-container" ref={menuRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`marko-header-action-btn recent-files-toggle-btn ${isOpen ? "active" : ""}`}
        aria-label="Recent files"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        title="Recent Files"
        data-testid="header-recent-files-btn"
      >
        <Clock size={15} />
      </button>

      {isOpen && (
        <div className="recent-files-dropdown" role="menu" aria-label="Recent files list">
          <div className="recent-files-dropdown-header">
            <span className="recent-files-dropdown-title">Recent Files</span>
            {recentFiles.length > 0 && (
              <button
                type="button"
                className={`recent-files-clear-btn ${isConfirmingClear ? "confirming" : ""}`}
                onClick={handleClear}
                title={isConfirmingClear ? "Click again to confirm clear" : "Clear recent files history"}
              >
                <Trash2 size={12} style={{ marginRight: 3, verticalAlign: "middle" }} />
                {isConfirmingClear ? "Confirm?" : "Clear"}
              </button>
            )}
          </div>

          <div className="recent-files-list">
            {recentFiles.length === 0 ? (
              <div className="recent-files-empty">No recent files</div>
            ) : (
              recentFiles.map((file) => {
                const isActive = activeTab?.filePath === file || activeTab?.id === file;
                return (
                  <button
                    key={file}
                    type="button"
                    role="menuitem"
                    className={`recent-file-item ${isActive ? "active" : ""}`}
                    onClick={() => handleOpenFile(file)}
                    title={file}
                  >
                    <FileText size={14} className="recent-file-icon" />
                    <div className="recent-file-info">
                      <span className="recent-file-name" dir="auto">
                        <bdi>{getBasename(file)}</bdi>
                      </span>
                      <span className="recent-file-path">{file}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
