# Floating Island Toolbar Architecture

## Context
1. Marko previously featured a full-width, fixed 32px top toolbar (`.editor-toolbar`) pinned across the entire width of the window between the unified header and the document surface.
2. The full-width bar separated the reading column visually with sharp horizontal borders and pushed the content area down regardless of scroll position.
3. Modern writing tools (such as Obsidian, Notion, and Typora) emphasize a clean, distraction-free typographic canvas where editing controls float contextually over the reading measure rather than spanning window edges.

## Decision
1. **Transition to Floating Island Toolbar**:
   - Replace the full-width fixed header bar with a horizontally centered, capsule-shaped (pill) floating island positioned above the document reading column.
   - Use `position: sticky` anchored at the top of the editor body with subtle elevation (`box-shadow`) and frosted-glass background blur (`backdrop-filter: blur(8px)`).
2. **Consolidate Tools and Feedback**:
   - Integrate the rich-text formatting controls (`B`, `I`, `H1`, `H2`, lists, quote, code, table, direction) and the atomic save status indicator into a single cohesive island separated by a slender divider.
3. **Ergonomic Clearance**:
   - Adjust reading column top padding to ensure document headings and start-of-file content sit naturally below the floating toolbar when at scroll origin.

## Consequences
- Produces a seamless, focused reading and writing environment aligned with modern markdown editors.
- Maintains constant accessibility to formatting actions without requiring users to scroll back to the top of long documents.
- Unifies formatting controls and save status feedback into a single elevated island element.
