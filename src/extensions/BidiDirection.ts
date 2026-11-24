import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import type { Transaction } from "@tiptap/pm/state";
import { detectDirection, Direction } from "../utils/bidi";

export interface BidiDirectionOptions {
  types: string[];
  defaultDirection: Direction;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    bidiDirection: {
      /**
       * Explicitly set the text direction on the current block(s).
       */
      setBlockDirection: (direction: Direction) => ReturnType;
      /**
       * Toggle the text direction between 'rtl' and 'ltr' on the current block(s).
       */
      toggleBlockDirection: () => ReturnType;
      /**
       * Reset manual direction override and restore automatic direction evaluation.
       */
      unsetBlockDirection: () => ReturnType;
    };
  }
}

export const BidiDirection = Extension.create<BidiDirectionOptions>({
  name: "bidiDirection",

  addOptions() {
    return {
      types: [
        "paragraph",
        "heading",
        "blockquote",
        "listItem",
        "codeBlock",
        "tableCell",
        "tableHeader",
      ],
      defaultDirection: "auto",
    };
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          dir: {
            default: this.options.defaultDirection,
            parseHTML: (element) => {
              const explicitDir = element.getAttribute("dir") as Direction | null;
              if (explicitDir) {
                return explicitDir;
              }
              const tagName = element.tagName.toLowerCase();
              if (tagName === "pre" || tagName === "code") {
                return "ltr";
              }
              const detected = detectDirection(element.textContent || "");
              return detected === "auto" ? this.options.defaultDirection : detected;
            },
            renderHTML: (attributes) => {
              if (!attributes.dir) {
                return {};
              }
              return { dir: attributes.dir };
            },
          },
          dirOverride: {
            default: false,
            parseHTML: (element) =>
              element.getAttribute("data-dir-override") === "true",
            renderHTML: (attributes) => {
              if (!attributes.dirOverride) {
                return {};
              }
              return { "data-dir-override": "true" };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      setBlockDirection:
        (direction: Direction) =>
        ({ tr, state, dispatch }) => {
          const { selection } = state;
          const { from, to } = selection;
          let hasUpdated = false;

          state.doc.nodesBetween(from, to, (node, pos) => {
            if (this.options.types.includes(node.type.name)) {
              if (dispatch) {
                tr.setNodeMarkup(pos, undefined, {
                  ...node.attrs,
                  dir: direction,
                  dirOverride: true,
                });
              }
              hasUpdated = true;
            }
          });

          return hasUpdated;
        },

      toggleBlockDirection:
        () =>
        ({ tr, state, dispatch }) => {
          const { selection } = state;
          const { from, to } = selection;
          let hasUpdated = false;

          state.doc.nodesBetween(from, to, (node, pos) => {
            if (this.options.types.includes(node.type.name)) {
              let currentDir = node.attrs.dir;
              if (!currentDir || currentDir === "auto") {
                const detected = detectDirection(node.textContent);
                currentDir = detected === "rtl" ? "rtl" : "ltr";
              }
              const nextDir = currentDir === "rtl" ? "ltr" : "rtl";

              if (dispatch) {
                tr.setNodeMarkup(pos, undefined, {
                  ...node.attrs,
                  dir: nextDir,
                  dirOverride: true,
                });
              }
              hasUpdated = true;
            }
          });

          return hasUpdated;
        },

      unsetBlockDirection:
        () =>
        ({ tr, state, dispatch }) => {
          const { selection } = state;
          const { from, to } = selection;
          let hasUpdated = false;

          state.doc.nodesBetween(from, to, (node, pos) => {
            if (this.options.types.includes(node.type.name)) {
              const detected =
                node.type.name === "codeBlock"
                  ? "ltr"
                  : detectDirection(node.textContent);
              const targetDir =
                detected === "auto"
                  ? this.options.defaultDirection
                  : detected;

              if (dispatch) {
                tr.setNodeMarkup(pos, undefined, {
                  ...node.attrs,
                  dir: targetDir,
                  dirOverride: false,
                });
              }
              hasUpdated = true;
            }
          });

          return hasUpdated;
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      "Mod-Shift-x": () => this.editor.commands.toggleBlockDirection(),
      "Mod-Shift-X": () => this.editor.commands.toggleBlockDirection(),
      "Mod-Shift-d": () => this.editor.commands.toggleBlockDirection(),
      "Mod-Shift-D": () => this.editor.commands.toggleBlockDirection(),
      "Mod-Alt-d": () => this.editor.commands.toggleBlockDirection(),
    };
  },

  onCreate() {
    // Evaluate initial content on editor creation
    const { tr, doc } = this.editor.state;
    let modified = false;

    doc.descendants((node, pos) => {
      if (this.options.types.includes(node.type.name)) {
        if (node.type.name === "codeBlock") {
          if (node.attrs.dir !== "ltr") {
            tr.setNodeMarkup(pos, undefined, {
              ...node.attrs,
              dir: "ltr",
            });
            modified = true;
          }
          return false;
        }

        if (!node.attrs.dirOverride) {
          const detected = detectDirection(node.textContent);
          const targetDir =
            detected === "auto" ? this.options.defaultDirection : detected;
          if (node.attrs.dir !== targetDir) {
            tr.setNodeMarkup(pos, undefined, {
              ...node.attrs,
              dir: targetDir,
            });
            modified = true;
          }
        }
      }
    });

    if (modified) {
      this.editor.view.dispatch(tr);
    }
  },

  addProseMirrorPlugins() {
    const { types, defaultDirection } = this.options;

    return [
      new Plugin({
        key: new PluginKey("bidiDirection"),
        appendTransaction: (transactions, _oldState, newState) => {
          const docChanged = transactions.some((tr) => tr.docChanged);
          if (!docChanged) {
            return null;
          }

          let tr: Transaction | null = null;

          newState.doc.descendants((node, pos) => {
            if (types.includes(node.type.name)) {
              if (node.type.name === "codeBlock") {
                if (node.attrs.dir !== "ltr") {
                  tr = tr || newState.tr;
                  tr.setNodeMarkup(pos, undefined, {
                    ...node.attrs,
                    dir: "ltr",
                  });
                }
                return false;
              }

              if (!node.attrs.dirOverride) {
                const detected = detectDirection(node.textContent);
                const targetDir =
                  detected === "auto" ? defaultDirection : detected;
                if (node.attrs.dir !== targetDir) {
                  tr = tr || newState.tr;
                  tr.setNodeMarkup(pos, undefined, {
                    ...node.attrs,
                    dir: targetDir,
                  });
                }
              }
            }
          });

          return tr;
        },
      }),
    ];
  },
});
