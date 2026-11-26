# Document Workspace & Persistence Seam Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminate split-brain persistence and the vestigial `Viewer.tsx` pass-through by consolidating document lifecycle, debounced atomic saving, and tab state into a deep `DocumentWorkspace` module backed by a 2-adapter `WorkspaceHost` port, while simplifying `Editor.tsx` to a pure presentation interface.

**Architecture:** We introduce a `WorkspaceHost` port (`readFile`, `saveFileAtomic`, `openFileDialog`, `confirmDiscard`) with `TauriWorkspaceHost` and `InMemoryWorkspaceHost` adapters. `TabContext` is deepened into `DocumentWorkspace`, managing tab buffers, dirty state, and debounced auto-saves with a flush-on-switch/close guarantee. `Viewer.tsx` is deleted, and `App.tsx` mounts `<Editor />` directly with a strict single-tab invariant.

**Tech Stack:** React 19, TypeScript, TipTap v3 / ProseMirror, Tauri v2 IPC, Vitest, Testing Library.

**Spec:** [docs/adr/0011-document-workspace-and-persistence-seam.md](../../adr/0011-document-workspace-and-persistence-seam.md) & [GLOSSARY.md](../../../GLOSSARY.md)

## Global Constraints

- Do not alter Tauri backend Rust commands (`src-tauri/src/commands.rs`).
- Preserve all existing keyboard shortcuts (`Ctrl+O`, `Ctrl+/`, `Ctrl+Shift+R/L/D/X`).
- Ensure no keystrokes are lost when switching tabs within the debounce interval.
- Always maintain at least one open document tab (`Untitled 1` on startup or after closing all tabs).

## Review Focus

1. **Flush on Tab Switch:** A user types in Tab A and immediately clicks Tab B within 100ms; Tab A's content must flush to disk without delay or cancellation.
2. **Empty Document Editing:** Opening a zero-byte file or creating an untitled document must immediately render the live editor without being blocked by an empty-state screen.
3. **Dirty Prompt on Close:** Closing an untitled tab with modified text prompts the user; closing a tab with a known `filePath` auto-flushes to disk cleanly without prompting.
4. **Offline / Non-Tauri Testability:** Workspace logic tests run against `InMemoryWorkspaceHost` without mocking `@tauri-apps/api/core` or `@tauri-apps/plugin-dialog`.
5. **No File Reload Loop:** Active typing in `Editor` must never trigger cursor resets or circular `setContent` reloads.

---

### Task 1: Create `WorkspaceHost` Port & Adapters

**Files:**
- Create: `src/services/workspaceHost.ts`
- Test: `src/services/workspaceHost.test.ts`
- Modify: `src/services/fileService.ts`

**Interfaces:**
- Produces:
  ```typescript
  export interface WorkspaceHost {
    readFile(path: string): Promise<string>;
    saveFileAtomic(path: string, content: string): Promise<void>;
    openFileDialog(): Promise<string | null>;
    confirmDiscard(title: string): Promise<boolean>;
    getRecentFiles(): string[];
    saveRecentFiles(files: string[]): void;
  }
  ```

- [ ] **Step 1: Write tests for `InMemoryWorkspaceHost` and `TauriWorkspaceHost`**

```typescript
// src/services/workspaceHost.test.ts
import { describe, it, expect, vi } from "vitest";
import { InMemoryWorkspaceHost } from "./workspaceHost";

describe("InMemoryWorkspaceHost", () => {
  it("reads, writes, and tracks virtual files", async () => {
    const host = new InMemoryWorkspaceHost({ "note.md": "# Initial" });
    expect(await host.readFile("note.md")).toBe("# Initial");

    await host.saveFileAtomic("note.md", "# Updated");
    expect(await host.readFile("note.md")).toBe("# Updated");
    expect(host.files.get("note.md")).toBe("# Updated");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test run src/services/workspaceHost.test.ts`
Expected: FAIL with missing module.

- [ ] **Step 3: Implement `workspaceHost.ts`**

