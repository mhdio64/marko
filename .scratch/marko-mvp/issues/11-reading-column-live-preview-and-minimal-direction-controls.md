# 11: Centered Reading Column, Default Live Preview & Minimal Direction Controls

**What to build:**
1. Ensure all documents open directly in rich `Live Preview` mode inside `Viewer.tsx`.
2. Add centered `Reading Column` (`max-width: 860px; margin: 0 auto;`) and generous responsive horizontal padding (`padding: 32px clamp(24px, 6vw, 72px)`) across both Live Preview and Source Mode in `Editor.css`.
3. Provide explicit manual direction controls (`AlignRight` for RTL with `Ctrl+Shift+R`, `AlignLeft` for LTR with `Ctrl+Shift+L`) on the toolbar, highlighting whichever direction is active.
4. Refactor all toolbar controls to be sleek, minimal, and icon-based with descriptive tooltips.

**Blocked by:** None

**Status:** resolved

- [x] Add explicit `setBlockDirection("rtl" | "ltr")` command to `BidiDirection` extension.
- [x] Add `AlignRight` (RTL) and `AlignLeft` (LTR) buttons to `Editor.tsx` with `Ctrl+Shift+R` and `Ctrl+Shift+L` shortcuts.
- [x] Convert all editor toolbar buttons to minimal, icon-only format with tooltips and clean hover/active states.
- [x] Add centered reading column container styling in `Editor.css` with generous responsive side padding for both Live and Source modes.
- [x] Update `Viewer.tsx` to default to `Editor` directly with `defaultEditing = true`.
- [x] Update and expand unit tests in `BidiDirection.test.tsx`, `Editor.test.tsx`, and `Viewer.test.tsx`.

## Answer

Ticket 11 has been implemented and verified:
1. **Direct Live Preview**:
   - `Viewer.tsx` now defaults to `defaultEditing = true`, immediately mounting the rich Live Preview Editor upon document open without unrendered `<pre>` fallback.
2. **Centered Reading Column & Margins**:
   - Wrapped both Live Preview and Source Mode in `.editor-reading-column` (`max-width: 860px; margin: 0 auto; box-sizing: border-box; padding: 32px clamp(24px, 6vw, 72px);`).
   - Text now has comfortable breathing room on all display dimensions and avoids jarring layout shifts during mode switches.
3. **Minimal Icon-Based Toolbar**:
   - Refactored all formatting and mode controls into 28x28px minimal icon buttons using Lucide icons (`Bold`, `Italic`, `Heading1`, `Heading2`, `List`, `ListOrdered`, `Quote`, `SquareCode`, `Table`, `AlignRight`, `AlignLeft`).
   - Removed bulky text labels, replacing them with descriptive tooltips and aria-labels.
4. **Manual Direction Controls**:
   - Integrated `AlignRight` (RTL) and `AlignLeft` (LTR) buttons with active indicator highlighting whichever direction is active on the current block.
   - Wired keyboard shortcuts `Ctrl+Shift+R` (RTL), `Ctrl+Shift+L` (LTR), and `Ctrl+Shift+D` (Toggle).
5. **Testing & Verification**:
   - All 160 Vitest tests pass across 18 test files.
   - All 9 Cargo unit tests pass.
   - Full bundle build (`tsc && vite build`) passed cleanly.
