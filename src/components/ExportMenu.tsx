import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  copyFormattedHtml,
  exportStandaloneHtml,
  exportPdf,
} from "../utils/exportService";
import { useTabs } from "../context/TabContext";
import "./ExportMenu.css";

export interface ExportMenuProps {
  content?: string;
  title?: string;
  onExportPdf?: () => void;
  onExportHtml?: () => void;
  onCopyHtml?: () => void;
}

export const ExportMenu: React.FC<ExportMenuProps> = ({
  content,
  title,
  onExportPdf,
  onExportHtml,
  onCopyHtml,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Optional access to active tab if inside TabProvider
  let activeTabContent = "";
  let activeTabTitle = "document";
  try {
    const tabContext = useTabs();
    if (tabContext.activeTab) {
      activeTabContent = tabContext.activeTab.content || "";
      activeTabTitle = tabContext.activeTab.title || "document";
    }
  } catch {
    // Graceful fallback when rendered outside TabProvider
  }

  const effectiveContent = content !== undefined ? content : activeTabContent;
  const effectiveTitle = title !== undefined ? title : activeTabTitle;

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Handle clicking outside to close the dropdown
  useEffect(() => {
    if (!isOpen) return;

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

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleCopyFormattedHtml = async () => {
    setIsOpen(false);
    try {
      if (onCopyHtml) {
        onCopyHtml();
      } else {
        await copyFormattedHtml({
          markdown: effectiveContent,
          title: effectiveTitle,
        });
      }
      showToast("HTML copied to clipboard", "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to copy HTML";
      showToast(`Copy failed: ${msg}`, "error");
    }
  };

  const handleExportHtml = () => {
    setIsOpen(false);
    try {
      if (onExportHtml) {
        onExportHtml();
      } else {
        exportStandaloneHtml({
          markdown: effectiveContent,
          title: effectiveTitle,
        });
      }
      showToast("HTML exported successfully", "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to export HTML";
      showToast(`Export failed: ${msg}`, "error");
    }
  };

  const handleExportPdf = () => {
    setIsOpen(false);
    try {
      if (onExportPdf) {
        onExportPdf();
      } else {
        exportPdf();
      }
      showToast("Opening print dialog...", "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to trigger print dialog";
      showToast(`Print failed: ${msg}`, "error");
    }
  };

  return (
    <div className="export-menu-container" ref={menuRef}>
      <button
        ref={triggerRef}
        type="button"
        className="export-menu-trigger-btn"
        aria-label="Export document"
        aria-haspopup="true"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        title="Export Capabilities (PDF, HTML, Rich Formatted Copy)"
      >
        <span className="export-menu-icon" aria-hidden="true">
          📤
        </span>
        <span className="export-menu-label">Export</span>
        <span className="export-menu-caret" aria-hidden="true">
          {isOpen ? "▲" : "▼"}
        </span>
      </button>

      {isOpen && (
        <div
          className="export-dropdown-menu"
          role="menu"
          aria-label="Export options"
        >
          <button
            type="button"
            className="export-dropdown-item"
            role="menuitem"
            data-testid="export-pdf-btn"
            onClick={handleExportPdf}
          >
            <span className="export-item-icon" aria-hidden="true">
              📄
            </span>
            <div className="export-item-details">
              <span className="export-item-title">Export to PDF</span>
              <span className="export-item-desc">Print-ready PDF with RTL & Dastkhat font</span>
            </div>
          </button>

          <button
            type="button"
            className="export-dropdown-item"
            role="menuitem"
            data-testid="export-html-btn"
            onClick={handleExportHtml}
          >
            <span className="export-item-icon" aria-hidden="true">
              🌐
            </span>
            <div className="export-item-details">
              <span className="export-item-title">Export to HTML</span>
              <span className="export-item-desc">Self-contained offline file with embedded fonts</span>
            </div>
          </button>

          <button
            type="button"
            className="export-dropdown-item"
            role="menuitem"
            data-testid="copy-html-btn"
            onClick={handleCopyFormattedHtml}
          >
            <span className="export-item-icon" aria-hidden="true">
              📋
            </span>
            <div className="export-item-details">
              <span className="export-item-title">Copy Formatted HTML</span>
              <span className="export-item-desc">Paste styled text into MS Word, Telegram, or email</span>
            </div>
          </button>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`export-toast export-toast-${toast.type}`}
        >
          <span className="export-toast-icon">
            {toast.type === "success" ? "✓" : "⚠"}
          </span>
          <span className="export-toast-message">{toast.message}</span>
        </div>
      )}
    </div>
  );
};
