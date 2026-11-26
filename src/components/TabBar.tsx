import React from "react";
import { useTabs } from "../context/TabContext";
import { X, Plus } from "lucide-react";
import "./TabBar.css";

export interface TabBarProps {
  className?: string;
}

export const TabBar: React.FC<TabBarProps> = ({ className = "" }) => {
  const { tabs, activeTabId, switchTab, closeTab, createUntitledTab } = useTabs();

  return (
    <div
      className={`marko-tab-bar ${className}`}
      role="tablist"
      aria-label="Open documents"
    >
      <div className="marko-tabs-container">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          return (
            <div
              key={tab.id}
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={isActive}
              className={`marko-tab ${isActive ? "active" : ""} ${
                tab.isDirty ? "dirty" : ""
              }`}
              onClick={() => switchTab(tab.id)}
              data-testid={`tab-${tab.id}`}
              title={tab.filePath || tab.title}
            >
              <span className="tab-title">
                {tab.title}
                {tab.isDirty && (
                  <span
                    className="tab-dirty-indicator"
                    aria-label="Unsaved changes"
                    data-testid={`tab-dirty-${tab.id}`}
                  >
                    *
                  </span>
                )}
              </span>
              <button
                type="button"
                className="tab-close-btn"
                aria-label={`Close ${tab.title}`}
                onClick={async (e) => {
                  e.stopPropagation();
                  await closeTab(tab.id);
                }}
                data-testid={`tab-close-${tab.id}`}
                title="Close tab"
              >
                <X size={12} strokeWidth={2.2} />
              </button>
            </div>
          );
        })}
      </div>
      <button
        type="button"
        className="new-tab-btn"
        aria-label="New tab"
        onClick={() => createUntitledTab()}
        data-testid="new-tab-btn"
        title="New document (Ctrl+N)"
      >
        <Plus size={14} strokeWidth={2.2} />
      </button>
    </div>
  );
};
