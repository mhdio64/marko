# 16: Obsidian-Style Unified Live Editor with Syntax Folding and Expansion

**What to build:**
1. Remove redundant `View Raw` button from `src/components/Viewer.tsx`.
2. Implement Obsidian-style dynamic syntax folding and expansion in `src/components/Editor.tsx`:
   - Inline formatting marks (`bold`, `italic`, `inline code`, `links`) dynamically show their Markdown syntax delimiters when the cursor is inside them and fold/conceal delimiters when the cursor is outside.
   - Headings dynamically show `# ` prefixes when active cursor is inside them.
   - Code blocks and Math blocks dynamically reveal fence/LaTeX syntax on focus and fold to rich rendered blocks on blur.
3. Keep the slim 32px formatting toolbar at the top for mouse quick actions and direction control.
4. Keep Source Mode (`<textarea>`) accessible via `Ctrl+/` as an optional secondary mode.
5. Add comprehensive unit tests in `src/components/Editor.test.tsx` and `src/components/Viewer.test.tsx`.

**Blocked by:** None

**Status:** resolved

- [x] Remove `View Raw` toggle from Viewer header.
- [x] Implement syntax folding and expansion extension/decorations in Editor (`ObsidianLivePreview.ts`).
- [x] Style folded/expanded delimiter states in `Editor.css`.
- [x] Add unit tests for cursor-based syntax expansion and folding in `Editor.test.tsx` and `Viewer.test.tsx`.
- [x] Run full test suites and verify build (18 test files, 169 tests passing, Cargo tests passing).
- [x] Fix active typing cursor jump & setContent reset loop in `Editor.tsx` and `Viewer.tsx`.
