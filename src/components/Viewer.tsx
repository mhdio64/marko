import React, { useState, useEffect, useCallback } from "react";
import { readFileContent } from "../services/fileService";
import { Editor } from "./Editor";
import "./Viewer.css";

export interface ViewerProps {
  filePath?: string;
  initialContent?: string;
  onContentChange?: (content: string) => void;
  onFileLoaded?: (filePath: string, content: string) => void;
  defaultEditing?: boolean;
}

export const Viewer: React.FC<ViewerProps> = ({
  filePath,
  initialContent = "",
  onContentChange,
  onFileLoaded,
  defaultEditing = false,
}) => {
  const [currentPath, setCurrentPath] = useState(filePath || "");
  const [content, setContent] = useState(initialContent);
  const [isEditing, setIsEditing] = useState(defaultEditing);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    [onContentChange]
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

  return (
    <div className="marko-viewer">
      <form className="viewer-toolbar" onSubmit={handleSubmit}>
        <input
          type="text"
          className="viewer-path-input"
          placeholder="Enter file path..."
          value={currentPath}
          onChange={(e) => setCurrentPath(e.target.value)}
          disabled={isLoading}
        />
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
            {isEditing ? "View Raw" : "Live Editor"}
          </button>
        )}
      </form>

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
              Enter a file path above or open a markdown file to view its content.
            </p>
          </div>
        )}
      </main>
    </div>
  );
};
