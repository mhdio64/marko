# Specification: Marko – Cross-Platform Bidirectional Markdown Viewer and Editor

Status: ready-for-agent

## Problem Statement

Users who read and write Persian or mixed Persian-English Markdown documents face significant friction with existing desktop tools:
1. **Poor Bidirectional (BiDi) Rendering**: In standard Markdown editors, mixing Persian sentences with English technical terms, code snippets, numbers, or brackets leads to severe cursor jumping, inverted punctuation, misaligned lists, and broken reading flow. Global RTL toggles break English code blocks, while global LTR makes Persian illegible.
2. **Broken Tables & Complex Elements**: Editing Markdown pipe tables in raw text when mixed with RTL text is confusing and visually distorted. Delimiters jump across lines, making table authoring painful.
3. **Loss of Structure from AI & Web Pasting**: Copying formatted answers from ChatGPT, Claude, Gemini, or websites into typical Markdown editors pastes either unformatted plain text (breaking tables and code syntax) or unrendered raw HTML, requiring tedious manual reformatting.
4. **Heavy Resource Footprint or Ugly UIs**: Existing editors are either heavy Electron applications that consume gigabytes of memory and take seconds to open a single file, or lightweight native editors lacking modern web typography, GitHub styling, and custom font integration.
5. **Lack of Native Persian Typography**: Persian text rendered in system default fonts (like Tahoma or Arial) looks unpolished and uninviting. Users want a clean, modern aesthetic with dedicated Persian typography (Dastkhat font) that works seamlessly offline.

## Solution

Marko is a lightweight, ultra-fast, cross-platform (Windows, macOS, Linux) desktop Markdown viewer and editor built on Tauri v2 with a native Rust core and a modern web frontend.

It provides:
- **Instant Launch & File Opening**: Native Rust file handling and process startup without the memory overhead of Electron.
- **In-Place Live Preview**: Visual document editing powered by TipTap/ProseMirror, rendering formatted elements, tables, and typography in-place without the distraction of raw syntax, while allowing instant toggling to raw Source Mode.
- **Per-Block Auto-Direction**: Automatic Unicode-based text direction for each Block (paragraphs, headings, lists), ensuring Persian text flows RTL while English paragraphs and code blocks flow LTR, supplemented by quick manual overrides.
- **Smart Paste Pipeline**: Intelligent clipboard conversion that parses rich HTML copied from ChatGPT, Claude, Gemini, and web browsers into clean GitHub-Flavored Markdown (GFM), preserving tables, language-tagged code blocks, and formatting intact.
- **Embedded Dastkhat Typography**: Local bundling of the Dastkhat font for body and heading text paired with a monospace font for code blocks, completely offline without OS font installation.
- **Visual Tables**: In-place interactive table editing (row/column manipulation, cell navigation via Tab, cell alignment) that serializes automatically to clean GFM pipe tables.
- **GitHub Themes**: Pixel-accurate GitHub Light (default) and GitHub Dark themes using Primer design tokens, with an auto-sync option matching the operating system theme.
- **Multi-Tab Document Shell**: Fast tab management for multiple open documents, OS file association for double-click opening, and a collapsible sidebar for recent files and folder browsing.
- **Atomic Persistence & Export**: Safe debounced atomic saving in Rust, with single-click export to PDF, self-contained HTML, and formatted clipboard copy.

## User Stories

### Document Opening & Workspace
1. As a user, I want Marko to launch in under a second and open `.md` files immediately, so that I can use it as my default system Markdown viewer.
2. As a user, I want to double-click any `.md` or `.markdown` file in my operating system's file manager, so that it opens in a new tab inside Marko.
3. As a user, I want to have multiple tabs open simultaneously, so that I can view and edit multiple documents without opening separate windows.
4. As a user, I want to see a collapsible sidebar with a list of recent files, so that I can quickly switch between documents I am working on.
5. As a user, I want to open a directory as a workspace folder, so that I can navigate between related Markdown files in the sidebar tree.
6. As a user, I want dragging and dropping a Markdown file into the application window to open it in a new tab.

