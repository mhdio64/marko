import { TaskList as BaseTaskList } from "@tiptap/extension-task-list";
import { TaskItem as BaseTaskItem } from "@tiptap/extension-task-item";

export const TaskList = BaseTaskList.extend({
  addStorage() {
    return {
      markdown: {
        serialize(state: any, node: any) {
          return state.renderList(node, "  ", () => "- ");
        },
        parse: {
          updateDOM(element: HTMLElement) {
            element.querySelectorAll(".contains-task-list").forEach((list) => {
              list.setAttribute("data-type", "taskList");
            });

            element.querySelectorAll(".task-list-item").forEach((item) => {
              const input = item.querySelector("input");
              item.setAttribute("data-type", "taskItem");
              if (input) {
                item.setAttribute("data-checked", String(input.checked));
                input.remove();
              }
            });

            element.querySelectorAll("li").forEach((li) => {
              const target = li.querySelector("p") || li;
              const firstChild = target.firstChild;
              if (firstChild && firstChild.nodeType === 3 /* TEXT_NODE */) {
                const match = firstChild.textContent?.match(/^\s*\[([ xX])\]\s*([\s\S]*)$/);
                if (match) {
                  const isChecked = match[1].toLowerCase() === "x";
                  firstChild.textContent = match[2];
                  li.setAttribute("data-type", "taskItem");
                  li.setAttribute("data-checked", String(isChecked));
                  if (li.parentElement && li.parentElement.tagName === "UL") {
                    li.parentElement.setAttribute("data-type", "taskList");
                  }
                }
              }
            });
          },
        },
      },
    };
  },
});

export const TaskItem = BaseTaskItem.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      checked: {
        default: false,
        keepOnSplit: false,
        parseHTML: (element) =>
          element.getAttribute("data-checked") === "true" ||
          element.getAttribute("aria-checked") === "true" ||
          (element.querySelector('input[type="checkbox"]') as HTMLInputElement)
            ?.checked === true,
        renderHTML: (attributes) => ({
          "data-checked": attributes.checked,
          "aria-checked": attributes.checked,
        }),
      },
    };
  },

  addStorage() {
    return {
      markdown: {
        serialize(state: any, node: any) {
          const check = node.attrs.checked ? "[x]" : "[ ]";
          state.write(`${check} `);
          state.renderContent(node);
        },
        parse: {
          updateDOM(element: HTMLElement) {
            element.querySelectorAll(".task-list-item").forEach((item) => {
              const input = item.querySelector("input");
              item.setAttribute("data-type", "taskItem");
              if (input) {
                item.setAttribute("data-checked", String(input.checked));
                input.remove();
              }
            });
          },
        },
      },
    };
  },
});
