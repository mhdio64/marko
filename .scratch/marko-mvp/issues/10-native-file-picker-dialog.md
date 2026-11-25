# 10: Native File & Folder Picker Dialog

**What to build:** Integrate native OS file and folder picker dialogs (`tauri-plugin-dialog` / `@tauri-apps/plugin-dialog`) so that users can click "Open File" to open the system file manager/explorer and select Markdown files directly, eliminating the need to type or paste file paths manually. Also support `Ctrl+O` shortcut, folder browsing in the sidebar, and graceful fallback.

**Blocked by:** None

**Status:** resolved

- [x] Integrate `@tauri-apps/plugin-dialog` in `src/services/fileService.ts` (`openFileDialog`, `openFolderDialog`).
- [x] Connect "Open File" button in `Viewer.tsx` to launch native file picker dialog.
- [x] Add "Open File" button and `Ctrl+O` / `Cmd+O` global shortcut in `App.tsx`.
- [x] Add folder browse button in `Sidebar.tsx` to pick workspace directory via native folder dialog.
- [x] Comprehensive unit and integration tests for fileService, Viewer, App, and Sidebar.

## Answer

Ticket 10 has been fully implemented following TDD:
1. **Plugin Integration**:
   - Installed `tauri-plugin-dialog` (Rust) and `@tauri-apps/plugin-dialog` (NPM).
   - Added `dialog:default` permission capability.
   - Initialized plugin in `src-tauri/src/lib.rs`.
2. **Service Layer**:
   - Implemented `openFileDialog` with filters for Markdown files (`.md`, `.markdown`, `.txt`) and All Files (`*`).
   - Implemented `openFolderDialog` for selecting directories.
   - Covered with 13 unit tests in `src/services/fileService.test.ts`.
3. **UI Integration**:
   - `Viewer.tsx`: Prominent "Open File" button opens the OS file picker dialog directly. Secondary button permits manual path entry if ever needed. Form path bar also has a browse button.
   - `App.tsx`: Added "Open File" button in the header toolbar, global `Ctrl+O` / `Cmd+O` shortcut listener, and an empty state "Open File" button when no document tabs are open.
   - `Sidebar.tsx`: Added "Browse folder" button in Workspace Folder and "Open" button in the sidebar header.
4. **Verification**:
   - All 160 Vitest tests passing across 18 test files.
   - All 9 Cargo unit tests passing.
   - Production bundle `pnpm build` (`tsc && vite build`) built cleanly.
