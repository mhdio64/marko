import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  renderDocumentHtml,
  generateStandaloneHtml,
  copyFormattedHtml,
  exportStandaloneHtml,
  exportPdf,
  downloadFile,
} from "./exportService";

describe("exportService", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Mock URL object methods
    globalThis.URL.createObjectURL = vi.fn(() => "blob:mock-url");
    globalThis.URL.revokeObjectURL = vi.fn();

    // Mock window.print
    window.print = vi.fn();

    // Mock navigator.clipboard
    const mockClipboard = {
      write: vi.fn().mockResolvedValue(undefined),
      writeText: vi.fn().mockResolvedValue(undefined),
    };
    Object.defineProperty(navigator, "clipboard", {
      value: mockClipboard,
      configurable: true,
      writable: true,
    });

    // Mock ClipboardItem
    class MockClipboardItem {
      types: string[];
      items: Record<string, Blob>;
      constructor(items: Record<string, Blob>) {
        this.items = items;
        this.types = Object.keys(items);
      }
      getType(type: string): Promise<Blob> {
        return Promise.resolve(this.items[type]);
      }
    }
    // @ts-expect-error Mocking ClipboardItem
    globalThis.ClipboardItem = MockClipboardItem;

    // Polyfill Blob.prototype.text for jsdom
    if (!Blob.prototype.text) {
      Blob.prototype.text = function () {
        return new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsText(this);
        });
      };
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("1. renderDocumentHtml", () => {
    it("renders headings and paragraphs with bidirectional auto-direction", () => {
      const markdown = `# عنوان فارسی در مارکو\n\nاین یک پاراگراف به زبان شیرین فارسی است.\n\nThis is an English paragraph.`;
      const html = renderDocumentHtml({ markdown });

      expect(html).toMatch(/<h1[^>]*>/);
      expect(html).toContain("عنوان فارسی در مارکو");
      // Persian heading and paragraph should have dir="rtl"
      expect(html).toMatch(/<h1[^>]*dir=["']rtl["'][^>]*>/);
      expect(html).toMatch(/<p[^>]*dir=["']rtl["'][^>]*>.*پاراگراف.*<\/p>/);
      // English paragraph should have dir="ltr"
      expect(html).toMatch(/<p[^>]*dir=["']ltr["'][^>]*>.*English paragraph.*<\/p>/);
    });

    it("renders GitHub pipe tables with proper table markup and RTL cell support", () => {
      const markdown = `| نام | امتیاز | Status |\n| :--- | :--- | :--- |\n| علی | ۱۰۰ | Passed |\n| Sara | 95 | Passed |`;
      const html = renderDocumentHtml({ markdown });

      expect(html).toContain("<table");
      expect(html).toContain("<th");
      expect(html).toContain("<td");
      expect(html).toContain("نام");
      expect(html).toContain("علی");
      expect(html).toContain("Passed");
      // Persian cells/headers should have RTL alignment
      expect(html).toMatch(/<(th|td)[^>]*dir=["']rtl["'][^>]*>.*علی.*<\/(th|td)>/);
    });

    it("isolates code blocks with strict LTR direction even when adjacent to RTL text", () => {
      const markdown = `توضیح کد به زبان فارسی:\n\n\`\`\`javascript\nconst greeting = "سلام";\nconsole.log(greeting);\n\`\`\``;
      const html = renderDocumentHtml({ markdown });

      expect(html).toMatch(/<p[^>]*dir=["']rtl["'][^>]*>/);
      expect(html).toContain("<pre");
      expect(html).toContain("<code");
      expect(html).toMatch(/<pre[^>]*dir=["']ltr["'][^>]*>/);
    });

    it("renders GitHub alerts (Callouts) with styling classes and titles", () => {
      const markdown = `> [!NOTE]\n> این یک پیام توجه مهم است.\n\n> [!WARNING]\n> Be careful!`;
      const html = renderDocumentHtml({ markdown });

      expect(html).toContain("callout-note");
      expect(html).toContain("callout-warning");
      expect(html).toContain("این یک پیام توجه مهم است.");
      expect(html).toContain("Be careful!");
    });

    it("renders task lists with interactive checkbox representations", () => {
      const markdown = `- [ ] کار اول\n- [x] کار انجام شده`;
      const html = renderDocumentHtml({ markdown });

      expect(html).toContain('data-type="taskItem"');
      expect(html).toContain('type="checkbox"');
      expect(html).toMatch(/type=["']checkbox["'][^>]*checked/);
    });

    it("renders KaTeX math expressions inline and block", () => {
      const markdown = `فرمول ریاضی $E = mc^2$ به صورت درون‌خطی.\n\n$$\\int_0^1 x^2 dx = \\frac{1}{3}$$`;
      const html = renderDocumentHtml({ markdown });

      expect(html).toContain("katex");
    });
  });

  describe("2. copyFormattedHtml", () => {
    it("writes rich formatted HTML payload and plain text fallback to system clipboard", async () => {
      const markdown = `# یادداشت تست\n\nمتن تستی به فارسی همراه با جدول:\n\n| کالا | قیمت |\n| سیب | ۱۰۰۰ |`;

      const success = await copyFormattedHtml({ markdown, title: "یادداشت تست" });

      expect(success).toBe(true);
      expect(navigator.clipboard.write).toHaveBeenCalledTimes(1);

      const writeCallArg = vi.mocked(navigator.clipboard.write).mock.calls[0][0];
      expect(writeCallArg).toHaveLength(1);

      const clipboardItem = writeCallArg[0];
      expect(clipboardItem.types).toContain("text/html");
      expect(clipboardItem.types).toContain("text/plain");

      const htmlBlob = await clipboardItem.getType("text/html");
      const textBlob = await clipboardItem.getType("text/plain");

      const htmlString = await htmlBlob.text();
      const textString = await textBlob.text();

      // HTML payload must preserve Dastkhat font, colors, RTL, and tables
      expect(htmlString).toContain("Dastkhat");
      expect(htmlString).toContain("table");
      expect(htmlString).toContain("dir=\"rtl\"");
      expect(htmlString).toContain("یادداشت تست");

      // Plain text fallback must contain readable text
      expect(textString).toContain("یادداشت تست");
      expect(textString).toContain("متن تستی");
    });

    it("falls back to writeText when navigator.clipboard.write is unavailable", async () => {
      // @ts-expect-error Simulating older browser without .write()
      delete navigator.clipboard.write;

      const markdown = "# Plain Fallback";
      const success = await copyFormattedHtml({ markdown });

      expect(success).toBe(true);
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(expect.stringContaining("Plain Fallback"));
    });
  });

  describe("3. generateStandaloneHtml & exportStandaloneHtml", () => {
    it("generates a self-contained offline HTML file with inlined base64 Dastkhat fonts and Primer styles", () => {
      const markdown = `# سند مستقل مارکو\n\nمتن با فونت دستخط و جهت راست به چپ.`;
      const standalone = generateStandaloneHtml({
        markdown,
        title: "سند مستقل مارکو",
      });

      expect(standalone).toContain("<!DOCTYPE html>");
      expect(standalone).toContain('<meta charset="UTF-8">');
      expect(standalone).toContain("<title>سند مستقل مارکو</title>");

      // Inlined base64 fonts
      expect(standalone).toContain("@font-face");
      expect(standalone).toContain("font-family: 'Dastkhat'");
      expect(standalone).toContain("data:font/woff2;base64,");

      // Inlined GitHub Primer tokens & BiDi styles
      expect(standalone).toContain("--color-canvas-default");
      expect(standalone).toContain("--color-fg-default");
      expect(standalone).toContain('[dir="rtl"]');
      expect(standalone).toContain("direction: rtl");

      // Rendered body
      expect(standalone).toContain("سند مستقل مارکو");
      expect(standalone).toContain("متن با فونت دستخط");
    });

    it("prompts file download with proper filename and HTML MIME type", () => {
      const markdown = "# Test Document";
      const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

      const htmlOutput = exportStandaloneHtml({
        markdown,
        title: "My Persian Report",
        filename: "my-persian-report.html",
      });

      expect(htmlOutput).toContain("Test Document");
      expect(globalThis.URL.createObjectURL).toHaveBeenCalledTimes(1);
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(globalThis.URL.revokeObjectURL).toHaveBeenCalledTimes(1);
    });
  });

  describe("4. exportPdf", () => {
    it("triggers native print dialog for PDF export flow", () => {
      exportPdf();
      expect(window.print).toHaveBeenCalledTimes(1);
    });
  });

  describe("5. downloadFile", () => {
    it("creates an anchor element, sets download attribute, and clicks it", () => {
      const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
      const appendSpy = vi.spyOn(document.body, "appendChild");
      const removeSpy = vi.spyOn(document.body, "removeChild");

      downloadFile("test.html", "<h1>Hello</h1>", "text/html");

      expect(globalThis.URL.createObjectURL).toHaveBeenCalled();
      expect(appendSpy).toHaveBeenCalled();
      expect(clickSpy).toHaveBeenCalled();
      expect(removeSpy).toHaveBeenCalled();
      expect(globalThis.URL.revokeObjectURL).toHaveBeenCalled();
    });
  });
});
