import { describe, it, expect, afterEach } from "vitest";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "tiptap-markdown";
import { BidiDirection } from "./BidiDirection";
import { SmartPaste } from "./SmartPaste";

describe("TipTap SmartPaste Extension", () => {
  let editors: Editor[] = [];

  const createEditor = (content = "") => {
    const editor = new Editor({
      extensions: [
        StarterKit.configure({
          heading: { levels: [1, 2, 3, 4, 5, 6] },
        }),
        Markdown.configure({
          html: false,
          transformPastedText: true,
          transformCopiedText: true,
        }),
        BidiDirection.configure({
          types: ["paragraph", "heading", "blockquote", "listItem", "codeBlock"],
          defaultDirection: "auto",
        }),
        SmartPaste,
      ],
      content,
    });
    editors.push(editor);
    return editor;
  };

  const dispatchPasteEvent = (
    editor: Editor,
    data: { html?: string; text?: string },
    shiftKey = false
  ) => {
    const event = new Event("paste", { bubbles: true, cancelable: true }) as any;
    event.shiftKey = shiftKey;
    event.clipboardData = {
      getData: (type: string) => {
        if (type === "text/html") return data.html || "";
        if (type === "text/plain") return data.text || "";
        return "";
      },
      types: [
        ...(data.html ? ["text/html"] : []),
        ...(data.text ? ["text/plain"] : []),
      ],
    };

    // Trigger handlePaste on ProseMirror view
    const handled = editor.view.someProp("handlePaste", (f) =>
      f(editor.view, event, null as any)
    );
    return Boolean(handled);
  };

  afterEach(() => {
    editors.forEach((editor) => {
      if (!editor.isDestroyed) {
        editor.destroy();
      }
    });
    editors = [];
  });

  it("intercepts rich HTML paste, converts through smartPaste, and inserts parsed markdown", () => {
    const editor = createEditor("");

    const chatGptHtml = `
<div class="chatgpt-response">
  <h2>عنوان آزمایشی</h2>
  <p>متن به همراه <strong>پررنگ</strong></p>
  <div class="code-header"><span>python</span><button>Copy code</button></div>
  <pre><code class="language-python">print("Hello World")</code></pre>
</div>
`;

    const handled = dispatchPasteEvent(editor, {
      html: chatGptHtml,
      text: "Fallback plain text",
    });

    expect(handled).toBe(true);

    const doc = editor.state.doc;
    // Check heading
    const h2 = doc.child(0);
    expect(h2.type.name).toBe("heading");
    expect(h2.attrs.level).toBe(2);
    expect(h2.textContent).toBe("عنوان آزمایشی");

    // Check paragraph
    const p = doc.child(1);
    expect(p.type.name).toBe("paragraph");
    expect(p.textContent).toBe("متن به همراه پررنگ");

    // Check code block
    const code = doc.child(2);
    expect(code.type.name).toBe("codeBlock");
    expect(code.textContent).toContain('print("Hello World")');
  });

  it("triggers BidiDirection on pasted blocks so Persian becomes RTL and English becomes LTR", () => {
    const editor = createEditor("");

    const mixedHtml = `
<div>
  <p>این یک پاراگراف کاملا فارسی است که باید راست‌چین شود.</p>
  <p>This is an English paragraph that must remain left-to-right.</p>
  <pre><code class="language-javascript">console.log("English code");</code></pre>
</div>
`;

    dispatchPasteEvent(editor, { html: mixedHtml });

    const doc = editor.state.doc;
    const persianP = doc.child(0);
    const englishP = doc.child(1);
    const codeBlock = doc.child(2);

    expect(persianP.type.name).toBe("paragraph");
    expect(persianP.attrs.dir).toBe("rtl");

    expect(englishP.type.name).toBe("paragraph");
    expect(englishP.attrs.dir).toBe("ltr");

    expect(codeBlock.type.name).toBe("codeBlock");
    expect(codeBlock.attrs.dir).toBe("ltr");
  });

  it("bypasses HTML conversion when Shift key is held (Ctrl+Shift+V) and pastes raw plain text", () => {
    const editor = createEditor("");

    const richHtml = "<h1>HTML Heading That Must Be Bypassed</h1><p>HTML paragraph</p>";
    const rawText = "### Raw Markdown Not Parsed As Heading";

    const handled = dispatchPasteEvent(
      editor,
      {
        html: richHtml,
        text: rawText,
      },
      true // shiftKey = true
    );

    expect(handled).toBe(true);

    const doc = editor.state.doc;
    // When bypassed, HTML heading is not used.
    expect(editor.getText()).not.toContain("HTML Heading That Must Be Bypassed");
    expect(editor.getText()).toContain("### Raw Markdown Not Parsed As Heading");

    // And it should NOT create an H3 heading; it must remain a normal paragraph with raw text
    const firstNode = doc.child(0);
    expect(firstNode.type.name).toBe("paragraph");
    expect(firstNode.textContent).toBe("### Raw Markdown Not Parsed As Heading");
  });

  it("pastes multi-line plain text when Shift key is held", () => {
    const editor = createEditor("");

    const multiLineText = "First Line\n\nSecond Line";

    const handled = dispatchPasteEvent(
      editor,
      {
        html: "<p>Bypassed</p>",
        text: multiLineText,
      },
      true
    );

    expect(handled).toBe(true);
    expect(editor.getText()).toContain("First Line");
    expect(editor.getText()).toContain("Second Line");
  });

  it("allows default paste to proceed when clipboard has only plain text and shiftKey is false", () => {
    const editor = createEditor("");

    const handled = dispatchPasteEvent(
      editor,
      {
        text: "Just standard plain text",
      },
      false
    );

    // Should return false so ProseMirror / tiptap-markdown handles standard plain text paste
    expect(handled).toBe(false);
  });
});