### Bidirectional & Persian Typography
7. As a Persian writer, I want paragraphs starting with Persian text to automatically format as right-to-left (RTL), so that punctuation and sentences flow naturally.
8. As a technical writer, I want paragraphs starting with English text or code to remain left-to-right (LTR), so that technical content is not reversed.
9. As a writer, I want inline English words, numbers, and technical terms inside a Persian sentence to display with correct punctuation placement at the end of the sentence.
10. As a writer, I want to press a keyboard shortcut (such as `Ctrl+Shift` or `Ctrl+Alt+D`) to force-toggle a block's direction between RTL and LTR when automatic detection needs override.
11. As a reader, I want all Persian prose and headings to render using the bundled Dastkhat font by default, so that documents look beautiful and calligraphic.
12. As a programmer, I want code fences and inline code snippets to render using a clean monospace font (such as JetBrains Mono), so that indentation and symbols remain aligned.
13. As an offline user, I want the Dastkhat and monospace fonts to work without an internet connection or requiring manual font installation in my OS.
14. As a power user, I want to customize the body font, code font, and base font size in application settings if I prefer alternative typography.

### Live Preview & Editing Experience
15. As a writer, I want to edit text in Live Preview mode where headers, bold text, lists, and quotes render visually as I type, so that I see my document's true layout without raw Markdown syntax clutter.
16. As a writer, I want to press `Ctrl+/` or click a toggle button to switch instantly into Source Mode, so that I can inspect or edit raw Markdown syntax directly.
17. As a writer, I want standard Markdown shortcuts (e.g., `# ` for heading, `- ` for list, `> ` for quote, `**text**` for bold) to automatically format inline in Live Preview.
18. As a writer, I want YAML frontmatter at the top of a document to render as a collapsible Frontmatter Card, so that metadata remains editable without disrupting the prose.

### Smart Paste & AI Integration
19. As a developer, I want to copy answers with tables and code blocks from ChatGPT, Gemini, or Claude and paste them into Marko, so that tables and code fences paste as perfectly structured Markdown rather than broken text.
20. As a researcher, I want copying formatted text from web browsers and pasting it into Marko to retain headings, lists, bold/italics, and links converted to clean Markdown.
21. As a user, I want to press `Ctrl+Shift+V` to paste clipboard content as unformatted plain text whenever I want to bypass rich conversion.
22. As a Persian speaker, I want pasted AI content containing Persian text and English code to retain appropriate RTL/LTR directionality for each block.

### Visual Tables
23. As a writer, I want to insert a table with a quick shortcut or slash command, so that I can structure tabular data effortlessly.
24. As a writer, I want to add or remove rows and columns by clicking contextual controls on table borders or using a floating toolbar.
25. As a writer, I want pressing `Tab` inside a table cell to navigate to the next cell, and pressing `Tab` on the last cell of a row to automatically append a new row.
26. As a Persian writer, I want table columns containing Persian text to align to the right, so that data reads comfortably in Persian.
27. As a user, I want the visual table to serialize into a clean, aligned GitHub-Flavored Markdown pipe table upon saving, so that external tools can parse the file identically.

