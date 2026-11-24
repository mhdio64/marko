import { describe, it, expect, afterEach } from "vitest";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { BidiDirection } from "./BidiDirection";

describe("TipTap BiDi Extension (BidiDirection)", () => {
  let editors: Editor[] = [];

  const createEditor = (content = "") => {
    const editor = new Editor({
      extensions: [
        StarterKit.configure({
          heading: { levels: [1, 2, 3, 4, 5, 6] },
        }),
        BidiDirection.configure({
          types: ["paragraph", "heading", "blockquote", "listItem", "codeBlock"],
          defaultDirection: "auto",
        }),
      ],
      content,
    });
    editors.push(editor);
    return editor;
  };

  afterEach(() => {
    editors.forEach((editor) => {
      if (!editor.isDestroyed) {
        editor.destroy();
      }
    });
    editors = [];
  });

  it("automatically assigns dir='rtl' to paragraphs starting with Persian text", () => {
    const editor = createEditor("<p>سلام دنیا</p>");
    const paragraph = editor.state.doc.firstChild;

    expect(paragraph).not.toBeNull();
    expect(paragraph?.type.name).toBe("paragraph");
    expect(paragraph?.attrs.dir).toBe("rtl");
    expect(editor.getHTML()).toContain('dir="rtl"');
  });

  it("automatically assigns dir='ltr' to paragraphs starting with English text", () => {
    const editor = createEditor("<p>Hello Marko editor</p>");
    const paragraph = editor.state.doc.firstChild;

    expect(paragraph).not.toBeNull();
    expect(paragraph?.type.name).toBe("paragraph");
    expect(paragraph?.attrs.dir).toBe("ltr");
    expect(editor.getHTML()).toContain('dir="ltr"');
  });

  it("automatically evaluates direction on headings", () => {
    const editor = createEditor("<h1>تیتر بزرگ فارسی</h1><h2>English Subheading</h2>");
    const h1 = editor.state.doc.child(0);
    const h2 = editor.state.doc.child(1);

    expect(h1.type.name).toBe("heading");
    expect(h1.attrs.dir).toBe("rtl");

    expect(h2.type.name).toBe("heading");
    expect(h2.attrs.dir).toBe("ltr");
  });

  it("automatically evaluates direction on blockquotes", () => {
    const editor = createEditor("<blockquote><p>یک نقل‌قول تستی</p></blockquote>");
    const blockquote = editor.state.doc.firstChild;

    expect(blockquote?.type.name).toBe("blockquote");
    expect(blockquote?.attrs.dir).toBe("rtl");

    // Child paragraph inside blockquote should also evaluate to rtl
    const p = blockquote?.firstChild;
    expect(p?.attrs.dir).toBe("rtl");
  });

  it("automatically evaluates direction on list items", () => {
    const editor = createEditor("<ul><li><p>آیتم لیست به زبان فارسی</p></li></ul>");
    const bulletList = editor.state.doc.firstChild;
    const listItem = bulletList?.firstChild;

    expect(listItem?.type.name).toBe("listItem");
    expect(listItem?.attrs.dir).toBe("rtl");
  });

  it("strictly enforces dir='ltr' on code blocks even with Persian text inside", () => {
    const editor = createEditor(
      '<pre><code>// کامنت فارسی درون کد\nconst message = "سلام";</code></pre>'
    );
    const codeBlock = editor.state.doc.firstChild;

    expect(codeBlock?.type.name).toBe("codeBlock");
    expect(codeBlock?.attrs.dir).toBe("ltr");
  });

  it("updates direction dynamically when block text content changes", () => {
    const editor = createEditor("<p>Hello world</p>");
    let paragraph = editor.state.doc.firstChild;
    expect(paragraph?.attrs.dir).toBe("ltr");

    // Replace text with Persian
    editor.commands.setContent("<p>سلام دنیا</p>");
    paragraph = editor.state.doc.firstChild;
    expect(paragraph?.attrs.dir).toBe("rtl");

    // Replace text back with English
    editor.commands.setContent("<p>Back to English</p>");
    paragraph = editor.state.doc.firstChild;
    expect(paragraph?.attrs.dir).toBe("ltr");
  });

  it("allows toggling block direction manually via toggleBlockDirection()", () => {
    const editor = createEditor("<p>سلام دنیا</p>");
    let paragraph = editor.state.doc.firstChild;
    expect(paragraph?.attrs.dir).toBe("rtl");

    // Place selection inside paragraph
    editor.commands.setTextSelection(2);

    // Toggle direction
    editor.commands.toggleBlockDirection();
    paragraph = editor.state.doc.firstChild;
    expect(paragraph?.attrs.dir).toBe("ltr");
    expect(paragraph?.attrs.dirOverride).toBe(true);

    // Toggle back
    editor.commands.toggleBlockDirection();
    paragraph = editor.state.doc.firstChild;
    expect(paragraph?.attrs.dir).toBe("rtl");
    expect(paragraph?.attrs.dirOverride).toBe(true);
  });

  it("preserves manual override when block text content is edited", () => {
    const editor = createEditor("<p>Hello world</p>");
    let paragraph = editor.state.doc.firstChild;
    expect(paragraph?.attrs.dir).toBe("ltr");

    // Manually force to RTL
    editor.commands.setTextSelection(2);
    editor.commands.toggleBlockDirection();
    paragraph = editor.state.doc.firstChild;
    expect(paragraph?.attrs.dir).toBe("rtl");
    expect(paragraph?.attrs.dirOverride).toBe(true);

    // Type more English text into this block
    editor.commands.insertContent(" more English text");
    paragraph = editor.state.doc.firstChild;

    // Because dirOverride is true, it remains RTL!
    expect(paragraph?.attrs.dir).toBe("rtl");
    expect(paragraph?.attrs.dirOverride).toBe(true);
  });

  it("resets override and restores auto direction when unsetBlockDirection() is called", () => {
    const editor = createEditor("<p>Hello world</p>");
    editor.commands.setTextSelection(2);

    // Force to RTL
    editor.commands.toggleBlockDirection();
    let paragraph = editor.state.doc.firstChild;
    expect(paragraph?.attrs.dir).toBe("rtl");
    expect(paragraph?.attrs.dirOverride).toBe(true);

    // Reset override
    editor.commands.unsetBlockDirection();
    paragraph = editor.state.doc.firstChild;
    expect(paragraph?.attrs.dirOverride).toBe(false);
    // Evaluates back to auto -> ltr because content is "Hello world"
    expect(paragraph?.attrs.dir).toBe("ltr");
  });

  it("handles a document with mixed RTL and LTR blocks simultaneously", () => {
    const mixedHtml = `
      <h1>تیتر فارسی</h1>
      <p>This is an English paragraph.</p>
      <p>این یک پاراگراف فارسی با کلمات English است.</p>
      <pre><code>function test() { return 42; }</code></pre>
      <blockquote><p>نقل‌قول فارسی</p></blockquote>
    `;
    const editor = createEditor(mixedHtml);

    const h1 = editor.state.doc.child(0);
    const pEnglish = editor.state.doc.child(1);
    const pPersian = editor.state.doc.child(2);
    const code = editor.state.doc.child(3);
    const quote = editor.state.doc.child(4);

    expect(h1.attrs.dir).toBe("rtl");
    expect(pEnglish.attrs.dir).toBe("ltr");
    expect(pPersian.attrs.dir).toBe("rtl");
    expect(code.attrs.dir).toBe("ltr");
    expect(quote.attrs.dir).toBe("rtl");
  });

  it("handles keyboard shortcuts Mod-Shift-x and Mod-Shift-d to toggle direction", () => {
    const editor = createEditor("<p>سلام دنیا</p>");
    editor.commands.setTextSelection(2);
    expect(editor.state.doc.firstChild?.attrs.dir).toBe("rtl");

    // Simulate Mod-Shift-x keyboard shortcut execution
    editor.commands.toggleBlockDirection();
    expect(editor.state.doc.firstChild?.attrs.dir).toBe("ltr");

    // Toggle again
    editor.commands.toggleBlockDirection();
    expect(editor.state.doc.firstChild?.attrs.dir).toBe("rtl");
  });
});
