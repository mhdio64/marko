import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "tiptap-markdown";
import { BidiDirection } from "../extensions/BidiDirection";
import { Table, TableRow, TableCell, TableHeader } from "../extensions/Table";
import { Callout, CALLOUT_ICONS, CALLOUT_TITLES, CalloutType } from "../extensions/Callout";
import { TaskList, TaskItem } from "../extensions/TaskList";
import { MathInline, MathBlock } from "../extensions/Math";
import { Frontmatter } from "../extensions/Frontmatter";
import { detectDirection } from "./bidi";
import { DASTKHAT_REGULAR_BASE64, DASTKHAT_BOLD_BASE64 } from "../assets/fonts/dastkhatBase64";
import katex from "katex";

export interface ExportOptions {
  markdown?: string;
  html?: string;
  element?: HTMLElement | null;
  title?: string;
  filename?: string;
  theme?: "light" | "dark";
}

/**
 * Escapes HTML characters for safe attribute and title insertion.
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Parses markdown into raw HTML using a headless TipTap instance with all project extensions.
 */
function parseMarkdownToTiptapHtml(markdown: string): string {
  const container = document.createElement("div");
  const editor = new Editor({
    element: container,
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
    ],
    content: markdown,
  });

  const html = editor.getHTML();
  editor.destroy();
  return html;
}

/**
 * Post-processes rendered HTML to ensure BiDi direction, KaTeX math formulas,
 * callout header structures, and task item checkboxes are fully resolved.
 */
function postProcessHtml(rawHtml: string): string {
  const container = document.createElement("div");
  container.innerHTML = rawHtml;

  // 1. Ensure BiDi direction on text blocks
  const textBlocks = container.querySelectorAll<HTMLElement>(
    "h1, h2, h3, h4, h5, h6, p, blockquote, li, th, td"
  );
  textBlocks.forEach((el) => {
    const existingDir = el.getAttribute("dir");
    if (!existingDir || existingDir === "auto") {
      const text = el.textContent || "";
      const dir = detectDirection(text);
      if (dir === "rtl") {
        el.setAttribute("dir", "rtl");
      } else if (dir === "ltr" && !existingDir) {
        el.setAttribute("dir", "ltr");
      }
    }
  });

  // 2. Strict LTR isolation for code blocks
  const codeBlocks = container.querySelectorAll<HTMLElement>("pre, code");
  codeBlocks.forEach((el) => {
    el.setAttribute("dir", "ltr");
  });

  // 3. Table cells and headers: apply text-align and dir attributes for Persian
  const tableCells = container.querySelectorAll<HTMLElement>("th, td");
  tableCells.forEach((cell) => {
    const text = cell.textContent || "";
    if (detectDirection(text) === "rtl") {
      cell.setAttribute("dir", "rtl");
    }
  });

  // 4. KaTeX Math expressions (Inline & Block)
  const mathInlines = container.querySelectorAll<HTMLElement>(
    'span.math-inline, span[data-type="mathInline"]'
  );
  mathInlines.forEach((el) => {
    const rawLatex =
      el.getAttribute("data-latex") ||
      el.textContent?.replace(/^\$|\$$/g, "") ||
      "";
    let formula = rawLatex;
    try {
      formula = decodeURIComponent(rawLatex);
    } catch {
      formula = rawLatex;
    }
    if (formula.trim()) {
      try {
        el.innerHTML = katex.renderToString(formula, {
          displayMode: false,
          throwOnError: false,
        });
      } catch {
        // Leave formula intact if katex fails
      }
    }
  });

  const mathBlocks = container.querySelectorAll<HTMLElement>(
    'div.math-block, div[data-type="mathBlock"]'
  );
  mathBlocks.forEach((el) => {
    const rawLatex =
      el.getAttribute("data-latex") ||
      el.textContent?.replace(/^\$\$|\$\$$/g, "") ||
      "";
    let formula = rawLatex;
    try {
      formula = decodeURIComponent(rawLatex);
    } catch {
      formula = rawLatex;
    }
    if (formula.trim()) {
      try {
        el.innerHTML = katex.renderToString(formula, {
          displayMode: true,
          throwOnError: false,
        });
      } catch {
        // Leave formula intact
      }
    }
  });

  // 5. Interactive Task List Checkboxes
  const taskItems = container.querySelectorAll<HTMLElement>('li[data-type="taskItem"]');
  taskItems.forEach((li) => {
    if (!li.querySelector('input[type="checkbox"]')) {
      const isChecked =
        li.getAttribute("data-checked") === "true" ||
        li.getAttribute("aria-checked") === "true";
      const label = document.createElement("label");
      label.style.display = "inline-flex";
      label.style.alignItems = "center";
      label.style.marginInlineEnd = "0.5rem";
      label.style.cursor = "default";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = isChecked;
      checkbox.disabled = true;
      checkbox.style.cursor = "default";

      label.appendChild(checkbox);
      li.insertBefore(label, li.firstChild);
    }
  });

  // 6. Callout Alert Header & Title
  const callouts = container.querySelectorAll<HTMLElement>(".callout, div[data-type='callout']");
  callouts.forEach((callout) => {
    const type = (callout.getAttribute("data-callout-type") || "note").toLowerCase() as CalloutType;
    if (!callout.querySelector(".callout-header")) {
      const header = document.createElement("div");
      header.className = "callout-header";
      header.contentEditable = "false";
      header.innerHTML = `<span class="callout-icon">${CALLOUT_ICONS[type] || CALLOUT_ICONS.note}</span><span class="callout-title">${CALLOUT_TITLES[type] || "Note"}</span>`;
      callout.insertBefore(header, callout.firstChild);
    }
  });

  return container.innerHTML;
}

