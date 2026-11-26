# Document Workspace Architecture and Persistence Seam

## Context
1. Marko previously suffered from split-brain persistence ownership:
   - `Editor.tsx` managed an internal debounced auto-save timer and called Tauri `saveFileAtomic` directly.
   - `TabContext.tsx` independently tracked tab state, dirty flags, and manual `saveTab` calls.
   - `Viewer.tsx` sat between `App.tsx` and `Editor.tsx` as a vestigial pass-through wrapper from Ticket 01, triggering redundant disk reads on mount and locking out empty or newly created documents.
2. When users switched tabs, `Editor.tsx` unmounted, clearing pending auto-save timers and silently cancelling pending writes within the 600ms debounce window.
3. Multiple test suites were forced to mock deep Tauri IPC primitives (`@tauri-apps/api/core`) and native dialog plugins (`@tauri-apps/plugin-dialog`) rather than testing against a clean domain seam.

## Decision
1. **Retire and Delete `Viewer.tsx`**:
   - Remove `Viewer.tsx` and its stylesheet.
   - Mount `<Editor>` directly from `App.tsx` whenever a tab exists in the workspace.
2. **Consolidate Persistence in `DocumentWorkspace`**:
   - Centralize document tabs, dirty computation, auto-save debounce timers, and save status inside `DocumentWorkspace` (evolving `TabContext`).
   - Implement flush-on-switch and flush-on-close guarantees: switching or closing tabs immediately persists pending changes for files with established paths without cancelling.
3. **Decouple `Editor.tsx` from Disk I/O**:
   - Strip `filePath`, `debounceMs`, `saveTimerRef`, and `saveFileAtomic` from `Editor.tsx`.
   - Reduce `EditorProps` to a pure presentation interface: `{ content, saveStatus, onContentChange, onSave }`.
4. **Introduce a 2-Adapter `WorkspaceHost` Port**:
   - Define a minimal host interface: `readFile`, `saveFileAtomic`, `openFileDialog`, `confirmDiscard`, and storage persistence.
   - Implement `TauriWorkspaceHost` for the desktop runtime.
   - Implement `InMemoryWorkspaceHost` for deterministic, fast unit tests without global monkeypatching.

## Consequences
- Guarantees zero data loss during tab switching and closing.
- Deletes an entire redundant wrapper component and eliminates duplicate IPC reads.
- Establishes a clean, deep seam for document lifecycle and persistence across the application.
