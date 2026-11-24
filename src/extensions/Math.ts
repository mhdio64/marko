import { Node, mergeAttributes } from "@tiptap/core";
import katex from "katex";

export function setupInlineMath(md: any) {
  if (md._mathInlineAdded) return;
  md._mathInlineAdded = true;

  md.inline.ruler.before(
    "escape",
    "math_inline",
    (state: any, silent: boolean) => {
      const start = state.pos;
      const max = state.posMax;

      if (state.src.charCodeAt(start) !== 0x24 /* $ */) return false;
      if (start + 1 < max && state.src.charCodeAt(start + 1) === 0x24 /* $$ */) {
        return false;
      }
      if (start > 0 && state.src.charCodeAt(start - 1) === 0x5c /* \$ */) {
        return false;
      }

      let match = -1;
      let pos = start + 1;
      while (pos < max) {
        if (state.src.charCodeAt(pos) === 0x24 /* $ */) {
          if (state.src.charCodeAt(pos - 1) !== 0x5c) {
            match = pos;
            break;
          }
        }
        pos++;
      }

      if (match === -1 || match === start + 1) return false;

      const formula = state.src.slice(start + 1, match);
      if (!silent) {
        const token = state.push("math_inline", "span", 0);
        token.attrs = [
          ["data-type", "mathInline"],
          ["data-latex", encodeURIComponent(formula)],
        ];
        token.content = formula;
      }

      state.pos = match + 1;
      return true;
    }
  );

  md.renderer.rules.math_inline = (tokens: any, idx: number) => {
    const token = tokens[idx];
    return `<span data-type="mathInline" data-latex="${token.attrs[1][1]}"></span>`;
  };
}

export function setupBlockMath(md: any) {
  if (md._mathBlockAdded) return;
  md._mathBlockAdded = true;

  md.block.ruler.before(
    "fence",
    "math_block",
    (
      state: any,
      startLine: number,
      endLine: number,
      silent: boolean
    ) => {
      const startPos = state.bMarks[startLine] + state.tShift[startLine];
      const maxPos = state.eMarks[startLine];
      const line = state.src.slice(startPos, maxPos).trim();
      if (!line.startsWith("$$")) return false;

      // Single-line $$formula$$
      if (line.length > 2 && line.endsWith("$$")) {
        if (silent) return true;
        const formula = line.slice(2, -2).trim();
        const token = state.push("math_block", "div", 0);
        token.attrs = [
          ["data-type", "mathBlock"],
          ["data-latex", encodeURIComponent(formula)],
        ];
        token.content = formula;
        state.line = startLine + 1;
        return true;
      }

      // Multi-line block math
      let nextLine = startLine + 1;
      let found = false;
      while (nextLine < endLine) {
        const lineStart = state.bMarks[nextLine] + state.tShift[nextLine];
        const lineEnd = state.eMarks[nextLine];
        const l = state.src.slice(lineStart, lineEnd).trim();
        if (l.endsWith("$$")) {
          found = true;
          break;
        }
        nextLine++;
      }

      if (!found) return false;
      if (silent) return true;

      const formulaLines: string[] = [];
      const firstLineRest = line.slice(2).trim();
      if (firstLineRest) formulaLines.push(firstLineRest);
      for (let l = startLine + 1; l < nextLine; l++) {
        const lineStart = state.bMarks[l] + state.tShift[l];
        const lineEnd = state.eMarks[l];
        formulaLines.push(state.src.slice(lineStart, lineEnd));
      }
      const lastLineStart = state.bMarks[nextLine] + state.tShift[nextLine];
      const lastLineEnd = state.eMarks[nextLine];
      const lastLineText = state.src.slice(lastLineStart, lastLineEnd).trim();
      const lastLineRest = lastLineText.slice(0, -2).trim();
      if (lastLineRest) formulaLines.push(lastLineRest);

      const formula = formulaLines.join("\n");
      const token = state.push("math_block", "div", 0);
      token.attrs = [
        ["data-type", "mathBlock"],
        ["data-latex", encodeURIComponent(formula)],
      ];
      token.content = formula;
      state.line = nextLine + 1;
      return true;
    }
  );

  md.renderer.rules.math_block = (tokens: any, idx: number) => {
    const token = tokens[idx];
    return `<div data-type="mathBlock" data-latex="${token.attrs[1][1]}"></div>`;
  };
}

