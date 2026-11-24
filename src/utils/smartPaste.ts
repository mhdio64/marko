import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";

const KNOWN_LANGUAGES = new Set([
  "python", "py",
  "javascript", "js",
  "typescript", "ts",
  "rust", "rs",
  "golang", "go",
  "cpp", "c++", "c",
  "csharp", "c#", "cs",
  "java", "kotlin", "swift",
  "bash", "sh", "shell", "zsh",
  "html", "css", "scss", "sass", "less",
  "json", "yaml", "yml", "xml", "toml",
  "sql", "graphql",
  "markdown", "md",
  "dockerfile", "makefile",
  "r", "ruby", "php", "perl", "lua"
]);

/**
 * Pre-processes HTML to remove AI clipboard artifacts (ChatGPT, Claude, Gemini, web)
 * while preserving semantic structure.
 */
export function cleanHtml(html: string): string {
  if (!html || !html.trim()) {
    return "";
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const body = doc.body;

  // 1. Identify code blocks without <pre> (e.g. ChatGPT div.p-4 > code.language-python)
  // and wrap them in <pre>
  const allCodes = Array.from(body.querySelectorAll("code"));
  allCodes.forEach((code) => {
    const isInsidePre = code.closest("pre") !== null;
    if (!isInsidePre) {
      const className = code.className || "";
      const text = code.textContent || "";
      const hasLangClass = /(?:language-|lang-|hljs)/i.test(className);
      const isMultiLine = text.includes("\n");

      if (hasLangClass || isMultiLine) {
        const pre = doc.createElement("pre");
        code.parentNode?.replaceChild(pre, code);
        pre.appendChild(code);
      }
    }
  });

  // 2. Identify code block headers (containing language labels and/or copy buttons)
  // Check elements with copy buttons or code-header classes
  const copyElements = body.querySelectorAll(
    'button, [role="button"], svg, [class*="copy" i], [aria-label*="copy" i], [data-testid*="copy" i]'
  );
  
  // Track containers that held copy buttons to identify headers
  const headerCandidates = new Set<Element>();
  copyElements.forEach((el) => {
    let parent = el.parentElement;
    while (parent && parent !== body) {
      if (
        parent.classList.contains("code-header") ||
        parent.classList.contains("code-block-header") ||
        /code-block|code-container|header|toolbar|relative/i.test(parent.className)
      ) {
        headerCandidates.add(parent);
        break;
      }
      parent = parent.parentElement;
    }
    // Remove the copy button or svg itself
    el.remove();
  });

  // 3. For all <pre> elements, clean up preceding headers and extract language
  const pres = Array.from(body.querySelectorAll("pre"));
  pres.forEach((pre) => {
    const code = pre.querySelector("code") || pre;
    let detectedLang = "";

    // Check code/pre classes for language
    const combinedClass = `${pre.className} ${code.className}`;
    const langMatch = combinedClass.match(
      /(?:language-|lang-|hljs\s+language-)([a-zA-Z0-9_#+-]+)/i
    ) || combinedClass.match(/\bhljs\s+([a-zA-Z0-9_#+-]+)\b/i);
    if (langMatch && langMatch[1].toLowerCase() !== "hljs") {
      detectedLang = langMatch[1].toLowerCase();
    }

    // Check previous siblings for header bars
    const prev = pre.previousElementSibling;
    if (prev) {
      const prevText = prev.textContent?.trim().toLowerCase() || "";
      if (KNOWN_LANGUAGES.has(prevText) || prevText === detectedLang || headerCandidates.has(prev)) {
        if (!detectedLang && KNOWN_LANGUAGES.has(prevText)) {
          detectedLang = prevText;
        }
        prev.remove();
      }
    }

    // Also check parent's previous sibling or parent's first child
    const parent = pre.parentElement;
    if (parent && parent !== body) {
      const parentFirstChild = parent.firstElementChild;
      if (parentFirstChild && parentFirstChild !== pre) {
        const childText = parentFirstChild.textContent?.trim().toLowerCase() || "";
        if (
          KNOWN_LANGUAGES.has(childText) ||
          childText === detectedLang ||
          headerCandidates.has(parentFirstChild)
        ) {
          if (!detectedLang && KNOWN_LANGUAGES.has(childText)) {
            detectedLang = childText;
          }
          parentFirstChild.remove();
        }
      }
    }

    // Set normalized language class on <code>
    if (detectedLang) {
      code.className = `language-${detectedLang}`;
    }
  });

  // Clean up any remaining header candidates that are now just empty or single-word language headers
  headerCandidates.forEach((header) => {
    if (header.parentNode) {
      const text = header.textContent?.trim().toLowerCase() || "";
      if (KNOWN_LANGUAGES.has(text) || text.length === 0 || /copy/i.test(text)) {
        header.remove();
      }
    }
  });

  // 4. Convert styled spans into semantic tags (bold, italic, strikethrough)
  const allSpans = body.querySelectorAll("span");
  allSpans.forEach((span) => {
    const style = span.getAttribute("style") || "";
    const fontWeight = span.style.fontWeight || "";
    const fontStyle = span.style.fontStyle || "";
    const textDecoration = span.style.textDecoration || "";

    const isBold =
      fontWeight === "bold" ||
      fontWeight === "700" ||
      fontWeight === "800" ||
      /font-weight:\s*(?:bold|[7-9]00)/i.test(style);
    const isItalic =
      fontStyle === "italic" || /font-style:\s*italic/i.test(style);
    const isStrike =
      textDecoration.includes("line-through") ||
      /text-decoration:\s*line-through/i.test(style);

    if (isBold || isItalic || isStrike) {
      let targetNode: HTMLElement = span;

      if (isStrike) {
        const del = doc.createElement("del");
        while (targetNode.firstChild) {
          del.appendChild(targetNode.firstChild);
        }
        targetNode.parentNode?.replaceChild(del, targetNode);
        targetNode = del;
      }

      if (isItalic) {
        const em = doc.createElement("em");
        while (targetNode.firstChild) {
          em.appendChild(targetNode.firstChild);
        }
        targetNode.parentNode?.replaceChild(em, targetNode);
        targetNode = em;
      }

      if (isBold) {
        const strong = doc.createElement("strong");
        while (targetNode.firstChild) {
          strong.appendChild(targetNode.firstChild);
        }
        targetNode.parentNode?.replaceChild(strong, targetNode);
      }
    }
  });

  // 5. Normalize table elements
  const tables = body.querySelectorAll("table");
  tables.forEach((table) => {
    // Preserve alignment attributes from style
    const cells = table.querySelectorAll("th, td");
    cells.forEach((cell) => {
      const cellElem = cell as HTMLElement;
      const alignStyle = cellElem.style.textAlign;
      if (alignStyle && !cell.hasAttribute("align")) {
        cell.setAttribute("align", alignStyle.toLowerCase());
      }
    });

    // Ensure table has a proper thead if first row contains headers or only tds
    const rows = Array.from(table.querySelectorAll("tr"));
    if (rows.length > 0) {
      const firstRow = rows[0];
      const ths = firstRow.querySelectorAll("th");
      if (ths.length === 0) {
        // First row only has tds: convert to th
        const firstRowTds = firstRow.querySelectorAll("td");
        firstRowTds.forEach((td) => {
          const th = doc.createElement("th");
          if (td.hasAttribute("align")) {
            th.setAttribute("align", td.getAttribute("align")!);
          }
          while (td.firstChild) {
            th.appendChild(td.firstChild);
          }
          td.parentNode?.replaceChild(th, td);
        });
      }

      // Ensure the first row is wrapped in thead if not already
      if (firstRow.parentElement?.tagName !== "THEAD") {
        let thead = table.querySelector("thead");
        if (!thead) {
          thead = doc.createElement("thead");
          table.insertBefore(thead, table.firstChild);
        }
        thead.appendChild(firstRow);
      }
    }
  });

  // 6. Strip style and unwanted data/browser attributes across all elements
  const allElements = body.querySelectorAll("*");
  allElements.forEach((el) => {
    el.removeAttribute("style");
    el.removeAttribute("data-is-touch-wrapper");
    el.removeAttribute("jsname");
    el.removeAttribute("jsaction");
    el.removeAttribute("jscontroller");
    el.removeAttribute("tabindex");
  });

  return body.innerHTML;
}

/**
 * Creates and configures the TurndownService instance with GFM rules,
 * code blocks, and clean pipe tables.
 */
function createTurndownService(): TurndownService {
  const turndown = new TurndownService({
    headingStyle: "atx",
    hr: "---",
    bulletListMarker: "-",
    codeBlockStyle: "fenced",
    fence: "```",
    emDelimiter: "*",
    strongDelimiter: "**",
  });

  // Use standard GFM plugin for strikethrough, task lists, etc.
  turndown.use(gfm);

  // Custom Fenced Code Block Rule to ensure language class is preserved and fences are clean
  turndown.addRule("fencedCodeBlockWithLang", {
    filter: (node, _options) => {
      return (
        node.nodeName === "PRE" ||
        (node.nodeName === "DIV" &&
          Boolean(node.querySelector("code")) &&
          node.className.includes("hljs"))
      );
    },
    replacement: (_content, node, _options) => {
      const pre = node.nodeName === "PRE" ? node : node.querySelector("pre") || node;
      const code = pre.querySelector("code") || pre;
      const classes = `${code.getAttribute("class") || ""} ${pre.getAttribute("class") || ""} ${node.getAttribute("class") || ""}`;
      const langMatch =
        classes.match(/(?:language-|lang-|hljs\s+language-)([a-zA-Z0-9_#+-]+)/i) ||
        classes.match(/\bhljs\s+([a-zA-Z0-9_#+-]+)\b/i);
      let lang = langMatch ? langMatch[1] : "";
      if (lang.toLowerCase() === "hljs") {
        lang = "";
      }
      const rawText = code.textContent || "";
      const trimmedText = rawText.replace(/^\n+/, "").replace(/\n+$/, "");
      return `\n\n\`\`\`${lang}\n${trimmedText}\n\`\`\`\n\n`;
    },
  });

  // Custom GFM Table Rule to ensure 100% reliable conversion for all tables
  turndown.addRule("cleanGfmTable", {
    filter: (node) => node.nodeName === "TABLE",
    replacement: (_content, node) => {
      const table = node as HTMLTableElement;
      const rows = Array.from(table.querySelectorAll("tr"));
      if (rows.length === 0) return "";

      const headerRow = rows[0];
      const headerCells = Array.from(headerRow.querySelectorAll("th, td")) as HTMLTableCellElement[];
      if (headerCells.length === 0) return "";

      // Determine column alignments
      const colAlignments = headerCells.map((cell) => {
        const align = (cell.getAttribute("align") || "").toLowerCase();
        if (align === "center") return ":---:";
        if (align === "right") return "---:";
        if (align === "left") return ":---";
        return "---";
      });

      const formatRow = (cells: HTMLTableCellElement[]) => {
        const cellValues = cells.map((cell) => {
          const text = cell.textContent || "";
          return text.trim().replace(/\|/g, "\\|").replace(/\n+/g, " ");
        });
        // Pad row if it has fewer cells than header
        while (cellValues.length < headerCells.length) {
          cellValues.push("");
        }
        return `| ${cellValues.join(" | ")} |`;
      };

      const headerLine = formatRow(headerCells);
      const separatorLine = `| ${colAlignments.join(" | ")} |`;
      const bodyLines = rows.slice(1).map((row) =>
        formatRow(Array.from(row.querySelectorAll("th, td")) as HTMLTableCellElement[])
      );

      const allLines = [headerLine, separatorLine, ...bodyLines];
      return `\n\n${allLines.join("\n")}\n\n`;
    },
  });

  return turndown;
}

/**
 * Transforms clipboard HTML into clean, structured GitHub Flavored Markdown.
 * Strips AI artifacts, cleans wrapping elements, and converts tables, code fences,
 * lists, and typography into standard GFM.
 */
export function smartPaste(html: string): string {
  if (!html || !html.trim()) {
    return "";
  }

  // Quick check: if input has no HTML tags at all, return it as-is
  if (!/<[a-z][\s\S]*>/i.test(html)) {
    return html;
  }

  const cleanedHtml = cleanHtml(html);
  if (!cleanedHtml || !cleanedHtml.trim()) {
    return "";
  }

  const turndown = createTurndownService();
  const markdown = turndown.turndown(cleanedHtml);

  // Normalize excessive blank lines (more than 2 consecutive newlines)
  return markdown.replace(/\n{3,}/g, "\n\n").trim();
}
