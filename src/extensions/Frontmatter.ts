import { Node, mergeAttributes } from "@tiptap/core";

export function parseSimpleYaml(raw: string): Array<{ key: string; value: string }> {
  const result: Array<{ key: string; value: string }> = [];
  const lines = raw.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx !== -1) {
      const key = trimmed.slice(0, colonIdx).trim();
      const value = trimmed.slice(colonIdx + 1).trim();
      result.push({ key, value });
    }
  }
  return result;
}

export function setupFrontmatter(md: any) {
  if (md._frontmatterAdded) return;
  md._frontmatterAdded = true;

  md.block.ruler.before(
    "table",
    "frontmatter",
    (state: any, startLine: number, endLine: number, silent: boolean) => {
      if (startLine !== 0) return false;
      const startPos = state.bMarks[startLine] + state.tShift[startLine];
      const maxPos = state.eMarks[startLine];
      const firstLine = state.src.slice(startPos, maxPos).trim();
      if (firstLine !== "---") return false;

      let nextLine = startLine + 1;
      let found = false;
      while (nextLine < endLine) {
        const lineStart = state.bMarks[nextLine] + state.tShift[nextLine];
        const lineEnd = state.eMarks[nextLine];
        const line = state.src.slice(lineStart, lineEnd).trim();
        if (line === "---" || line === "...") {
          found = true;
          break;
        }
        nextLine++;
      }

      if (!found) return false;
      if (silent) return true;

      const yamlLines: string[] = [];
      for (let l = startLine + 1; l < nextLine; l++) {
        const lineStart = state.bMarks[l] + state.tShift[l];
        const lineEnd = state.eMarks[l];
        yamlLines.push(state.src.slice(lineStart, lineEnd));
      }
      const yamlContent = yamlLines.join("\n");

      const token = state.push("frontmatter", "div", 0);
      token.attrs = [
        ["data-type", "frontmatterCard"],
        ["data-yaml", encodeURIComponent(yamlContent)],
      ];
      token.content = yamlContent;

      state.line = nextLine + 1;
      return true;
    }
  );

  md.renderer.rules.frontmatter = (tokens: any, idx: number) => {
    const token = tokens[idx];
    return `<div data-type="frontmatterCard" data-yaml="${token.attrs[1][1]}"></div>`;
  };
}