### Extended Syntax & Rich Elements
28. As a reader, I want GitHub Callout blocks (`> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, `> [!CAUTION]`) to render with GitHub icons, colored borders, and distinct background accents.
29. As a task manager, I want task list items (`- [ ]` and `- [x]`) to render as interactive checkboxes that toggle state with a click in Live Preview.
30. As a student or engineer, I want math equations written in LaTeX (`$math$` and `$$math$$`) to render into crisp mathematical formulas using KaTeX.
31. As a writer, I want strikethrough (`~~text~~`), footnotes, and horizontal rules to render faithfully according to GFM specifications.

### Themes & Visual Style
32. As a user, I want Marko to launch in GitHub Light theme by default, featuring authentic GitHub Primer colors and borders.
33. As a night-time user, I want to switch to GitHub Dark theme via a header toggle or settings, so that reading in low-light environments is comfortable.
34. As an OS user, I want an "Auto (Sync with OS)" theme setting that mirrors my operating system's light/dark mode preference without restarting the app.
35. As a user, I want switching themes to occur instantaneously and smoothly without a white flash or page reload.

### File Persistence & Safety
36. As a user, I want my edits to be automatically saved with an intelligent debounce (Atomic Save), so that I never lose work when closing a tab or switching applications.
37. As a cautious user, I want the option in settings to disable auto-save and use manual saving (`Ctrl+S`), displaying a modified dot indicator (`*`) on the tab when unsaved changes exist.
38. As a user, I want file writes to be atomic in the Rust backend, ensuring that an unexpected power loss or system crash never corrupts the original file.
39. As a user, I want opening a file that was modified externally on disk to notify me or reload seamlessly so that I am always looking at the latest content.

### Export & Sharing
40. As a user, I want to export my document to a PDF file that preserves the exact layout, Dastkhat font, and RTL direction, so that I can print or send it to others.
41. As a user, I want to export a standalone HTML file with embedded CSS and fonts, so that anyone can view the document in any browser without installing fonts.
42. As a user, I want a "Copy as Formatted HTML" command, so that I can paste styled Persian text with tables directly into Microsoft Word, Telegram, or email clients.

### Performance & Edge Cases
43. As a user opening a massive Markdown document (e.g., >2MB or >10,000 lines), I want Marko to stream the file in Rust and offer a high-performance Source Mode, so that the application never freezes or drops frames.

## Implementation Decisions

### 1. Architectural Foundation & Runtime
- **Desktop Shell**: Tauri v2 application with a lightweight Rust backend and a modern web frontend (Vite + TypeScript).
- **Process Separation**:
  - The Rust backend owns direct file system operations, file watching, atomic saving, system dialogs, OS file association hooks, and binary exports.
  - The web frontend owns document rendering, typography, editing interactions, and theme management.
- **Inter-Process Communication (IPC)**: Minimal, typed Tauri commands for `open_file`, `save_file_atomic`, `list_recent_files`, and `export_pdf`.

### 2. Document & Editor Engine
- **Engine**: TipTap / ProseMirror core running in headless mode with custom extensions.
- **Document Model**: Tree-based AST of Block nodes (Paragraph, Heading, CodeFence, Table, TaskItem, Callout, FrontmatterCard).
- **Bidirectional Isolation**:
  - Every Block node schema maintains a `dir` attribute (`"rtl"`, `"ltr"`, or `"auto"`).
  - An extension runs on text insertion or block creation, evaluating the Unicode directional class of the block's leading strong character (`\p{Bidi_Class=Right_To_Left}` or `\p{Bidi_Class=Arabic_Letter}`).
  - Manual direction toggle sets an explicit `dir` attribute override on the selected Block node.
- **Mode Switching**:
  - Live Preview: ProseMirror visual DOM rendering with decorations.
  - Source Mode: CodeMirror or plain textarea view synchronized bidirectionally with the ProseMirror document state on toggle.

### 3. Smart Paste Pipeline
- **Paste Interceptor**: Handles the `paste` event on the editor DOM.
- **Processing Logic**:
  1. Inspect clipboard types: if `text/html` exists, pass it through an HTML-to-Markdown converter (e.g. Turndown configured with GFM plugins).
  2. Normalize AI artifacts: clean up code block language labels, strip ChatGPT/Claude copy-button HTML wrappers, and reconstruct table tags.
  3. Detect block direction on incoming paragraphs before inserting into the ProseMirror document.
  4. If `Ctrl+Shift+V` is pressed or only `text/plain` is available, insert text without HTML transformation.

### 4. Typography & Theme System
- **Font Distribution**: WOFF2 font files for Dastkhat (`Dastkhat-Regular.woff2`, `Dastkhat-Bold.woff2`) and JetBrains Mono are bundled directly into the frontend assets directory.
- **Font Face CSS**: Defined with `@font-face` referencing local asset URLs; `font-display: swap` is bypassed using local bundled fonts so no flash of unstyled text (FOUT) occurs.
- **Themes**: CSS variables structured according to GitHub Primer color tokens:
  - Light: `--color-canvas-default: #ffffff; --color-fg-default: #1f2328; --color-border-default: #d1d5db; ...`
  - Dark: `--color-canvas-default: #0d1117; --color-fg-default: #e6edf3; --color-border-default: #30363d; ...`
- **Theme Switching**: Toggled by updating a `data-theme="light|dark"` attribute on the root `<html>` element.

### 5. Table & Extended Syntax Nodes
- **Table Node**: TipTap Table extension with custom cell controls, column resizing handles, and RTL column alignment heuristics based on cell content.
- **GitHub Callout Node**: Custom Blockquote sub-type parsing `> [!TYPE]` into a designated DOM container with GitHub Primer SVG icons and colored border accents.
- **Math Node**: KaTeX rendering component that parses `$math$` inline and `$$math$$` display blocks, displaying live visual math when not focused and raw LaTeX syntax when the cursor enters the node.
- **Frontmatter Card Node**: Node at position 0 in the document parsed from leading YAML delimiters `---`, presenting a collapsible visual key-value editor.

### 6. Persistence & File Safety
- **Atomic File Writing**:
  - Rust backend writes data to a temporary file in the same directory (`.<filename>.tmp`).
  - Upon successful write and sync, it performs an atomic rename over the destination path.
- **Auto-Save Engine**: Frontend debounces document changes (e.g., 800ms) before invoking `save_file_atomic`.
- **Dirty State Tracking**: Document version/hash counter compared against disk state to drive tab dirty badges.

## Testing Decisions

### Guiding Philosophy
- Tests must verify observable behavior at high-level boundaries rather than private implementation details.
- Unit tests must avoid coupling to internal component state; they should interact via the primary seams.

### Primary Testing Seams
1. **Editor Document & State Seam (Frontend Core)**:
   - **Boundary**: The headless TipTap/ProseMirror editor instance and its Markdown serializer/deserializer.
   - **Inputs Tested**:
     - Markdown strings loaded into the editor.
     - Simulated paste events containing AI clipboard HTML (ChatGPT, Claude, Gemini tables, code fences).
     - Text typing events with Persian vs English starting characters.
     - Execution of direction toggle, table manipulation, and callout commands.
   - **Outputs Asserted**:
     - Serialized Markdown string output (roundtrip fidelity).
     - DOM / AST structure: verifying that block nodes contain correct `dir="rtl"` or `dir="ltr"` attributes.
     - Correct GFM table pipe syntax serialization.
2. **Native Tauri Command Seam (Rust Backend)**:
   - **Boundary**: Tauri command handlers for file reading, atomic writing, and export.
   - **Inputs Tested**: Valid and invalid file paths, concurrent write requests, large file buffers.
   - **Outputs Asserted**: Atomic file persistence (no corruption on failure), proper encoding handling (UTF-8 with Persian characters), and export generation.

## Out of Scope

The following items are deliberately excluded from this specification:
1. **Cloud Sync & User Accounts**: Marko is an offline-first, local-file viewer and editor. No proprietary cloud storage, login systems, or backend account servers are included.
2. **Real-Time Multiplayer Collaboration**: No CRDT or WebSocket peer-to-peer editing; file sharing occurs through standard file storage, Git, or cloud drives.
3. **Full IDE Capabilities**: Marko is not a code editor or IDE. It does not provide terminal emulators, Git staging/commit graphs, or Language Server Protocol (LSP) integrations.
4. **Mobile Applications**: Native iOS or Android clients are out of scope for the desktop MVP.
5. **WYSIWYG Word-Processor Features**: Page layout features like arbitrary floating image wrapping, margins per section, or Word `.docx` WYSIWYG pagination are excluded.

## Further Notes

- **License Compliance**: The Dastkhat font is licensed under its open-source license (`OFL-1.1` or project license from `dastyar-io/dastkhat-font`); license notices must be distributed in the bundled assets.
- **Privacy & Telemetry**: Marko contains zero tracking, analytics, or external network requests.
