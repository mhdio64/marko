# 08: Multi-Tab Workspace & Sidebar

**What to build:** A desktop document shell featuring a tab bar for working with multiple open files simultaneously, a modified indicator (`*`) for unsaved changes, OS file association for double-click opening, and a collapsible sidebar displaying Recent Files and a directory file tree.

**Blocked by:** 01: Core Desktop Shell & Basic Markdown Viewer, 02: In-Place Live Preview & Atomic Save

**Status:** ready-for-agent

- [ ] Users can open multiple files in separate tabs within the same window and switch between them.
- [ ] Unsaved modifications display a dirty indicator on the tab.
- [ ] Double-clicking `.md` files in the operating system opens them in a new tab inside the running application.
- [ ] Collapsible sidebar displays recently opened files and allows opening a directory workspace tree.
- [ ] Closing tabs prompts to save changes if unsaved edits exist in manual save mode.
- [ ] Integration tests verify multi-document switching and tab lifecycle.