export const Frontmatter = Node.create({
  name: "frontmatterCard",
  group: "block",
  atom: true,
  selectable: true,
  priority: 1000,

  addAttributes() {
    return {
      rawYaml: {
        default: "",
        parseHTML: (element) => {
          const attr = element.getAttribute("data-yaml");
          if (attr) {
            try {
              return decodeURIComponent(attr);
            } catch {
              return attr;
            }
          }
          return element.textContent || "";
        },
        renderHTML: (attributes) => ({
          "data-yaml": encodeURIComponent(attributes.rawYaml || ""),
        }),
      },
      collapsed: {
        default: false,
        parseHTML: (element) =>
          element.getAttribute("data-collapsed") === "true",
        renderHTML: (attributes) => ({
          "data-collapsed": String(attributes.collapsed),
        }),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="frontmatterCard"]',
      },
    ];
  },

  renderHTML({ HTMLAttributes, node }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "frontmatterCard",
        class: "frontmatter-card",
      }),
      node.attrs.rawYaml,
    ];
  },

  addNodeView() {
    return ({ node, getPos, editor }) => {
      const dom = document.createElement("div");
      dom.className = "frontmatter-card";
      dom.setAttribute("data-type", "frontmatterCard");

      let isCollapsed = node.attrs.collapsed || false;
      let isEditingRaw = false;

      const render = () => {
        dom.innerHTML = "";
        dom.setAttribute("data-collapsed", String(isCollapsed));

        // Header
        const header = document.createElement("div");
        header.className = "frontmatter-header";
        header.contentEditable = "false";

        const titleArea = document.createElement("div");
        titleArea.className = "frontmatter-title-area";

        const icon = document.createElement("span");
        icon.className = "frontmatter-icon";
        icon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M0 2.75C0 1.784.784 1 1.75 1h12.5c.966 0 1.75.784 1.75 1.75v10.5A1.75 1.75 0 0 1 14.25 15H1.75A1.75 1.75 0 0 1 0 13.25Zm1.75-.25a.25.25 0 0 0-.25.25v10.5c0 .138.112.25.25.25h12.5a.25.25 0 0 0 .25-.25V2.75a.25.25 0 0 0-.25-.25ZM3 4.5A.75.75 0 0 1 3.75 3.75h8.5a.75.75 0 0 1 0 1.5h-8.5A.75.75 0 0 1 3 4.5Zm0 3.5a.75.75 0 0 1 .75-.75h8.5a.75.75 0 0 1 0 1.5h-8.5A.75.75 0 0 1 3 8Zm0 3.5a.75.75 0 0 1 .75-.75h5.5a.75.75 0 0 1 0 1.5h-5.5a.75.75 0 0 1-.75-.75Z"></path></svg>`;

        const title = document.createElement("span");
        title.className = "frontmatter-title";
        title.textContent = "YAML Frontmatter";

        const pairs = parseSimpleYaml(node.attrs.rawYaml || "");
        const badge = document.createElement("span");
        badge.className = "frontmatter-badge";
        badge.textContent = `${pairs.length} ${pairs.length === 1 ? "field" : "fields"}`;

        titleArea.appendChild(icon);
        titleArea.appendChild(title);
        titleArea.appendChild(badge);

        const actions = document.createElement("div");
        actions.className = "frontmatter-actions";

        const editRawBtn = document.createElement("button");
        editRawBtn.type = "button";
        editRawBtn.className = "frontmatter-edit-raw-btn";
        editRawBtn.textContent = isEditingRaw ? "View Fields" : "Edit Raw";
        editRawBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          isEditingRaw = !isEditingRaw;
          render();
        });

        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "frontmatter-toggle-btn";
        toggleBtn.setAttribute("aria-label", isCollapsed ? "Expand Frontmatter" : "Collapse Frontmatter");
        toggleBtn.textContent = isCollapsed ? "▶ Show" : "▼ Hide";
        toggleBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          isCollapsed = !isCollapsed;
          if (typeof getPos === "function") {
            editor.commands.command(({ tr }) => {
              const pos = getPos();
              if (typeof pos === "number") {
                tr.setNodeMarkup(pos, undefined, {
                  ...node.attrs,
                  collapsed: isCollapsed,
                });
              }
              return true;
            });
          }
          render();
        });

        actions.appendChild(editRawBtn);
        actions.appendChild(toggleBtn);

        header.appendChild(titleArea);
        header.appendChild(actions);
        dom.appendChild(header);

        // Body
        if (!isCollapsed) {
          const body = document.createElement("div");
          body.className = "frontmatter-body";

          if (isEditingRaw) {
            const textarea = document.createElement("textarea");
            textarea.className = "frontmatter-raw-textarea";
            textarea.value = node.attrs.rawYaml || "";
            textarea.placeholder = "key: value";
            textarea.addEventListener("input", (e) => {
              const val = (e.target as HTMLTextAreaElement).value;
              if (typeof getPos === "function") {
                editor.commands.command(({ tr }) => {
                  const pos = getPos();
                  if (typeof pos === "number") {
                    tr.setNodeMarkup(pos, undefined, {
                      ...node.attrs,
                      rawYaml: val,
                    });
                  }
                  return true;
                });
              }
            });
            body.appendChild(textarea);
          } else {
            const table = document.createElement("table");
            table.className = "frontmatter-table";
            const tbody = document.createElement("tbody");

            if (pairs.length === 0) {
              const row = document.createElement("tr");
              const cell = document.createElement("td");
              cell.className = "frontmatter-empty";
              cell.colSpan = 2;
              cell.textContent = "No fields in frontmatter";
              row.appendChild(cell);
              tbody.appendChild(row);
            } else {
              pairs.forEach(({ key, value }) => {
                const row = document.createElement("tr");
                const keyCell = document.createElement("td");
                keyCell.className = "frontmatter-key";
                keyCell.textContent = key;

                const valCell = document.createElement("td");
                valCell.className = "frontmatter-value";
                valCell.textContent = value;

                row.appendChild(keyCell);
                row.appendChild(valCell);
                tbody.appendChild(row);
              });
            }

            table.appendChild(tbody);
            body.appendChild(table);
          }

          dom.appendChild(body);
        }
      };

      render();

      return {
        dom,
        update(updatedNode) {
          if (updatedNode.type.name !== "frontmatterCard") return false;
          node = updatedNode;
          render();
          return true;
        },
      };
    };
  },

  addStorage() {
    return {
      markdown: {
        serialize(state: any, node: any) {
          const raw = node.attrs.rawYaml ?? "";
          state.write(`---\n${raw.trim()}\n---\n\n`);
        },
        parse: {
          setup(md: any) {
            setupFrontmatter(md);
          },
        },
      },
    };
  },
});
