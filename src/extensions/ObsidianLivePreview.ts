import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

export const obsidianLivePreviewPluginKey = new PluginKey("obsidianLivePreview");

function createDelimiterSpan(text: string, className: string): HTMLElement {
  const span = document.createElement("span");
  span.className = `obsidian-syntax-delimiter ${className}`;
  span.textContent = text;
  span.setAttribute("aria-hidden", "true");
  span.setAttribute("contenteditable", "false");
  return span;
}

export function buildObsidianDecorations(state: EditorState): DecorationSet {
  const { doc, selection } = state;
  const decorations: Decoration[] = [];
  const { from, to } = selection;

  // 1. Block-level Markdown delimiters (Headings, CodeBlocks, Blockquotes)
  doc.nodesBetween(from, to, (node, pos) => {
    if (node.type.name === "heading") {
      if (from >= pos && to <= pos + node.nodeSize) {
        const level = node.attrs.level || 1;
        const prefix = "#".repeat(level) + " ";
        decorations.push(
          Decoration.widget(
            pos + 1,
            () => createDelimiterSpan(prefix, "obsidian-heading-hash"),
            {
              side: -1,
              key: `heading-${pos}`,
            }
          )
        );
      }
    } else if (node.type.name === "codeBlock") {
      if (from >= pos && to <= pos + node.nodeSize) {
        const lang = node.attrs.language || "";
        decorations.push(
          Decoration.widget(
            pos + 1,
            () => createDelimiterSpan(`\`\`\`${lang}\n`, "obsidian-code-fence-start"),
            {
              side: -1,
              key: `code-start-${pos}`,
            }
          )
        );
        decorations.push(
          Decoration.widget(
            pos + node.nodeSize - 1,
            () => createDelimiterSpan("\n```", "obsidian-code-fence-end"),
            {
              side: 1,
              key: `code-end-${pos}`,
            }
          )
        );
      }
    } else if (node.type.name === "blockquote") {
      if (from >= pos && to <= pos + node.nodeSize) {
        decorations.push(
          Decoration.widget(
            pos + 1,
            () => createDelimiterSpan("> ", "obsidian-quote-prefix"),
            {
              side: -1,
              key: `quote-${pos}`,
            }
          )
        );
      }
    }
  });

  // 2. Inline Markdown mark delimiters (bold, italic, strike, code, link)
  const $from = selection.$from;
  const parentBlock = $from.parent;
  if (parentBlock && parentBlock.isTextblock) {
    const blockStart = $from.start();
    parentBlock.forEach((childNode, offset) => {
      if (!childNode.isText || !childNode.marks || childNode.marks.length === 0) {
        return;
      }

      const nodeStart = blockStart + offset;
      const nodeEnd = nodeStart + childNode.nodeSize;

      // Active cursor or selection intersects this marked text node
      const isIntersecting = from <= nodeEnd && to >= nodeStart;
      if (!isIntersecting) return;

      for (const mark of childNode.marks) {
        const markName = mark.type.name;
        if (markName === "bold") {
          decorations.push(
            Decoration.widget(
              nodeStart,
              () => createDelimiterSpan("**", "obsidian-bold-delimiter"),
              { side: -1, key: `bold-start-${nodeStart}` }
            )
          );
          decorations.push(
            Decoration.widget(
              nodeEnd,
              () => createDelimiterSpan("**", "obsidian-bold-delimiter"),
              { side: 1, key: `bold-end-${nodeEnd}` }
            )
          );
        } else if (markName === "italic") {
          decorations.push(
            Decoration.widget(
              nodeStart,
              () => createDelimiterSpan("*", "obsidian-italic-delimiter"),
              { side: -1, key: `italic-start-${nodeStart}` }
            )
          );
          decorations.push(
            Decoration.widget(
              nodeEnd,
              () => createDelimiterSpan("*", "obsidian-italic-delimiter"),
              { side: 1, key: `italic-end-${nodeEnd}` }
            )
          );
        } else if (markName === "strike") {
          decorations.push(
            Decoration.widget(
              nodeStart,
              () => createDelimiterSpan("~~", "obsidian-strike-delimiter"),
              { side: -1, key: `strike-start-${nodeStart}` }
            )
          );
          decorations.push(
            Decoration.widget(
              nodeEnd,
              () => createDelimiterSpan("~~", "obsidian-strike-delimiter"),
              { side: 1, key: `strike-end-${nodeEnd}` }
            )
          );
        } else if (markName === "code") {
          decorations.push(
            Decoration.widget(
              nodeStart,
              () => createDelimiterSpan("`", "obsidian-code-delimiter"),
              { side: -1, key: `code-start-${nodeStart}` }
            )
          );
          decorations.push(
            Decoration.widget(
              nodeEnd,
              () => createDelimiterSpan("`", "obsidian-code-delimiter"),
              { side: 1, key: `code-end-${nodeEnd}` }
            )
          );
        } else if (markName === "link") {
          const href = mark.attrs.href || "";
          decorations.push(
            Decoration.widget(
              nodeStart,
              () => createDelimiterSpan("[", "obsidian-link-delimiter"),
              { side: -1, key: `link-start-${nodeStart}` }
            )
          );
          decorations.push(
            Decoration.widget(
              nodeEnd,
              () =>
                createDelimiterSpan(
                  href ? `](${href})` : "]",
                  "obsidian-link-delimiter obsidian-link-href"
                ),
              { side: 1, key: `link-end-${nodeEnd}` }
            )
          );
        }
      }
    });
  }

  return DecorationSet.create(doc, decorations);
}

export const ObsidianLivePreview = Extension.create({
  name: "obsidianLivePreview",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: obsidianLivePreviewPluginKey,
        state: {
          init(_, state) {
            return buildObsidianDecorations(state);
          },
          apply(tr, oldSet, oldState, newState) {
            // Recompute decorations if doc or selection changed
            if (tr.docChanged || !oldState.selection.eq(newState.selection)) {
              return buildObsidianDecorations(newState);
            }
            return oldSet.map(tr.mapping, tr.doc);
          },
        },
        props: {
          decorations(state) {
            return obsidianLivePreviewPluginKey.getState(state);
          },
        },
      }),
    ];
  },
});
