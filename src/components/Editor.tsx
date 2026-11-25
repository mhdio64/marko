import React, { useState, useEffect, useRef, useCallback } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import { mergeAttributes } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { createLowlight, common } from "lowlight";
import { Markdown } from "tiptap-markdown";
import { BidiDirection } from "../extensions/BidiDirection";
import { SmartPaste } from "../extensions/SmartPaste";
import { Table, TableRow, TableCell, TableHeader } from "../extensions/Table";
import { Callout } from "../extensions/Callout";
import { TaskList, TaskItem } from "../extensions/TaskList";
import { MathInline, MathBlock } from "../extensions/Math";
import { Frontmatter } from "../extensions/Frontmatter";
import { ObsidianLivePreview } from "../extensions/ObsidianLivePreview";
import { detectDirection } from "../utils/bidi";
import { saveFileAtomic } from "../services/fileService";
import {
  Eye,
  Code,
  Bold,
  Italic,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Quote,
  SquareCode,
  Table as TableIcon,
  AlignRight,
  AlignLeft,
  Trash2,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import "./Editor.css";
import "../styles/extendedSyntax.css";

const lowlight = createLowlight(common);

const CustomCodeBlockLowlight = CodeBlockLowlight.extend({
  renderHTML({ node, HTMLAttributes }) {
    let lang = node.attrs.language;
    if (!lang) {
      try {
        const detected = lowlight.highlightAuto(node.textContent);
        if (detected.data?.language) {
          lang = detected.data.language;
        }
      } catch {
        // graceful fallback if auto-detection throws
      }
    }
    return [
      "pre",
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        "data-language": lang || "code",
      }),
      [
        "code",
        {
          class: lang
            ? `${this.options.languageClassPrefix}${lang}`
            : null,
        },
        0,
      ],
    ];
  },
});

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

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const sourceContainerRef = useRef<HTMLDivElement>(null);
  const previousInitialContentRef = useRef(initialContent);

  const adjustTextareaHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const minH = typeof window !== "undefined" ? window.innerHeight - 160 : 300;
    el.style.height = `${Math.max(el.scrollHeight, minH)}px`;
  }, []);

  useEffect(() => {
    if (mode === "source") {
      adjustTextareaHeight();
      window.addEventListener("resize", adjustTextareaHeight);
      return () => {
        window.removeEventListener("resize", adjustTextareaHeight);
      };
    }
  }, [mode, sourceContent, adjustTextareaHeight]);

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

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestContentRef = useRef(initialContent);
  const filePathRef = useRef(filePath);
  filePathRef.current = filePath;

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
        codeBlock: false,
      }),
      CustomCodeBlockLowlight.configure({
        lowlight,
        defaultLanguage: null,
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
        html: true,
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
      ObsidianLivePreview,
    ],
    content: initialContent,
    onUpdate: ({ editor }) => {
      const markdownStorage = (editor.storage as Record<string, any>).markdown;
      const md =
        typeof markdownStorage?.getMarkdown === "function"
          ? markdownStorage.getMarkdown()
          : editor.getText();
      latestContentRef.current = md;
      previousInitialContentRef.current = md;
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
      updateActiveDirection(editor);
      onEditorReady?.(editor);
    }
  }, [editor, onEditorReady, updateActiveDirection]);

  // Synchronize only when initialContent prop genuinely changes from outside
  useEffect(() => {
    if (
      initialContent !== undefined &&
      initialContent !== latestContentRef.current &&
      initialContent !== previousInitialContentRef.current
    ) {
      previousInitialContentRef.current = initialContent;
      latestContentRef.current = initialContent;
      setSourceContent(initialContent);
      if (editor && !editor.isDestroyed) {
        editor.commands.setContent(initialContent);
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
        (e.key === "R" || e.key === "r")
      ) {
        if (mode === "live" && editor && !editor.isDestroyed) {
          e.preventDefault();
          e.stopPropagation();
          editor.chain().focus().setBlockDirection("rtl").run();
          setActiveDirection("rtl");
        }
      } else if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        (e.key === "L" || e.key === "l")
      ) {
        if (mode === "live" && editor && !editor.isDestroyed) {
          e.preventDefault();
          e.stopPropagation();
          editor.chain().focus().setBlockDirection("ltr").run();
          setActiveDirection("ltr");
        }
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
    adjustTextareaHeight();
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
            className={`editor-toolbar-btn mode-toggle-btn ${mode === "source" ? "is-active" : ""}`}
            onClick={toggleMode}
            title={
              mode === "live"
                ? "Switch to Source Mode (Ctrl+/)"
                : "Switch to Live Preview (Ctrl+/)"
            }
            aria-label={mode === "live" ? "Switch to Source Mode" : "Switch to Live Preview"}
            data-testid="mode-toggle-btn"
          >
            {mode === "live" ? <Code size={13} /> : <Eye size={13} />}
          </button>

          <span className="toolbar-divider" />

          {mode === "live" && editor && (
            <div className="editor-format-group" role="toolbar" aria-label="Formatting options">
              <button
                type="button"
                className={`format-btn ${editor.isActive("bold") ? "is-active" : ""}`}
                onClick={() => editor.chain().focus().toggleBold().run()}
                title="Bold (Ctrl+B)"
                aria-label="Bold"
              >
                <Bold size={13} />
              </button>
              <button
                type="button"
                className={`format-btn ${editor.isActive("italic") ? "is-active" : ""}`}
                onClick={() => editor.chain().focus().toggleItalic().run()}
                title="Italic (Ctrl+I)"
                aria-label="Italic"
              >
                <Italic size={13} />
              </button>
              <button
                type="button"
                className={`format-btn ${editor.isActive("heading", { level: 1 }) ? "is-active" : ""}`}
                onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                title="Heading 1"
                aria-label="Heading 1"
              >
                <Heading1 size={13} />
              </button>
              <button
                type="button"
                className={`format-btn ${editor.isActive("heading", { level: 2 }) ? "is-active" : ""}`}
                onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                title="Heading 2"
                aria-label="Heading 2"
              >
                <Heading2 size={13} />
              </button>

              <span className="toolbar-divider" />

              <button
                type="button"
                className={`format-btn ${editor.isActive("bulletList") ? "is-active" : ""}`}
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                title="Bullet List"
                aria-label="Bullet List"
              >
                <List size={13} />
              </button>
              <button
                type="button"
                className={`format-btn ${editor.isActive("orderedList") ? "is-active" : ""}`}
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                title="Numbered List"
                aria-label="Numbered List"
              >
                <ListOrdered size={13} />
              </button>
              <button
                type="button"
                className={`format-btn ${editor.isActive("blockquote") ? "is-active" : ""}`}
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
                title="Blockquote"
                aria-label="Blockquote"
              >
                <Quote size={13} />
              </button>
              <button
                type="button"
                className={`format-btn ${editor.isActive("codeBlock") ? "is-active" : ""}`}
                onClick={() => editor.chain().focus().toggleCodeBlock().run()}
                title="Code Block"
                aria-label="Code Block"
              >
                <SquareCode size={13} />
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
                <TableIcon size={13} />
              </button>

              <span className="toolbar-divider" />

              <button
                type="button"
                data-testid="direction-rtl-btn"
                className={`format-btn direction-btn ${activeDirection === "rtl" ? "is-active is-rtl" : ""}`}
                onClick={() => {
                  editor.chain().focus().setBlockDirection("rtl").run();
                  setActiveDirection("rtl");
                }}
                title="Right-to-Left / راست‌چین (Ctrl+Shift+R)"
                aria-label="Right-to-Left Direction"
              >
                <AlignRight size={13} />
              </button>
              <button
                type="button"
                data-testid="direction-ltr-btn"
                className={`format-btn direction-btn ${activeDirection === "ltr" ? "is-active is-ltr" : ""}`}
                onClick={() => {
                  editor.chain().focus().setBlockDirection("ltr").run();
                  setActiveDirection("ltr");
                }}
                title="Left-to-Right / چپ‌چین (Ctrl+Shift+L)"
                aria-label="Left-to-Right Direction"
              >
                <AlignLeft size={13} />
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
          <div
            className="editor-live-container"
            data-testid="editor-live-preview"
          >
            <div className="editor-reading-column">
              <EditorContent editor={editor} className="tiptap-content" />
            </div>
          </div>
        ) : (
          <div
            ref={sourceContainerRef}
            className="editor-source-container"
            data-testid="editor-source-mode"
          >
            <div className="editor-reading-column">
              <textarea
                ref={textareaRef}
                data-testid="editor-source-textarea"
                className="editor-source-textarea"
                dir="auto"
                value={sourceContent}
                onChange={handleSourceChange}
                onWheel={(e) => {
                  if (sourceContainerRef.current) {
                    sourceContainerRef.current.scrollTop += e.deltaY;
                  }
                }}
                placeholder="Type markdown here..."
                spellCheck={false}
                autoFocus
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
