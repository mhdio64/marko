# Obsidian-Style Unified Live Editor with Syntax Folding and Expansion

## Context
1. Marko previously featured a binary distinction between Live Preview (ProseMirror WYSIWYG) and Source Mode (raw `<textarea>`), with an additional "View Raw" toggle button in the Viewer.
2. In typical Markdown workflows (exemplified by Obsidian), users expect a **Unified Live Editor**:
   - When the cursor is outside an element, raw Markdown formatting delimiters (`# `, `**...**`, `*...*`, `[text](url)`, `$$...$$`) are folded away, presenting a clean, beautifully formatted document.
   - When the cursor enters an element or block, its underlying Markdown syntax expands dynamically inline, allowing the user to inspect and edit Markdown markup directly without mode toggling.
3. The redundant "View Raw" button in the Viewer header cluttered the workspace chrome when Live Preview already serves as the canonical editor.

## Decision
1. **Unified Live Editor Paradigm**:
   - Establish Live Preview as the primary, default single-surface editor.
   - Remove the redundant `View Raw` toggle button from `Viewer.tsx`.
   - Keep plain-text Source Mode available as a secondary shortcut (`Ctrl+/`) for bulk operations or inspecting raw documents.
2. **Dynamic Syntax Folding & Expansion**:
   - Implement ProseMirror decoration plugins and node view state handlers that track cursor and selection coordinates.
   - For inline elements (`bold`, `italic`, `code`, `link`, `mathInline`):
     - Display syntax delimiters when selection intersects the node.
     - Fold (conceal or dim) delimiters when selection moves away.
   - For block elements (`heading`, `codeBlock`, `mathBlock`, `callout`):
     - Reveal block indicators (e.g. heading hash levels `# `, code block fence ````lang`) upon block focus.
     - Render clean formatted headers and styled syntax-highlighted code blocks upon unfocus.
3. **Preserve Slim 32px Formatting Toolbar**:
   - Retain the top 32px slim icon toolbar for mouse-oriented users (RTL/LTR direction, table creation, bold, lists), complementing keyboard-driven Markdown authoring.

## Consequences
- Seamless single-surface writing and reading experience matching Obsidian Live Preview.
- Instant roundtrip Markdown syntax visibility without switching to a raw text view.
- Elimination of redundant viewing controls in the application header.
