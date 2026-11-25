import React, { useState, useEffect, useRef, useCallback } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "tiptap-markdown";
import { BidiDirection } from "../extensions/BidiDirection";
import { SmartPaste } from "../extensions/SmartPaste";
import { Table, TableRow, TableCell, TableHeader } from "../extensions/Table";
import { Callout } from "../extensions/Callout";
import { TaskList, TaskItem } from "../extensions/TaskList";
import { MathInline, MathBlock } from "../extensions/Math";
import { Frontmatter } from "../extensions/Frontmatter";
import { detectDirection } from "../utils/bidi";
import { saveFileAtomic } from "../services/fileService";
import {
  Eye,
  Code,
  Table as TableIcon,
  ArrowLeftRight,
  Trash2,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import "./Editor.css";
import "../styles/extendedSyntax.css";

export interface EditorProps {
  filePath?: string;
  initialContent?: string;
  onContentChange?: (content: string) => void;
  debounceMs?: number;
  onSave?: (savedContent: string) => void;
  onSaveStatusChange?: (status: "idle" | "saving" | "saved" | "error") => void;
  onEditorReady?: (editor: any) => void;
}

export type EditorMode = "live" | "source";
export type SaveStatus = "idle" | "saving" | "saved" | "error";

export const Editor: React.FC<EditorProps> = ({
  filePath,
  initialContent = "",
  onContentChange,
  debounceMs = 600,
  onSave,
  onSaveStatusChange,
  onEditorReady,
}) => {
  const [mode, setMode] = useState<EditorMode>("live");
  const [sourceContent, setSourceContent] = useState(initialContent);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>(
    initialContent ? "saved" : "idle"
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  const [activeDirection, setActiveDirection] = useState<"rtl" | "ltr">("ltr");

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestContentRef = useRef(initialContent);
  const filePathRef = useRef(filePath);
  filePathRef.current = filePath;

  const updateActiveDirection = useCallback((ed: any) => {
    if (!ed || ed.isDestroyed) return;
    const { selection, doc } = ed.state;
    let dir: "rtl" | "ltr" | null = null;
    doc.nodesBetween(selection.from, selection.to, (node: any) => {
      if (
        [
          "paragraph",
          "heading",
          "blockquote",
          "listItem",
          "codeBlock",
          "tableCell",
          "tableHeader",
          "callout",
          "taskItem",
        ].includes(node.type.name)
      ) {
        if (node.type.name === "codeBlock" || node.type.name === "mathBlock") {
          dir = "ltr";
          return false;
        }
        if (node.attrs.dir === "rtl" || node.attrs.dir === "ltr") {
          dir = node.attrs.dir;
          return false;
        }
        const detected = detectDirection(node.textContent || "");
        dir = detected === "rtl" ? "rtl" : "ltr";
        return false;
      }
    });
    setActiveDirection(dir || "ltr");
  }, []);

  const updateSaveStatus = useCallback(
    (status: SaveStatus) => {
      setSaveStatus(status);
      onSaveStatusChange?.(status);
    },
    [onSaveStatusChange]
  );

  const triggerDebouncedSave = useCallback(
    (contentToSave: string) => {
      latestContentRef.current = contentToSave;

      if (!filePathRef.current) {
        updateSaveStatus("idle");
        return;
      }

      updateSaveStatus("saving");
      setSaveError(null);

      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }

      saveTimerRef.current = setTimeout(async () => {
        const path = filePathRef.current;
        if (!path) return;
        try {
          await saveFileAtomic(path, latestContentRef.current);
          updateSaveStatus("saved");
          onSave?.(latestContentRef.current);
        } catch (err: unknown) {
          updateSaveStatus("error");
          const msg =
            err instanceof Error ? err.message : "Failed to save file";
          setSaveError(msg);
        }
      }, debounceMs);
    },
    [debounceMs, onSave, updateSaveStatus]
  );

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
      }),
      Callout,
      TaskList,
      TaskItem.configure({
        nested: true,
        HTMLAttributes: {
          "data-type": "taskItem",
        },
      }),
      MathInline,
      MathBlock,
      Frontmatter,
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
      Markdown.configure({
        html: false,
        transformPastedText: true,
        transformCopiedText: true,
      }),
      BidiDirection.configure({
        types: [
          "paragraph",
          "heading",
          "blockquote",
          "listItem",
          "codeBlock",
          "tableCell",
          "tableHeader",
          "callout",
          "taskItem",
        ],
        defaultDirection: "auto",
      }),
      SmartPaste,
    ],
    content: initialContent,
    onUpdate: ({ editor }) => {
      const markdownStorage = (editor.storage as Record<string, any>).markdown;
      const md =
        typeof markdownStorage?.getMarkdown === "function"
          ? markdownStorage.getMarkdown()
          : editor.getText();
      setSourceContent(md);
      onContentChange?.(md);
      triggerDebouncedSave(md);
      updateActiveDirection(editor);
    },
    onSelectionUpdate: ({ editor }) => {
      updateActiveDirection(editor);
    },
    onTransaction: ({ editor }) => {
      updateActiveDirection(editor);
    },
  });

  useEffect(() => {
    if (editor && !editor.isDestroyed) {
      onEditorReady?.(editor);
    }
  }, [editor, onEditorReady]);

  // Synchronize when initialContent prop changes from outside
  useEffect(() => {
    if (initialContent !== undefined) {
      setSourceContent(initialContent);
      latestContentRef.current = initialContent;
      if (editor && !editor.isDestroyed) {
        const markdownStorage = (editor.storage as Record<string, any>).markdown;
        const currentMd =
          typeof markdownStorage?.getMarkdown === "function"
            ? markdownStorage.getMarkdown()
            : "";
        if (currentMd !== initialContent) {
          editor.commands.setContent(initialContent);
        }
        updateActiveDirection(editor);
      }
      if (filePath) {
        updateSaveStatus("saved");
      }
    }
  }, [initialContent, editor, filePath, updateSaveStatus, updateActiveDirection]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const toggleMode = useCallback(() => {
    setMode((prevMode) => {
      if (prevMode === "live") {
        if (editor && !editor.isDestroyed) {
          const markdownStorage = (editor.storage as Record<string, any>).markdown;
          const md =
            typeof markdownStorage?.getMarkdown === "function"
              ? markdownStorage.getMarkdown()
              : editor.getText();
          setSourceContent(md);
        }
        return "source";
      } else {
        if (editor && !editor.isDestroyed) {
          editor.commands.setContent(sourceContent);
        }
        return "live";
      }
    });
  }, [editor, sourceContent]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "/") {
        e.preventDefault();
        e.stopPropagation();
        toggleMode();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        (e.key === "D" || e.key === "d" || e.key === "X" || e.key === "x")
      ) {
        if (mode === "live" && editor && !editor.isDestroyed) {
          e.preventDefault();
          e.stopPropagation();
          editor.chain().focus().toggleBlockDirection().run();
          updateActiveDirection(editor);
        }
      }
    },
    [toggleMode, mode, editor, updateActiveDirection]
  );

  const handleSourceChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setSourceContent(newContent);
    onContentChange?.(newContent);
    triggerDebouncedSave(newContent);
  };

  return (
    <div
      className="marko-editor"
      data-testid="marko-editor"
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      <header className="editor-toolbar">
        <div className="editor-toolbar-actions">
          <button
            type="button"
            className="editor-toolbar-btn mode-toggle-btn"
            onClick={toggleMode}
            title="Toggle Live Preview / Source Mode (Ctrl+/)"
          >
            {mode === "live" ? (
              <>
                <Code size={13} style={{ marginRight: 4, verticalAlign: "middle" }} />
                Source Mode (Ctrl+/)
              </>
            ) : (
              <>
                <Eye size={13} style={{ marginRight: 4, verticalAlign: "middle" }} />
                Live Preview (Ctrl+/)
              </>
            )}
          </button>

          {mode === "live" && editor && (
            <div className="editor-format-group" role="toolbar" aria-label="Formatting options">
              <button
                type="button"
                className={`format-btn ${editor.isActive("bold") ? "is-active" : ""}`}
                onClick={() => editor.chain().focus().toggleBold().run()}
                title="Bold"
              >
                <strong>B</strong>
              </button>
              <button
                type="button"
                className={`format-btn ${editor.isActive("italic") ? "is-active" : ""}`}
                onClick={() => editor.chain().focus().toggleItalic().run()}
                title="Italic"
              >
                <em>I</em>
              </button>
              <button
                type="button"
                className={`format-btn ${editor.isActive("heading", { level: 1 }) ? "is-active" : ""}`}
                onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                title="Heading 1"
              >
                H1
              </button>
              <button
                type="button"
                className={`format-btn ${editor.isActive("heading", { level: 2 }) ? "is-active" : ""}`}
                onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                title="Heading 2"
              >
                H2
              </button>
              <button
                type="button"
                className={`format-btn ${editor.isActive("bulletList") ? "is-active" : ""}`}
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                title="Bullet List"
              >
                • List
              </button>
              <button
                type="button"
                className={`format-btn ${editor.isActive("orderedList") ? "is-active" : ""}`}
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                title="Numbered List"
              >
                1. List
              </button>
              <button
                type="button"
                className={`format-btn ${editor.isActive("blockquote") ? "is-active" : ""}`}
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
                title="Blockquote"
              >
                “ Quote
              </button>
              <button
                type="button"
                className={`format-btn ${editor.isActive("codeBlock") ? "is-active" : ""}`}
                onClick={() => editor.chain().focus().toggleCodeBlock().run()}
                title="Code Block"
              >
                &lt;/&gt;
              </button>
              <button
                type="button"
                data-testid="insert-table-btn"
                className={`format-btn ${editor.isActive("table") ? "is-active" : ""}`}
                onClick={() =>
                  editor
                    .chain()
                    .focus()
                    .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                    .run()
                }
                title="Insert Table"
                aria-label="Insert Table"
              >
                <TableIcon size={13} style={{ marginRight: 4, verticalAlign: "middle" }} />
                Table
              </button>
              <button
                type="button"
                data-testid="direction-toggle-btn"
                className={`format-btn direction-toggle-btn ${activeDirection === "rtl" ? "is-rtl" : ""}`}
                onClick={() => {
                  editor.chain().focus().toggleBlockDirection().run();
                  updateActiveDirection(editor);
                }}
                title={`Toggle Direction (Ctrl+Shift+D) - Current: ${activeDirection.toUpperCase()}`}
                aria-label={`Toggle Direction - Current: ${activeDirection.toUpperCase()}`}
              >
                <ArrowLeftRight size={13} style={{ marginRight: 4, verticalAlign: "middle" }} />
                {activeDirection === "rtl" ? "RTL" : "LTR"}
              </button>
            </div>
          )}

          {mode === "live" && editor && editor.isActive("table") && (
            <div
              className="editor-table-toolbar"
              role="toolbar"
              aria-label="Table options"
              data-testid="table-context-toolbar"
            >
              <button
                type="button"
                className="format-btn table-action-btn"
                data-testid="table-add-row-before"
                onClick={() => editor.chain().focus().addRowBefore().run()}
                title="Add Row Before"
                aria-label="Add Row Before"
              >
                + Row Above
              </button>
              <button
                type="button"
                className="format-btn table-action-btn"
                data-testid="table-add-row-after"
                onClick={() => editor.chain().focus().addRowAfter().run()}
                title="Add Row After"
                aria-label="Add Row After"
              >
                + Row Below
              </button>
              <button
                type="button"
                className="format-btn table-action-btn table-delete-btn"
                data-testid="table-delete-row"
                onClick={() => editor.chain().focus().deleteRow().run()}
                title="Delete Row"
                aria-label="Delete Row"
              >
                <Trash2 size={12} style={{ marginRight: 3, verticalAlign: "middle" }} />
                Del Row
              </button>
              <span className="toolbar-separator" />
              <button
                type="button"
                className="format-btn table-action-btn"
                data-testid="table-add-col-before"
                onClick={() => editor.chain().focus().addColumnBefore().run()}
                title="Add Column Before"
                aria-label="Add Column Before"
              >
                + Col Left
              </button>
              <button
                type="button"
                className="format-btn table-action-btn"
                data-testid="table-add-col-after"
                onClick={() => editor.chain().focus().addColumnAfter().run()}
                title="Add Column After"
                aria-label="Add Column After"
              >
                + Col Right
              </button>
              <button
                type="button"
                className="format-btn table-action-btn table-delete-btn"
                data-testid="table-delete-col"
                onClick={() => editor.chain().focus().deleteColumn().run()}
                title="Delete Column"
                aria-label="Delete Column"
              >
                <Trash2 size={12} style={{ marginRight: 3, verticalAlign: "middle" }} />
                Del Col
              </button>
              <span className="toolbar-separator" />
              <button
                type="button"
                className="format-btn table-action-btn table-danger-btn"
                data-testid="table-delete-table"
                onClick={() => editor.chain().focus().deleteTable().run()}
                title="Delete Table"
                aria-label="Delete Table"
              >
                <Trash2 size={12} style={{ marginRight: 3, verticalAlign: "middle" }} />
                Del Table
              </button>
            </div>
          )}
        </div>

        <div className="editor-status-bar">
          <span
            data-testid="save-indicator"
            role="status"
            className={`save-indicator status-${saveStatus}`}
            title={saveError || undefined}
          >
            {saveStatus === "saving" && (
              <>
                <Loader2 size={12} className="spin" style={{ marginRight: 4, verticalAlign: "middle" }} />
                Saving...
              </>
            )}
            {saveStatus === "saved" && (
              <>
                <CheckCircle2 size={12} style={{ marginRight: 4, verticalAlign: "middle" }} />
                Saved
              </>
            )}
            {saveStatus === "error" && (
              <>
                <AlertCircle size={12} style={{ marginRight: 4, verticalAlign: "middle" }} />
                Save Error
              </>
            )}
            {saveStatus === "idle" && ""}
          </span>
        </div>
      </header>

      <main className="editor-body">
        {mode === "live" ? (
          <div className="editor-live-container" data-testid="editor-live-preview">
            <EditorContent editor={editor} className="tiptap-content" />
          </div>
        ) : (
          <div className="editor-source-container">
            <textarea
              data-testid="editor-source-textarea"
              className="editor-source-textarea"
              dir="auto"
              value={sourceContent}
              onChange={handleSourceChange}
              placeholder="Type markdown here..."
              spellCheck={false}
              autoFocus
            />
          </div>
        )}
      </main>
    </div>
  );
};