Define `WorkspaceHost` interface, `InMemoryWorkspaceHost` (in-memory map of files and recent files list), and `TauriWorkspaceHost` wrapping `fileService.ts` and `localStorage`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test run src/services/workspaceHost.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/services/workspaceHost.ts src/services/workspaceHost.test.ts
git commit -m "feat(workspace): introduce WorkspaceHost port with in-memory and tauri adapters"
```

---

### Task 2: Deepen `TabContext` into `DocumentWorkspace` with Auto-Save & Flush Guarantees

**Files:**
- Modify: `src/context/TabContext.tsx`
- Modify: `src/context/TabContext.test.tsx`

**Interfaces:**
- Consumes: `WorkspaceHost`, `InMemoryWorkspaceHost`, `TauriWorkspaceHost` from Task 1.
- Produces:
  ```typescript
  export interface Tab {
    id: string;
    filePath?: string;
    title: string;
    content: string;
    isDirty: boolean;
    saveStatus: "idle" | "saving" | "saved" | "error";
    saveError: string | null;
  }
  ```

- [ ] **Step 1: Write failing tests for debounced save and flush-on-switch**

```typescript
// in src/context/TabContext.test.tsx
it("flushes pending debounced save when switching tabs", async () => {
  const host = new InMemoryWorkspaceHost({ "doc1.md": "initial" });
  const { result } = renderHook(() => useTabs(), {
    wrapper: ({ children }) => <TabProvider host={host}>{children}</TabProvider>,
  });
  await act(async () => { await result.current.openTab("doc1.md"); });
  act(() => { result.current.updateTabContent(result.current.activeTabId!, "edited text"); });
  // Switch away before debounce finishes
  act(() => { result.current.createUntitledTab(); });
  expect(host.files.get("doc1.md")).toBe("edited text");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test run src/context/TabContext.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement debounced saving and flush logic in `TabContext.tsx`**

- Accept optional `host?: WorkspaceHost` prop in `TabProvider` (defaulting to `TauriWorkspaceHost`).
- Manage per-tab debounce timers and save queue.
- Implement `flushTabSave(tabId)` on tab switch and tab close.
- Track `saveStatus: "idle" | "saving" | "saved" | "error"` on the active tab.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test run src/context/TabContext.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/context/TabContext.tsx src/context/TabContext.test.tsx
git commit -m "feat(workspace): centralize debounced persistence and flush-on-switch in TabContext"
```

---

### Task 3: Decouple `Editor.tsx` from Disk I/O & Timers

**Files:**
- Modify: `src/components/Editor.tsx`
- Modify: `src/components/Editor.test.tsx`

**Interfaces:**
- Consumes: `saveStatus` from `TabContext`.
- Produces:
  ```typescript
  export interface EditorProps {
    content?: string;
    saveStatus?: "idle" | "saving" | "saved" | "error";
    saveError?: string | null;
    onContentChange?: (content: string) => void;
    onSave?: () => void;
    onEditorReady?: (editor: any) => void;
  }
  ```

- [ ] **Step 1: Update `Editor.test.tsx` to remove `fileService` mocks**

Remove `vi.mock("../services/fileService")`. Update tests to pass `content` and `saveStatus` directly as props.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test run src/components/Editor.test.tsx`
Expected: FAIL due to interface mismatch.

- [ ] **Step 3: Remove internal `saveTimerRef`, `saveFileAtomic`, and `filePath` from `Editor.tsx`**

- Rely on `props.content` and `props.saveStatus`.
- Call `onContentChange` when typing.
- Remove `saveFileAtomic` import and `triggerDebouncedSave`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test run src/components/Editor.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/Editor.tsx src/components/Editor.test.tsx
git commit -m "refactor(editor): strip disk persistence and debounce timers from Editor component"
```

---

### Task 4: Delete `Viewer.tsx` and Mount `<Editor />` Directly in `App.tsx`

**Files:**
- Delete: `src/components/Viewer.tsx`, `src/components/Viewer.css`, `src/components/Viewer.test.tsx`
- Modify: `src/App.tsx`
- Modify: `src/App.test.tsx`
- Modify: `src/components/TypographyAndTheme.test.tsx`

- [ ] **Step 1: Update `App.tsx` and `App.test.tsx` to mount `<Editor />`**

Replace `<Viewer ... />` in `App.tsx` with `<Editor content={activeTab.content} saveStatus={activeTab.saveStatus} onContentChange={...} />`.

- [ ] **Step 2: Run tests to verify failure/clean error**

Run: `pnpm test run src/App.test.tsx`
Expected: Viewer references fail.

- [ ] **Step 3: Delete `Viewer.tsx`, `Viewer.css`, and `Viewer.test.tsx`**

Remove files. Update `TypographyAndTheme.test.tsx` to test `Editor` directly.

- [ ] **Step 4: Run test to verify all tests pass**

Run: `pnpm test run`
Expected: ALL PASS.

- [ ] **Step 5: Commit**

```bash
git rm src/components/Viewer.tsx src/components/Viewer.css src/components/Viewer.test.tsx
git add src/App.tsx src/App.test.tsx src/components/TypographyAndTheme.test.tsx
git commit -m "refactor: delete Viewer pass-through and mount Editor directly in App"
```

---

### Task 5: End-to-End Verification and Lint/Typecheck

**Files:**
- Entire repository

- [ ] **Step 1: Run TypeScript typecheck**

Run: `pnpm exec tsc --noEmit`
Expected: 0 errors.

- [ ] **Step 2: Run full test suite**

Run: `pnpm test run`
Expected: All suites passing.

- [ ] **Step 3: Run production build**

Run: `pnpm run build`
Expected: Successful build with clean bundle.

- [ ] **Step 4: Final commit & tag**

```bash
git commit --allow-empty -m "chore: verify Document Workspace deepening refactor"
```
