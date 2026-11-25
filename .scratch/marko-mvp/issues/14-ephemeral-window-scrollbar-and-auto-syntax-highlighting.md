# 14: Ephemeral Window Scrollbar & Automatic Syntax Highlighting

**What to build:**
1. Align the scrollbar in Source Mode to the far-right window edge by enabling auto-growing height on `.editor-source-textarea` and delegating scrolling to `.editor-source-container`.
2. Implement a 6px ephemeral minimal scrollbar that hides when idle and fades in during active scrolling and mouse hover.
3. Integrate `CodeBlockLowlight` with `lowlight` in `src/components/Editor.tsx` with automatic syntax detection (`highlightAuto`).
4. Style syntax highlighting tokens matching GitHub Light & Dark themes with an uppercase language badge in `src/components/Editor.css`.
5. Verify test suites and build output.

**Blocked by:** None

**Status:** resolved

- [x] Configure `CodeBlockLowlight` with `lowlight` and automatic language detection in `Editor.tsx`.
- [x] Implement auto-growing `<textarea>` in Source Mode and active scroll listener for `.is-scrolling`.
- [x] Add global ephemeral 6px scrollbar styles in `src/App.css` and `src/components/Editor.css`.
- [x] Add GitHub Light and Dark syntax highlighting CSS tokens and language badge.
- [x] Verify test suite and production build.
