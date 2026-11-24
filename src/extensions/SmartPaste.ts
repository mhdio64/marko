import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { DOMParser } from "@tiptap/pm/model";
import { smartPaste } from "../utils/smartPaste";

export interface SmartPasteOptions {
  /**
   * Whether to transform rich HTML pasted content into clean GFM markdown.
   * Defaults to true.
   */
  transformHtml: boolean;
}

export const SmartPaste = Extension.create<SmartPasteOptions>({
  name: "smartPaste",

  addOptions() {
    return {
      transformHtml: true,
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("smartPaste"),
        props: {
          handlePaste: (view, event) => {
            const clipboardData = event.clipboardData;
            if (!clipboardData) {
              return false;
            }

            // 1. Plain text bypass shortcut: Ctrl+Shift+V / Cmd+Shift+V (or Shift held during paste)
            const isShiftKey = Boolean(
              (event as unknown as { shiftKey?: boolean }).shiftKey
            );
            if (isShiftKey) {
              const text = clipboardData.getData("text/plain");
              if (text !== undefined && text !== null && text.length > 0) {
                // Insert unformatted plain text directly without markdown or HTML transformation
                const div = document.createElement("div");
                const blocks = text.split(/(?:\r\n?|\n){2,}/);
                for (const block of blocks) {
                  const p = div.appendChild(document.createElement("p"));
                  const lines = block.split(/(?:\r\n?|\n)/);
                  for (let i = 0; i < lines.length; i++) {
                    if (i > 0) p.appendChild(document.createElement("br"));
                    p.appendChild(document.createTextNode(lines[i]));
                  }
                }
                const parser =
                  view.someProp("domParser") ||
                  DOMParser.fromSchema(view.state.schema);
                const parsedSlice = parser.parseSlice(div, {
                  preserveWhitespace: true,
                  context: view.state.selection.$from,
                });
                view.dispatch(
                  view.state.tr.replaceSelection(parsedSlice).scrollIntoView()
                );
                return true;
              }
              return false;
            }

            // 2. Rich HTML paste handling
            if (!this.options.transformHtml) {
              return false;
            }

            const html = clipboardData.getData("text/html");
            if (!html || !html.trim()) {
              // No rich HTML available in clipboard; allow default plain text handling
              return false;
            }

            // Transform clipboard HTML through smartPaste pipeline
            const markdown = smartPaste(html);
            if (!markdown) {
              return false;
            }

            // Convert markdown into DOM element and insert via ProseMirror parser
            const markdownStorage = (this.editor.storage as Record<string, any>)
              ?.markdown;
            let renderedHtml = "";
            if (typeof markdownStorage?.parser?.parse === "function") {
              renderedHtml = markdownStorage.parser.parse(markdown);
            } else {
              renderedHtml = `<p>${markdown}</p>`;
            }

            const element = document.createElement("div");
            element.innerHTML = renderedHtml;

            const parser =
              view.someProp("domParser") ||
              DOMParser.fromSchema(view.state.schema);
            const slice = parser.parseSlice(element, {
              preserveWhitespace: true,
              context: view.state.selection.$from,
            });

            view.dispatch(
              view.state.tr.replaceSelection(slice).scrollIntoView()
            );

            return true;
          },
        },
      }),
    ];
  },
});
