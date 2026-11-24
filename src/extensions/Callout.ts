import { Node, mergeAttributes } from "@tiptap/core";

export type CalloutType = "note" | "tip" | "important" | "warning" | "caution";

export const CALLOUT_TITLES: Record<CalloutType, string> = {
  note: "Note",
  tip: "Tip",
  important: "Important",
  warning: "Warning",
  caution: "Caution",
};

export const CALLOUT_ICONS: Record<CalloutType, string> = {
  note: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1.5a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-3.5a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"></path></svg>`,
  tip: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M8 1.5c-2.363 0-4 1.69-4 3.75 0 .761.233 1.574.812 2.394.353.5.77 1.045.914 1.57h4.548c.145-.525.562-1.07.915-1.57C11.767 6.824 12 6.011 12 5.25c0-2.06-1.637-3.75-4-3.75ZM6 10.5v.75a.75.75 0 0 0 .75.75h2.5a.75.75 0 0 0 .75-.75v-.75H6Zm1.25 3.5a.75.75 0 0 0 1.5 0v-.5h-1.5v.5Z"></path></svg>`,
  important: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M0 1.75C0 .784.784 0 1.75 0h12.5C15.216 0 16 .784 16 1.75v9.5A1.75 1.75 0 0 1 14.25 13H9.06l-2.573 2.573A1.458 1.458 0 0 1 4 14.543V13H1.75A1.75 1.75 0 0 1 0 11.25Zm1.75-.25a.25.25 0 0 0-.25.25v9.5c0 .138.112.25.25.25h3.25a.75.75 0 0 1 .75.75v2.19l2.72-2.72a.749.749 0 0 1 .53-.22h5.25a.25.25 0 0 0 .25-.25v-9.5a.25.25 0 0 0-.25-.25Zm6.25 2.5a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5a.75.75 0 0 1 .75-.75Zm0 7a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"></path></svg>`,
  warning: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M6.457 1.047c.659-1.234 2.427-1.234 3.086 0l6.082 11.378A1.75 1.75 0 0 1 14.082 15H1.918a1.75 1.75 0 0 1-1.543-2.575Zm1.763.707a.25.25 0 0 0-.44 0L1.698 13.132a.25.25 0 0 0 .22.368h12.164a.25.25 0 0 0 .22-.368Zm.53 3.996v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 11a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"></path></svg>`,
  caution: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M4.47.22A.749.749 0 0 1 5 0h6c.199 0 .389.079.53.22l4.25 4.25c.141.14.22.331.22.53v6a.749.749 0 0 1-.22.53l-4.25 4.25A.749.749 0 0 1 11 16H5a.749.749 0 0 1-.53-.22L.22 11.53A.749.749 0 0 1 0 11V5c0-.199.079-.389.22-.53Zm.84 1.28L1.5 5.31v5.38l3.81 3.81h5.38l3.81-3.81V5.31L10.69 1.5ZM8 4a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 8 4Zm0 8a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"></path></svg>`,
};

export const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  priority: 1000,

  addAttributes() {
    return {
      type: {
        default: "note",
        parseHTML: (element) =>
          element.getAttribute("data-callout-type") || "note",
        renderHTML: (attributes) => ({
          "data-callout-type": attributes.type,
        }),
      },
      dir: {
        default: null,
        parseHTML: (element) => element.getAttribute("dir"),
        renderHTML: (attributes) =>
          attributes.dir ? { dir: attributes.dir } : {},
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="callout"]',
      },
      {
        tag: "blockquote[data-callout-type]",
      },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    const type = (node.attrs.type || "note").toLowerCase() as CalloutType;
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        class: `callout callout-${type}`,
        "data-type": "callout",
        "data-callout-type": type,
      }),
      [
        "div",
        { class: "callout-header", contenteditable: "false" },
        ["span", { class: "callout-icon" }],
        [
          "span",
          { class: "callout-title" },
          CALLOUT_TITLES[type] || type.toUpperCase(),
        ],
      ],
      ["div", { class: "callout-content" }, 0],
    ];
  },

  addNodeView() {
    return ({ node }) => {
      const dom = document.createElement("div");
      const type = (node.attrs.type || "note").toLowerCase() as CalloutType;
      dom.className = `callout callout-${type}`;
      dom.setAttribute("data-type", "callout");
      dom.setAttribute("data-callout-type", type);
      if (node.attrs.dir) {
        dom.setAttribute("dir", node.attrs.dir);
      }

      const header = document.createElement("div");
      header.className = "callout-header";
      header.contentEditable = "false";

      const iconSpan = document.createElement("span");
      iconSpan.className = "callout-icon";
      iconSpan.innerHTML = CALLOUT_ICONS[type] || CALLOUT_ICONS.note;

      const titleSpan = document.createElement("span");
      titleSpan.className = "callout-title";
      titleSpan.textContent = CALLOUT_TITLES[type] || type.toUpperCase();

      header.appendChild(iconSpan);
      header.appendChild(titleSpan);
      dom.appendChild(header);

      const contentDOM = document.createElement("div");
      contentDOM.className = "callout-content";
      dom.appendChild(contentDOM);

      return {
        dom,
        contentDOM,
        update(updatedNode) {
          if (updatedNode.type.name !== "callout") return false;
          const newType = (
            updatedNode.attrs.type || "note"
          ).toLowerCase() as CalloutType;
          dom.className = `callout callout-${newType}`;
          dom.setAttribute("data-callout-type", newType);
          if (updatedNode.attrs.dir) {
            dom.setAttribute("dir", updatedNode.attrs.dir);
          } else {
            dom.removeAttribute("dir");
          }
          iconSpan.innerHTML = CALLOUT_ICONS[newType] || CALLOUT_ICONS.note;
          titleSpan.textContent =
            CALLOUT_TITLES[newType] || newType.toUpperCase();
          return true;
        },
      };
    };
  },

  addStorage() {
    return {
      markdown: {
        serialize(state: any, node: any) {
          const type = (node.attrs.type || "note").toUpperCase();
          state.wrapBlock("> ", null, node, () => {
            state.write(`[!${type}]\n`);
            state.renderContent(node);
          });
        },
        parse: {
          updateDOM(element: HTMLElement) {
            const bqs = element.querySelectorAll("blockquote");
            bqs.forEach((bq) => {
              const firstP = bq.querySelector("p");
              if (!firstP) return;
              const text = firstP.textContent || "";
              const match = text.match(
                /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i
              );
              if (match) {
                const type = match[1].toLowerCase();
                if (firstP.firstChild && firstP.firstChild.nodeType === 3) {
                  firstP.firstChild.textContent =
                    firstP.firstChild.textContent!.replace(
                      /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i,
                      ""
                    );
                }
                if (firstP.firstChild && firstP.firstChild.nodeName === "BR") {
                  firstP.removeChild(firstP.firstChild);
                }
                if (
                  !firstP.textContent?.trim() &&
                  firstP.children.length === 0
                ) {
                  firstP.remove();
                }
                if (bq.children.length === 0) {
                  bq.appendChild(document.createElement("p"));
                }
                const div = document.createElement("div");
                div.setAttribute("data-type", "callout");
                div.setAttribute("data-callout-type", type);
                while (bq.firstChild) {
                  div.appendChild(bq.firstChild);
                }
                bq.parentNode?.replaceChild(div, bq);
              }
            });
          },
        },
      },
    };
  },
});
