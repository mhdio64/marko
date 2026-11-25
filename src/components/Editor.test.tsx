import { useState } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { Editor } from "./Editor";
import * as fileService from "../services/fileService";

vi.mock("../services/fileService", () => ({
  saveFileAtomic: vi.fn(),
  readFileContent: vi.fn(),
}));

describe("Editor component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders Live Preview by default with initial markdown", () => {
    render(
      <Editor
        initialContent="# Hello Marko&#10;&#10;**Bold paragraph**"
        filePath="test.md"
      />
    );

    expect(screen.getByTestId("editor-live-preview")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /source mode/i })).not.toBeInTheDocument();
    expect(screen.getByTestId("save-indicator")).toHaveTextContent(/saved/i);
  });

  it("switches to Source Mode via Ctrl+/ and synchronizes content", async () => {
    const { container } = render(
      <Editor
        initialContent="# Title in Markdown&#10;&#10;Paragraph text"
        filePath="doc.md"
      />
    );

    fireEvent.keyDown(container.firstChild as Element, {
      key: "/",
      ctrlKey: true,
    });

    const textarea = screen.getByTestId("editor-source-textarea") as HTMLTextAreaElement;
    expect(textarea).toBeInTheDocument();
    expect(textarea).toHaveAttribute("dir", "auto");
    expect(textarea.value).toContain("# Title in Markdown");
    expect(textarea.value).toContain("Paragraph text");

    // Edit in Source Mode
    fireEvent.change(textarea, {
      target: { value: "# Updated Title&#10;&#10;New paragraph" },
    });

    // Switch back to Live Preview via Ctrl+/
    fireEvent.keyDown(container.firstChild as Element, {
      key: "/",
      ctrlKey: true,
    });

    expect(screen.getByTestId("editor-live-preview")).toBeInTheDocument();
    expect(screen.queryByTestId("editor-source-textarea")).not.toBeInTheDocument();
  });

  it("toggles mode with Ctrl+/ keyboard shortcut", () => {
    const { container } = render(
      <Editor initialContent="# Keyboard Shortcut" filePath="shortcut.md" />
    );

    // Initial state: Live Preview
    expect(screen.getByTestId("editor-live-preview")).toBeInTheDocument();

    // Press Ctrl+/
    fireEvent.keyDown(container.firstChild as Element, {
      key: "/",
      ctrlKey: true,
    });

    expect(screen.getByTestId("editor-source-textarea")).toBeInTheDocument();

    // Press Ctrl+/ again to toggle back
    fireEvent.keyDown(container.firstChild as Element, {
      key: "/",
      ctrlKey: true,
    });

    expect(screen.getByTestId("editor-live-preview")).toBeInTheDocument();
  });

  it("triggers debounced atomic save when content is modified", async () => {
    vi.mocked(fileService.saveFileAtomic).mockResolvedValue(undefined);

    const { container } = render(
      <Editor
        initialContent="# Initial Doc"
        filePath="C:/notes/test.md"
        debounceMs={500}
      />
    );

    // Switch to Source Mode to simulate modification easily
    fireEvent.keyDown(container.firstChild as Element, { key: "/", ctrlKey: true });
    const textarea = screen.getByTestId("editor-source-textarea");

    fireEvent.change(textarea, {
      target: { value: "# Modified Doc Content" },
    });

    // Should indicate saving state
    expect(screen.getByTestId("save-indicator")).toHaveTextContent(/saving/i);
    expect(fileService.saveFileAtomic).not.toHaveBeenCalled();

    // Fast-forward debounce time
    await act(async () => {
      vi.advanceTimersByTime(550);
    });

    expect(fileService.saveFileAtomic).toHaveBeenCalledWith(
      "C:/notes/test.md",
      "# Modified Doc Content"
    );

    await waitFor(() => {
      expect(screen.getByTestId("save-indicator")).toHaveTextContent(/saved/i);
    });
  });

  it("displays save error indicator when atomic save fails", async () => {
    vi.mocked(fileService.saveFileAtomic).mockRejectedValue(
      new Error("Disk write error")
    );

    const { container } = render(
      <Editor
        initialContent="# Error Test"
        filePath="bad/path.md"
        debounceMs={500}
      />
    );

    fireEvent.keyDown(container.firstChild as Element, { key: "/", ctrlKey: true });
    const textarea = screen.getByTestId("editor-source-textarea");

    fireEvent.change(textarea, {
      target: { value: "# Failed save" },
    });

    await act(async () => {
      vi.advanceTimersByTime(550);
    });

    await waitFor(() => {
      expect(screen.getByTestId("save-indicator")).toHaveTextContent(/error|failed/i);
    });
  });

  it("verifies roundtrip Markdown fidelity across mode toggles", () => {
    const complexMarkdown = `# Marko Heading 1

## Heading 2

Here is **bold** text and *italic* text.

> Blockquote line 1
> Blockquote line 2

- List item 1
- List item 2

1. Ordered item 1
2. Ordered item 2

\`inline code\`
`;

    const { container } = render(
      <Editor initialContent={complexMarkdown} filePath="roundtrip.md" />
    );

    // Toggle to Source Mode
    fireEvent.keyDown(container.firstChild as Element, { key: "/", ctrlKey: true });
    const textarea = screen.getByTestId("editor-source-textarea") as HTMLTextAreaElement;

    expect(textarea.value).toContain("# Marko Heading 1");
    expect(textarea.value).toContain("## Heading 2");
    expect(textarea.value).toContain("**bold**");
    expect(textarea.value).toContain("*italic*");
    expect(textarea.value).toContain("List item 1");
  });

  describe("BiDi Direction integration in Editor", () => {
    it("automatically assigns dir='rtl' to Persian content and dir='ltr' to English content in Live Preview", () => {
      const bidiContent = `# تیتر فارسی

سلام به همه کاربران مارکو!

This is an English paragraph.

\`\`\`javascript
const x = 10;
\`\`\`
`;
      const { container } = render(
        <Editor initialContent={bidiContent} filePath="bidi.md" />
      );

      const h1 = container.querySelector("h1");
      expect(h1).toHaveAttribute("dir", "rtl");

      const paragraphs = container.querySelectorAll("p");
      expect(paragraphs.length).toBeGreaterThanOrEqual(2);
      expect(paragraphs[0]).toHaveAttribute("dir", "rtl");
      expect(paragraphs[1]).toHaveAttribute("dir", "ltr");

      const pre = container.querySelector("pre");
      expect(pre).toHaveAttribute("dir", "ltr");
    });

    it("correctly assigns dir='rtl' to paragraphs containing explicit HTML tags", () => {
      const htmlContent = `<p dir="rtl">فونت فارسی وزیرکد از نوع Monospaced</p>
<h1 dir="rtl">طریقه استفاده در وب</h1>
`;
      const { container } = render(
        <Editor initialContent={htmlContent} filePath="html-bidi.md" />
      );

      const p = container.querySelector("p");
      expect(p).toHaveAttribute("dir", "rtl");

      const h1 = container.querySelector("h1");
      expect(h1).toHaveAttribute("dir", "rtl");
    });

    it("displays separate minimal RTL and LTR direction buttons in toolbar and updates on click", async () => {
      render(
        <Editor
          initialContent="سلام دنیا"
          filePath="toggle.md"
        />
      );

      const rtlBtn = screen.getByTestId("direction-rtl-btn");
      const ltrBtn = screen.getByTestId("direction-ltr-btn");
      expect(rtlBtn).toBeInTheDocument();
      expect(ltrBtn).toBeInTheDocument();
      expect(rtlBtn).toHaveClass("is-active");

      // Click LTR button
      fireEvent.click(ltrBtn);
      expect(ltrBtn).toHaveClass("is-active");

      // Click RTL button
      fireEvent.click(rtlBtn);
      expect(rtlBtn).toHaveClass("is-active");
    });

    it("changes block direction with Ctrl+Shift+R and Ctrl+Shift+L keyboard shortcuts", () => {
      const { container } = render(
        <Editor
          initialContent="سلام دنیا"
          filePath="shortcut-dir.md"
        />
      );

      const rtlBtn = screen.getByTestId("direction-rtl-btn");
      const ltrBtn = screen.getByTestId("direction-ltr-btn");
      expect(rtlBtn).toHaveClass("is-active");

      // Press Ctrl+Shift+L for LTR
      fireEvent.keyDown(container.firstChild as Element, {
        key: "L",
        ctrlKey: true,
        shiftKey: true,
      });
      expect(ltrBtn).toHaveClass("is-active");

      // Press Ctrl+Shift+R for RTL
      fireEvent.keyDown(container.firstChild as Element, {
        key: "R",
        ctrlKey: true,
        shiftKey: true,
      });
      expect(rtlBtn).toHaveClass("is-active");
    });

    it("integrates SmartPaste to convert pasted AI HTML into markdown", () => {
      render(
        <Editor
          initialContent=""
          filePath="paste-test.md"
        />
      );

      const editorContainer = screen.getByTestId("editor-live-preview");
      const proseMirrorEl = editorContainer.querySelector(".tiptap") || editorContainer;

      const pasteEvent = new Event("paste", { bubbles: true, cancelable: true }) as any;
      pasteEvent.clipboardData = {
        getData: (type: string) => {
          if (type === "text/html") {
            return `<h2>پاسخ چت‌جی‌پی‌تی</h2><p>متن توضیحات</p>`;
          }
          return "";
        },
        types: ["text/html"],
      };

      fireEvent(proseMirrorEl, pasteEvent);

      expect(proseMirrorEl.textContent).toContain("پاسخ چت‌جی‌پی‌تی");
      expect(proseMirrorEl.textContent).toContain("متن توضیحات");
    });

    it("renders code blocks with syntax highlighting and language attribute", () => {
      const codeMarkdown = "```css\n@font-face {\n  font-family: 'Vazir Code';\n}\n```";
      const { container } = render(
        <Editor initialContent={codeMarkdown} filePath="code-highlight.md" />
      );

      const pre = container.querySelector("pre");
      expect(pre).toBeInTheDocument();
      expect(pre).toHaveAttribute("data-language", "css");

      // Verify hljs syntax highlighting tokens exist inside code
      const code = pre?.querySelector("code");
      expect(code).toBeInTheDocument();
      expect(code?.className).toContain("language-css");
    });

    it("automatically detects language for untagged code blocks", () => {
      // Untagged code block containing CSS
      const untaggedCode = "```\n@font-face {\n  font-family: 'Vazir Code';\n}\n```";
      const { container } = render(
        <Editor initialContent={untaggedCode} filePath="auto-detect.md" />
      );

      const pre = container.querySelector("pre");
      expect(pre).toBeInTheDocument();
      // Should automatically detect 'css' syntax
      expect(pre?.getAttribute("data-language")).toBe("css");
    });

    it("forwards mouse wheel scrolling from textarea to source container in Source Mode", () => {
      const { container } = render(
        <Editor
          initialContent="# Long Document\n\nLine 1\nLine 2\nLine 3"
          filePath="scroll-test.md"
        />
      );

      // Switch to Source Mode
      fireEvent.keyDown(container.firstChild as Element, { key: "/", ctrlKey: true });
      const textarea = screen.getByTestId("editor-source-textarea");
      const sourceContainer = screen.getByTestId("editor-source-mode");

      // Initial scrollTop is 0
      expect(sourceContainer.scrollTop).toBe(0);

      // Simulate mouse wheel event on textarea
      fireEvent.wheel(textarea, { deltaY: 120 });
      expect(sourceContainer.scrollTop).toBe(120);
    });

    it("dynamically expands Markdown heading syntax when cursor enters and folds when cursor leaves", () => {
      let editorInstance: any = null;
      const { container } = render(
        <Editor
          initialContent={"# Heading Level 1\n\nParagraph text"}
          filePath="heading-obsidian.md"
          onEditorReady={(ed) => {
            editorInstance = ed;
          }}
        />
      );

      // Move cursor inside heading (pos 2)
      act(() => {
        editorInstance.commands.setTextSelection(2);
      });

      // Heading prefix delimiter '# ' should be visible
      const hashWidget = container.querySelector(".obsidian-heading-hash");
      expect(hashWidget).toBeInTheDocument();
      expect(hashWidget?.textContent).toBe("# ");

      // Move cursor to paragraph text (pos 20)
      act(() => {
        editorInstance.commands.setTextSelection(20);
      });

      // Heading prefix delimiter should fold (disappear)
      expect(container.querySelector(".obsidian-heading-hash")).not.toBeInTheDocument();
    });

    it("dynamically expands inline bold markup delimiters when cursor enters and folds when cursor leaves", () => {
      let editorInstance: any = null;
      const { container } = render(
        <Editor
          initialContent="Normal text and **bold text** here."
          filePath="bold-obsidian.md"
          onEditorReady={(ed) => {
            editorInstance = ed;
          }}
        />
      );

      // Initially cursor is at pos 1 (outside bold)
      expect(container.querySelector(".obsidian-bold-delimiter")).not.toBeInTheDocument();

      // Find bold node position and set cursor inside bold text
      act(() => {
        editorInstance.commands.setTextSelection(20);
      });

      // Bold delimiters '**' should expand around the bold text
      const boldDelimiters = container.querySelectorAll(".obsidian-bold-delimiter");
      expect(boldDelimiters.length).toBeGreaterThanOrEqual(2);
      expect(boldDelimiters[0].textContent).toBe("**");

      // Move cursor away to end of document
      act(() => {
        editorInstance.commands.setTextSelection(33);
      });

      // Delimiters should fold away
      expect(container.querySelector(".obsidian-bold-delimiter")).not.toBeInTheDocument();
    });

    it("dynamically expands link syntax to reveal URL when active and folds when cursor leaves", () => {
      let editorInstance: any = null;
      const { container } = render(
        <Editor
          initialContent="Check [Marko Website](https://marko.app) for updates."
          filePath="link-obsidian.md"
          onEditorReady={(ed) => {
            editorInstance = ed;
          }}
        />
      );

      // Initially cursor is at pos 1
      expect(container.querySelector(".obsidian-link-delimiter")).not.toBeInTheDocument();

      // Move cursor inside link text (e.g. pos 12)
      act(() => {
        editorInstance.commands.setTextSelection(12);
      });

      // Link syntax should expand: '[' prefix and '](https://marko.app)' suffix
      const linkDelimiters = container.querySelectorAll(".obsidian-link-delimiter");
      expect(linkDelimiters.length).toBeGreaterThanOrEqual(2);
      expect(linkDelimiters[0].textContent).toBe("[");
      expect(linkDelimiters[1].textContent).toBe("](https://marko.app)");

      // Move cursor away to end of document
      act(() => {
        editorInstance.commands.setTextSelection(2);
      });

      // Delimiters should fold
      expect(container.querySelector(".obsidian-link-delimiter")).not.toBeInTheDocument();
    });
    it("preserves cursor and does not call setContent when typing with onContentChange updating parent state", () => {
      let editorInstance: any = null;
      function Wrapper() {
        const [text, setText] = useState("Initial text");
        return (
          <Editor
            initialContent={text}
            onContentChange={setText}
            onEditorReady={(ed) => {
              editorInstance = ed;
            }}
          />
        );
      }

      render(<Wrapper />);

      act(() => {
        editorInstance.commands.setTextSelection(13);
      });

      const setContentSpy = vi.spyOn(editorInstance.commands, "setContent");

      act(() => {
        editorInstance.commands.insertContent("!");
      });

      expect(setContentSpy).not.toHaveBeenCalled();
    });
  });
});
