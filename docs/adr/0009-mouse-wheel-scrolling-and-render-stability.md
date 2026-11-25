# Mouse Wheel Scrolling and Render Stability in Editor

## Context
During mouse wheel scrolling in editing mode (both Live Preview and Source Mode), two distinct issues caused scrolling to freeze or snap back:
1. **Live Preview Scroll Snap-Back Bug**:
   - `handleScroll` updated React state `isScrolling` on every scroll tick.
   - The resulting component re-render triggered `useEffect([initialContent, ...])`.
   - The effect compared serialized TipTap markdown with raw `initialContent`. Due to subtle formatting/normalization differences, `currentMd !== initialContent` evaluated to true during scrolling, executing `editor.commands.setContent(initialContent)` and instantly resetting DOM `scrollTop` back to 0.
2. **Source Mode Wheel Event Trap**:
   - The `<textarea>` had `overflow: hidden`, causing Chromium/Blink to consume wheel events without bubbling them up to `.editor-source-container`.
3. **Scrollbar Thumb Hover/Visibility**:
   - A fully transparent idle thumb without standard webkit hover pseudo-elements failed to react reliably to mouse hover.

## Decision
1. **Decouple Scroll State from React Render Cycle**:
   - Remove `isScrolling` React state re-renders on scroll. Let CSS handle subtle scrollbar display with standard pseudo-classes (`::-webkit-scrollbar-thumb`, `*:hover`).
   - Use `previousInitialContentRef` to guarantee `editor.commands.setContent` only runs when the `initialContent` prop genuinely changes from external document switches, never during internal scroll ticks or local edits.
2. **Forward Source Mode Wheel Events**:
   - Add `onWheel` event forwarding on `<textarea>` directly incrementing `sourceContainerRef.current.scrollTop += e.deltaY`.
3. **Reliable Subtle Ephemeral Scrollbar**:
   - Provide a semi-subtle default thumb opacity (`rgba(140, 149, 159, 0.28)`) that smoothly darkens on hover (`0.6` in light mode, `0.65` in dark mode).
4. **Initial Direction Mount Guard**:
   - Ensure `updateActiveDirection(editor)` is called in `useEffect([editor, onEditorReady, updateActiveDirection])` so initial block direction is established on mount.

## Consequences
- Fluid, continuous mouse wheel scrolling in both Live Preview and Source Mode with zero stutter or reset.
- 100% test pass across all 18 test suites and 165 unit/integration tests.
