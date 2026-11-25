# 15: Mouse Wheel Scrolling and Render Stability in Editor

**What to build:**
1. Resolve mouse wheel scrolling failure in Live Preview by removing re-rendering `isScrolling` state and guarding `initialContent` synchronization with `previousInitialContentRef`.
2. Forward mouse wheel events from Source Mode `<textarea>` to `.editor-source-container`.
3. Update ephemeral scrollbar styling in `src/App.css` to be subtle when idle and smoothly darken on hover.
4. Call `updateActiveDirection(editor)` on mount.
5. Fix table controls test in `src/components/Table.test.tsx` to properly set cursor selection into `tableCell`.
6. Add unit test in `src/components/Editor.test.tsx` verifying wheel event forwarding.

**Blocked by:** None

**Status:** resolved

- [x] Guard `initialContent` effect with `previousInitialContentRef`.
- [x] Add wheel event forwarding to Source Mode textarea.
- [x] Refine ephemeral scrollbar CSS in `App.css`.
- [x] Fix and pass all unit tests across the repository.
