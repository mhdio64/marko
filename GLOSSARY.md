# Marko

Cross-platform high-performance Markdown viewer and editor with first-class Persian bidirectional support.

## Language

**Live Preview**:
In-place visual editing mode where Markdown syntax renders formatted elements directly in the document with Obsidian-style syntax folding and expansion.
_Avoid_: WYSIWYG, Split View

**Syntax Folding**:
The dynamic concealment of raw Markdown markup symbols (such as asterisks, hashes, brackets, and math delimiters) when the editing cursor is outside an element, presenting a clean, formatted document view.
_Avoid_: Markdown hiding, auto-collapse

**Syntax Expansion**:
The inline revelation of underlying Markdown syntax delimiters when the cursor enters an element or block, allowing direct markup editing without switching modes.
_Avoid_: Markup reveal, raw toggle

**Unified Live Editor**:
A single-surface document interface combining real-time typography rendering with inline syntax expansion and folding, eliminating separate preview and source views.
_Avoid_: Hybrid mode, dual editor

**Document Workspace**:
The unified session coordinator managing open document tabs, dirty state tracking, debounced atomic persistence, and file association lifecycles behind a single host seam.
_Avoid_: Tab manager, file controller

**Source Mode**:
Plain text editing mode displaying raw unrendered Markdown formatting syntax.
_Avoid_: Raw mode, Code view

**Block**:
An isolated document node (such as a paragraph, heading, table, list item, or code fence) with independent layout and text direction.
_Avoid_: Section, element

**Auto-Direction**:
Automatic detection and assignment of text direction (RTL or LTR) to a block based on its first strong Unicode character.
_Avoid_: Auto-align, text flipping

**Manual Direction**:
Explicit assignment of text direction (RTL or LTR) to an active block or selection by the user, superseding Auto-Direction.
_Avoid_: Force align, hard-coded direction

**BiDi Isolation**:
Stylistic and algorithmic isolation of embedded text segments (such as Latin brand names, technical terms, inline code, or formulas) within a block of the opposite direction, preventing character reordering and punctuation corruption.
_Avoid_: Mixed text hack, inline alignment

**Ephemeral Scrollbar**:
An auto-hiding, floating vertical scrollbar positioned at the far window edge that smoothly reveals itself during active scrolling or pointer hover and fades away when idle.
_Avoid_: Static scrollbar, gutter bar

**Syntax Highlighting**:
The semantic tokenization and contextual colorization of code blocks according to programming language grammar rules using theme-consistent palettes.
_Avoid_: Code coloring, rich code formatting

**Reading Column**:
Centered content container with constrained maximum width and responsive horizontal padding ensuring comfortable margin spacing and optimal line measure.
_Avoid_: Text box, content gutter

**Unified Header**:
Single consolidated window header combining application branding, document tab workspace, and global action controls within one horizontal bar featuring borderless ghost action buttons, subtle vertical section dividers, and elevated active tab indicator.
_Avoid_: Titlebar stack, top chrome, boxed button toolbar

**Floating Island Toolbar**:
A horizontally centered, capsule-shaped floating formatting toolbar positioned above the reading column with subtle elevation and frosted-glass backdrop, combining editing tools with atomic save status.
_Avoid_: Fixed toolbar, top bar, formatting ribbon

**Smart Paste**:
Pipeline that converts structured HTML/rich-text clipboard data into clean GitHub-Flavored Markdown while preserving tables, code blocks, and language tags.
_Avoid_: Rich paste, format preservation

**Visual Table**:
An interactive table node inside Live Preview supporting in-place row and column manipulations that serializes to GitHub Flavored Markdown syntax.
_Avoid_: Grid, spreadsheet

**Atomic Save**:
File persistence mechanism executing in the Rust backend that writes to a temporary file before atomically replacing the target file to prevent data loss.
_Avoid_: Direct write, buffer dump

**GitHub Callout**:
A specialized blockquote alert formatted according to GitHub standards (`NOTE`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`) with distinct accents and icons.
_Avoid_: Admonition, alert box

**Frontmatter Card**:
A dedicated collapsible card rendered at the document head displaying and editing YAML frontmatter parameters.
_Avoid_: Header block, meta table