/**
 * Converts document markdown/DOM to rich, formatted HTML representation.
 */
export function renderDocumentHtml(options: ExportOptions): string {
  let rawHtml = "";

  if (options.html) {
    rawHtml = options.html;
  } else if (options.element) {
    rawHtml = options.element.innerHTML;
  } else if (options.markdown !== undefined) {
    rawHtml = parseMarkdownToTiptapHtml(options.markdown);
  } else {
    // Check if there is an active editor element in the DOM
    const activeEditor = document.querySelector<HTMLElement>(".tiptap-content .ProseMirror");
    if (activeEditor) {
      rawHtml = activeEditor.innerHTML;
    }
  }

  return postProcessHtml(rawHtml);
}

/**
 * Inlined CSS rules for formatted clipboard copy and standalone HTML export.
 */
function getInlinedStyles(includeBase64Fonts: boolean = true): string {
  const fontFaces = includeBase64Fonts
    ? `
@font-face {
  font-family: 'Dastkhat';
  src: url('data:font/woff2;base64,${DASTKHAT_REGULAR_BASE64}') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'Dastkhat';
  src: url('data:font/woff2;base64,${DASTKHAT_BOLD_BASE64}') format('woff2');
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}
`
    : "";

  return `
${fontFaces}

:root {
  --font-sans: 'Dastkhat', -apple-system, BlinkMacSystemFont, "Segoe UI", Tahoma, Arial, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  --color-canvas-default: #ffffff;
  --color-canvas-subtle: #f6f8fa;
  --color-fg-default: #1f2328;
  --color-fg-muted: #656d76;
  --color-border-default: #d0d7de;
  --color-border-muted: #d8dee4;
  --color-accent-fg: #0969da;
  --color-accent-subtle: #ddf4ff;
  --color-code-bg: rgba(175, 184, 193, 0.2);
  --color-code-block-bg: #f6f8fa;
}

[data-theme="dark"] {
  --color-canvas-default: #0d1117;
  --color-canvas-subtle: #161b22;
  --color-fg-default: #e6edf3;
  --color-fg-muted: #848d97;
  --color-border-default: #30363d;
  --color-border-muted: #21262d;
  --color-accent-fg: #2f81f7;
  --color-accent-subtle: rgba(56, 139, 253, 0.15);
  --color-code-bg: rgba(110, 118, 129, 0.4);
  --color-code-block-bg: #161b22;
}

body, .marko-markdown-body {
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 1.6;
  color: var(--color-fg-default);
  background-color: var(--color-canvas-default);
  margin: 0;
  padding: 0;
}

/* Headings */
h1, h2, h3, h4, h5, h6 {
  font-family: var(--font-sans);
  color: var(--color-fg-default);
  margin-top: 1.5em;
  margin-bottom: 0.5em;
  font-weight: 600;
  line-height: 1.25;
}
h1 { font-size: 2em; border-bottom: 1px solid var(--color-border-muted); padding-bottom: 0.3em; }
h2 { font-size: 1.5em; border-bottom: 1px solid var(--color-border-muted); padding-bottom: 0.3em; }
h3 { font-size: 1.25em; }

/* Paragraphs & Text */
p {
  margin-top: 0;
  margin-bottom: 16px;
}

/* BiDi Direction Rules */
[dir="rtl"] {
  direction: rtl !important;
  text-align: right !important;
  unicode-bidi: isolate;
  font-family: var(--font-sans) !important;
}

[dir="ltr"] {
  direction: ltr !important;
  text-align: left !important;
  unicode-bidi: isolate;
}

/* Blockquotes */
blockquote {
  padding: 0 1em;
  color: var(--color-fg-muted);
  border-left: 0.25em solid var(--color-border-default);
  margin: 0 0 16px 0;
}
blockquote[dir="rtl"] {
  border-left: none;
  border-right: 0.25em solid var(--color-border-default);
  padding: 0 1em 0 0;
}

/* Lists */
ul, ol {
  padding-left: 2em;
  margin-top: 0;
  margin-bottom: 16px;
}
ul[dir="rtl"], ol[dir="rtl"] {
  padding-left: 0;
  padding-right: 2em;
}

/* Code Blocks & Inline Code */
pre, code {
  direction: ltr !important;
  text-align: left !important;
  unicode-bidi: isolate;
  font-family: var(--font-mono) !important;
}
code {
  padding: 0.2em 0.4em;
  font-size: 85%;
  background-color: var(--color-code-bg);
  border-radius: 6px;
}
pre {
  padding: 16px;
  overflow: auto;
  font-size: 85%;
  line-height: 1.45;
  background-color: var(--color-code-block-bg);
  border: 1px solid var(--color-border-default);
  border-radius: 6px;
}
pre code {
  background-color: transparent;
  padding: 0;
  font-size: 100%;
}

/* Tables */
table {
  border-collapse: collapse;
  width: 100%;
  margin: 16px 0;
  border: 1px solid var(--color-border-default);
  border-radius: 6px;
  overflow: hidden;
}
th, td {
  border: 1px solid var(--color-border-default);
  padding: 6px 13px;
  font-size: 14px;
  line-height: 1.5;
}
th {
  background-color: var(--color-canvas-subtle);
  font-weight: 600;
  color: var(--color-fg-default);
  text-align: left;
}
th[dir="rtl"], td[dir="rtl"] {
  direction: rtl !important;
  text-align: right !important;
}
tr:nth-child(2n) td {
  background-color: var(--color-canvas-subtle);
}

/* GitHub Callout Alerts */
.callout {
  margin: 1rem 0;
  padding: 0.625rem 1rem;
  border-left: 4px solid;
  border-radius: 4px;
  background-color: var(--color-canvas-subtle);
}
.callout[dir="rtl"] {
  border-left: none;
  border-right: 4px solid;
}
.callout .callout-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 600;
  font-size: 0.875rem;
  margin-bottom: 0.375rem;
}
.callout .callout-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
}
.callout-note { border-color: #0969da; background-color: rgba(9, 105, 218, 0.05); }
.callout-note .callout-header { color: #0969da; }
.callout-tip { border-color: #1a7f37; background-color: rgba(26, 127, 55, 0.05); }
.callout-tip .callout-header { color: #1a7f37; }
.callout-important { border-color: #8250df; background-color: rgba(130, 80, 223, 0.05); }
.callout-important .callout-header { color: #8250df; }
.callout-warning { border-color: #9a6700; background-color: rgba(154, 103, 0, 0.06); }
.callout-warning .callout-header { color: #9a6700; }
.callout-caution { border-color: #cf222e; background-color: rgba(207, 34, 46, 0.05); }
.callout-caution .callout-header { color: #cf222e; }

/* Interactive Task Lists */
ul[data-type="taskList"] {
  list-style: none;
  padding-left: 0.25rem;
  margin: 0.5rem 0;
}
li[data-type="taskItem"] {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  margin: 0.35rem 0;
}

/* KaTeX Math */
.katex {
  font-size: 1.1em;
  line-height: 1.2;
}
.katex-display {
  display: block;
  margin: 1em 0;
  text-align: center;
}

/* Media Print Optimization */
@media print {
  body {
    background: #ffffff !important;
    color: #1f2328 !important;
  }
  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  h1, h2, h3, h4, h5, h6 {
    page-break-after: avoid;
    break-after: avoid;
  }
  table, pre, blockquote, .callout {
    page-break-inside: avoid;
    break-inside: avoid;
  }
  tr {
    page-break-inside: avoid;
    break-inside: avoid;
  }
}
`;
}

