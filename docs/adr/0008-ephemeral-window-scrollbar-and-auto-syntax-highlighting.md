# Ephemeral Window Scrollbar and Automatic Syntax Highlighting

## Context
1. In Source Mode (`Ctrl+/`), the `<textarea>` was internally scrolling within the bounded 860px Reading Column, causing its vertical scrollbar to sit in the middle-right of the window rather than at the window's outer right edge.
2. The scrollbars were native, thick, non-themed OS scrollbars that remained permanently visible, cluttering the reading view.
3. Code blocks (e.g. `@font-face` in README files) lacked syntax highlighting and rendered as monochrome text, lacking visual distinction for keywords, properties, strings, and comments.

## Decision
1. **Window-Edge Unified Scrollbar**:
   - The Source Mode `<textarea>` auto-resizes its height to fit content without internal scrolling.
   - The full-width container (`.editor-source-container`, width 100%) performs vertical scrolling, placing the scrollbar on the far-right edge of the application window in both Live Preview and Source Mode.
2. **Ephemeral Minimal Scrollbar**:
   - Implement a modern 6px floating scrollbar with rounded corners (`border-radius: 4px`).
   - The scrollbar thumb remains completely invisible when idle and smoothly transitions into view during active scrolling (`is-scrolling` state) or upon pointer hover over the container margin.
   - Supports light and dark theme palettes.
3. **Automatic Syntax Highlighting Engine**:
   - Integrate `CodeBlockLowlight` with `lowlight` (highlight.js common language set) into TipTap StarterKit (disabling default unstyled `codeBlock`).
   - Support both explicit code fence language tags (e.g. ````css`, ````javascript`) and **automatic language detection** via `lowlight.highlightAuto()` when no language is specified.
   - Style code tokens using GitHub Light and GitHub Dark theme palettes.
4. **Code Language Badge**:
   - Render a subtle uppercase language badge in the top-right corner of code blocks reflecting explicit or auto-detected syntax.

## Consequences
- Clean, uncluttered reading column free of vertical scrollbar dividers.
- Responsive, elegant scroll feedback mirroring macOS/Obsidian-style ephemeral scrollbars.
- Vivid, readable code blocks for code exploration and editing across both light and dark modes.