export const MathInline = Node.create({
  name: "mathInline",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      latex: {
        default: "",
        parseHTML: (element) => {
          const attr = element.getAttribute("data-latex");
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
          "data-latex": attributes.latex,
        }),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-type="mathInline"]',
      },
    ];
  },

  renderHTML({ HTMLAttributes, node }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        "data-type": "mathInline",
        class: "math-inline",
      }),
      `$${node.attrs.latex}$`,
    ];
  },

  addNodeView() {
    return ({ node, getPos, editor }) => {
      const dom = document.createElement("span");
      dom.className = "math-inline";
      dom.setAttribute("data-type", "mathInline");
      dom.setAttribute("data-latex", node.attrs.latex);

      let isEditing = false;

      const render = () => {
        dom.innerHTML = "";
        if (isEditing) {
          const wrapper = document.createElement("span");
          wrapper.className = "math-raw-wrapper";
          wrapper.textContent = "$";

          const input = document.createElement("input");
          input.type = "text";
          input.className = "math-raw-input";
          input.value = node.attrs.latex;
          input.placeholder = "formula";

          input.addEventListener("input", (e) => {
            const val = (e.target as HTMLInputElement).value;
            dom.setAttribute("data-latex", val);
            if (typeof getPos === "function") {
              editor.commands.command(({ tr }) => {
                const pos = getPos();
                if (typeof pos === "number") {
                  tr.setNodeMarkup(pos, undefined, { latex: val });
                }
                return true;
              });
            }
          });

          input.addEventListener("blur", () => {
            isEditing = false;
            render();
          });

          input.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === "Escape") {
              e.preventDefault();
              input.blur();
            }
          });

          wrapper.appendChild(input);
          wrapper.appendChild(document.createTextNode("$"));
          dom.appendChild(wrapper);
          setTimeout(() => input.focus(), 0);
        } else {
          const visual = document.createElement("span");
          visual.className = "math-visual";
          try {
            visual.innerHTML = katex.renderToString(node.attrs.latex || "...", {
              displayMode: false,
              throwOnError: false,
            });
          } catch {
            visual.textContent = `$${node.attrs.latex}$`;
          }
          dom.appendChild(visual);
        }
      };

      dom.addEventListener("click", () => {
        if (!isEditing && editor.isEditable) {
          isEditing = true;
          render();
        }
      });

      render();

      return {
        dom,
        update(updatedNode) {
          if (updatedNode.type.name !== "mathInline") return false;
          node = updatedNode;
          dom.setAttribute("data-latex", node.attrs.latex);
          if (!isEditing) {
            render();
          }
          return true;
        },
      };
    };
  },

  addStorage() {
    return {
      markdown: {
        serialize(state: any, node: any) {
          state.write(`$${node.attrs.latex}$`);
        },
        parse: {
          setup(markdownit: any) {
            setupInlineMath(markdownit);
          },
        },
      },
    };
  },
});

export const MathBlock = Node.create({
  name: "mathBlock",
  group: "block",
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      latex: {
        default: "",
        parseHTML: (element) => {
          const attr = element.getAttribute("data-latex");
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
          "data-latex": attributes.latex,
        }),
      },
      dir: {
        default: "ltr",
        parseHTML: (element) => element.getAttribute("dir") || "ltr",
        renderHTML: (attributes) => ({ dir: attributes.dir || "ltr" }),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="mathBlock"]',
      },
    ];
  },

  renderHTML({ HTMLAttributes, node }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "mathBlock",
        class: "math-block",
        dir: "ltr",
      }),
      `$$\n${node.attrs.latex}\n$$`,
    ];
  },

  addNodeView() {
    return ({ node, getPos, editor }) => {
      const dom = document.createElement("div");
      dom.className = "math-block";
      dom.setAttribute("data-type", "mathBlock");
      dom.setAttribute("data-latex", node.attrs.latex);
      dom.setAttribute("dir", "ltr");

      let isEditing = false;

      const render = () => {
        dom.innerHTML = "";
        if (isEditing) {
          const wrapper = document.createElement("div");
          wrapper.className = "math-raw-block-wrapper";

          const header = document.createElement("div");
          header.className = "math-raw-header";
          header.textContent = "$$";
          wrapper.appendChild(header);

          const textarea = document.createElement("textarea");
          textarea.className = "math-raw-textarea math-raw-input";
          textarea.value = node.attrs.latex;
          textarea.placeholder = "Enter LaTeX formula...";

          textarea.addEventListener("input", (e) => {
            const val = (e.target as HTMLTextAreaElement).value;
            dom.setAttribute("data-latex", val);
            if (typeof getPos === "function") {
              editor.commands.command(({ tr }) => {
                const pos = getPos();
                if (typeof pos === "number") {
                  tr.setNodeMarkup(pos, undefined, { latex: val, dir: "ltr" });
                }
                return true;
              });
            }
          });

          textarea.addEventListener("blur", () => {
            isEditing = false;
            render();
          });

          wrapper.appendChild(textarea);

          const footer = document.createElement("div");
          footer.className = "math-raw-header";
          footer.textContent = "$$";
          wrapper.appendChild(footer);

          dom.appendChild(wrapper);
          setTimeout(() => textarea.focus(), 0);
        } else {
          const visual = document.createElement("div");
          visual.className = "math-visual-block";
          try {
            visual.innerHTML = katex.renderToString(
              node.attrs.latex || "\\dots",
              {
                displayMode: true,
                throwOnError: false,
              }
            );
          } catch {
            visual.textContent = node.attrs.latex;
          }
          dom.appendChild(visual);
        }
      };

      dom.addEventListener("click", () => {
        if (!isEditing && editor.isEditable) {
          isEditing = true;
          render();
        }
      });

      render();

      return {
        dom,
        update(updatedNode) {
          if (updatedNode.type.name !== "mathBlock") return false;
          node = updatedNode;
          dom.setAttribute("data-latex", node.attrs.latex);
          if (!isEditing) {
            render();
          }
          return true;
        },
      };
    };
  },

  addStorage() {
    return {
      markdown: {
        serialize(state: any, node: any) {
          state.write(`$$\n${node.attrs.latex || ""}\n$$`);
          state.closeBlock(node);
        },
        parse: {
          setup(markdownit: any) {
            setupBlockMath(markdownit);
          },
        },
      },
    };
  },
});