/**
 * Generates a self-contained offline HTML string with inlined styles and base64 fonts.
 */
export function generateStandaloneHtml(options: ExportOptions): string {
  const contentHtml = renderDocumentHtml(options);
  const title = options.title || "Marko Document";
  const theme = options.theme || "light";
  const styles = getInlinedStyles(true);

  return `<!DOCTYPE html>
<html lang="fa" dir="auto" data-theme="${theme}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <style>
${styles}
  </style>
</head>
<body class="marko-markdown-body">
  <main class="marko-standalone-container" style="max-width: 900px; margin: 0 auto; padding: 40px 24px; box-sizing: border-box;">
    <article class="marko-document-content">
${contentHtml}
    </article>
  </main>
</body>
</html>`;
}

/**
 * Downloads a file to the user's filesystem using a browser anchor trigger.
 */
export function downloadFile(
  filename: string,
  content: string,
  mimeType: string = "text/html;charset=utf-8"
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = globalThis.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  globalThis.URL.revokeObjectURL(url);
}

/**
 * Exports a standalone HTML file and prompts download/save.
 */
export function exportStandaloneHtml(options: ExportOptions): string {
  const htmlContent = generateStandaloneHtml(options);
  const rawTitle = options.title || "document";
  const cleanTitle = rawTitle.replace(/[\\/:*?"<>|]/g, "_").trim() || "document";
  const filename = options.filename || `${cleanTitle}.html`;

  downloadFile(filename, htmlContent, "text/html;charset=utf-8");
  return htmlContent;
}

/**
 * Copies formatted rich HTML payload with fallback plain text to system clipboard.
 */
export function copyFormattedHtml(options: ExportOptions): Promise<boolean> {
  const renderedContent = renderDocumentHtml(options);
  const inlinedStyles = getInlinedStyles(false);

  const htmlPayload = `<meta charset="utf-8">
<div class="marko-formatted-copy" style="font-family: 'Dastkhat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Tahoma, Arial, sans-serif; font-size: 16px; line-height: 1.6; color: #1f2328; background-color: #ffffff;">
  <style>
${inlinedStyles}
  </style>
  <div class="marko-content">
${renderedContent}
  </div>
</div>`;

  // Fallback plain text
  let plainTextFallback = options.markdown;
  if (!plainTextFallback) {
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = renderedContent;
    plainTextFallback = tempDiv.textContent || "";
  }

  if (
    navigator.clipboard &&
    typeof navigator.clipboard.write === "function" &&
    typeof globalThis.ClipboardItem !== "undefined"
  ) {
    const htmlBlob = new Blob([htmlPayload], { type: "text/html" });
    const textBlob = new Blob([plainTextFallback], { type: "text/plain" });

    const clipboardItem = new globalThis.ClipboardItem({
      "text/html": htmlBlob,
      "text/plain": textBlob,
    });

    return navigator.clipboard.write([clipboardItem]).then(() => true);
  } else if (
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    return navigator.clipboard.writeText(plainTextFallback).then(() => true);
  } else {
    return Promise.reject(new Error("Clipboard API not supported in this environment"));
  }
}

/**
 * Triggers native Print / Print-to-PDF flow.
 */
export function exportPdf(): void {
  window.print();
}
