# 12: Unified Compact Header & Slim Formatting Toolbar

**What to build:**
1. Merge the multi-tab workspace (`TabBar`) directly into the top application header (`App.tsx`), eliminating the standalone TabBar row and reducing header height from 48px to 38px.
2. Refactor `ThemeToggle` to a single minimal cyclical 28x28px icon button (`Sun` / `Moon` / `Laptop` / `SunMedium`) cycling between `light` -> `dark` -> `auto`.
3. Refactor header actions (`Open File`, `Export`) to sleek icon-only buttons with tooltips.
4. Reduce `Editor` formatting toolbar height to 32px with 24x24px micro-buttons and subtle dividers.
5. Update tests to match new unified header and cyclical theme toggle.

**Blocked by:** None

**Status:** resolved

- [x] Refactor `ThemeToggle.tsx` and `ThemeToggle.test.tsx` to single-icon cycle toggle.
- [x] Refactor `ExportMenu.tsx` to icon-only trigger button with tooltip.
- [x] Integrate `TabBar` directly inside `.marko-header` in `App.tsx` and update `App.css`, `TabBar.css`.
- [x] Refactor `Editor.css` to 32px slim height with 24x24px micro-buttons.
- [x] Verify test suite and build.
