# Unified Compact Header and Slim Formatting Toolbar

## Context
Marko's top window area previously stacked three independent horizontal bars:
1. Application Header (48px)
2. TabBar (32px)
3. Editor Formatting Toolbar (40px)

Totaling ~120px of vertical height, this three-tier stack squandered vertical screen real estate on desktop monitors, created visual clutter, and pushed markdown content downward. In addition, wide text-based buttons for theme selection and file operations took excessive horizontal room.

## Decision
1. **Unified Header**: Merge the TabBar directly into the main application header row (`38px` total height), housing window navigation, the active tab workspace, and quick actions within a single unified bar.
2. **Icon-Only Header Controls**:
   - Theme toggle condensed into a single cyclical 28x28px icon button (`Sun` / `Moon` / `Laptop`).
   - "Open File" and "Export" reduced to minimal icon buttons with tooltips.
3. **Slim Formatting Toolbar**:
   - Reduce the editor formatting toolbar height to `32px` with refined `24x24px` micro-buttons, faint dividers, and compact icon sizing (`13px`).

## Consequences
- Recovers ~45% of vertical chrome height (from ~120px down to ~70px total).
- Clean, browser/IDE-class minimalist aesthetic (inspired by VS Code, Obsidian, and modern browsers).
- Maximizes the vertical viewing and editing area for Markdown documents.
