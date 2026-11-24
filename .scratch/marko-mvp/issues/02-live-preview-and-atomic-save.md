# 02: In-Place Live Preview & Atomic Save

**What to build:** An in-place visual Markdown editor powered by TipTap/ProseMirror that formats headings, bold text, italics, lists, and blockquotes inline as you type without raw delimiter clutter. Provides a hotkey (`Ctrl+/`) to switch instantly to raw Source Mode, and saves edits back to disk using debounced atomic file replacement in Rust.

**Blocked by:** 01: Core Desktop Shell & Basic Markdown Viewer

**Status:** resolved

- [x] TipTap/ProseMirror integrated as the document engine with two-way Markdown serialization.
- [x] Typing Markdown shortcuts (`#`, `**`, `> `, `- `) formats content visually in-place in Live Preview mode.
- [x] Pressing `Ctrl+/` toggles smoothly between Live Preview and raw Source Mode with synchronized cursor and content.
- [x] Document modifications trigger a debounced atomic save (`.<file>.tmp` renamed to target) via Rust command.
- [x] Automated tests verify that typing and saving produces roundtrip Markdown fidelity.
