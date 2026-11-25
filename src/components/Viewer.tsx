import React, { useState, useEffect, useCallback } from "react";
import { readFileContent, openFileDialog } from "../services/fileService";
import { Editor } from "./Editor";
import { FolderOpen, Eye, Code } from "lucide-react";
import "./Viewer.css";

export interface ViewerProps {
  filePath?: string;
  initialContent?: string;
  onContentChange?: (content: string) => void;
  onFileLoaded?: (filePath: string, content: string) => void;
  defaultEditing?: boolean;
  defaultShowPathBar?: boolean;
}

export const Viewer: React.FC<ViewerProps> = ({
  filePath,
  initialContent = "",
  onContentChange,
  onFileLoaded,
  defaultEditing = false,
  defaultShowPathBar = false,
}) => {
  const [currentPath, setCurrentPath] = useState(filePath || "");
  const [content, setContent] = useState(initialContent);
  const [isEditing, setIsEditing] = useState(defaultEditing);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // File path input is hidden by default per user request
  const [showPathBar, setShowPathBar] = useState(defaultShowPathBar);

  const loadFile = useCallback(
    async (path: string) => {
      if (!path.trim()) return;
      setIsLoading(true);
      setError(null);
      try {
        const text = await readFileContent(path);
        setContent(text);
        onContentChange?.(text);
        onFileLoaded?.(path, text);
      } catch (err: unknown) {
        const message =
          typeof err === "string"
            ? err
            : err instanceof Error
              ? err.message
              : "Failed to read file";
        setError(message);
      } finally {
        setIsLoading(false);
      }
    },
    [onContentChange, onFileLoaded]
  );

  useEffect(() => {
    if (filePath) {
      setCurrentPath(filePath);
      loadFile(filePath);
    }
  }, [filePath, loadFile]);

  useEffect(() => {
    if (initialContent) {
      setContent(initialContent);
    }
  }, [initialContent]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadFile(currentPath);
  };

  const handleOpenFileDialog = async () => {
    try {
      const selected = await openFileDialog();
      if (typeof selected === "string" && selected.trim()) {
        setCurrentPath(selected);
        await loadFile(selected);
      }
    } catch (err) {
      console.warn("Failed to open file via dialog:", err);
    }
  };

  return (
    <div className="marko-viewer">
      {showPathBar && (
        <form className="viewer-toolbar" onSubmit={handleSubmit} data-testid="viewer-path-form">
          <input
            type="text"
            className="viewer-path-input"
            placeholder="Enter file path..."
            value={currentPath}
            onChange={(e) => setCurrentPath(e.target.value)}
            disabled={isLoading}
          />
          <button
            type="button"
            className="viewer-browse-btn"
            onClick={handleOpenFileDialog}
            disabled={isLoading}
            title="Browse file (open file manager)"
            aria-label="Browse file"
          >
            <FolderOpen size={14} />
          </button>
          <button
            type="submit"
            className="viewer-open-btn"
            disabled={isLoading || !currentPath.trim()}
          >
            {isLoading ? "Opening..." : "Open"}
          </button>
          {content && (
            <button
              type="button"
              className="viewer-edit-toggle-btn"
              onClick={() => setIsEditing(!isEditing)}
            >
              {isEditing ? (
                <>
                  <Code size={13} style={{ marginRight: 4, verticalAlign: "middle" }} />
                  View Raw
                </>
              ) : (
                <>
                  <Eye size={13} style={{ marginRight: 4, verticalAlign: "middle" }} />
                  Live Editor
                </>
              )}
            </button>
          )}
        </form>
      )}

      {error && (
        <div role="alert" className="viewer-error-banner">
          {error}
        </div>
      )}

      <main className="viewer-content-container" data-testid="viewer-content">
        {content ? (
          isEditing ? (
            <Editor
              filePath={currentPath}
              initialContent={content}
              onContentChange={(newText) => {
                setContent(newText);
                onContentChange?.(newText);
              }}
            />
          ) : (
            <pre className="viewer-markdown-raw">{content}</pre>
          )
        ) : (
          <div className="viewer-empty-state">
            <p className="viewer-empty-title">No document opened</p>
            <p className="viewer-empty-subtitle">
              Open a markdown file from your computer or choose from the sidebar.
            </p>
            <div className="viewer-empty-actions">
              <button
                type="button"
                className="viewer-open-btn"
                onClick={handleOpenFileDialog}
                data-testid="viewer-open-file-btn"
                title="Open file via file picker"
              >
                <FolderOpen size={15} style={{ marginRight: 6, verticalAlign: "middle" }} />
                Open File
              </button>
              {!showPathBar && (
                <button
                  type="button"
                  className="viewer-toggle-path-btn"
                  onClick={() => setShowPathBar(true)}
                  data-testid="viewer-toggle-path-btn"
                >
                  Enter Path Manually
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
