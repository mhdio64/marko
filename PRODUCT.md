# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Technical writers, developers, researchers, and bilingual knowledge workers authoring or reviewing Markdown documents in Persian or mixed Persian-English. They frequently work with inline code, language-tagged code blocks, math equations, tables, and AI-generated outputs (ChatGPT, Claude, Gemini) where standard editors suffer from cursor jumping, reversed punctuation, broken tables, or heavy memory footprints.

## Product Purpose

Marko is a lightweight, ultra-fast, cross-platform desktop Markdown viewer and editor with first-class Persian bidirectional support. It provides an instant-launch, distraction-free reading and authoring environment that eliminates BiDi formatting friction while preserving clean, standard GitHub-Flavored Markdown files. Success means Marko serves reliably as the operating system's default `.md` handler with sub-second launch, flawless per-block text direction, and zero data loss.

## Positioning

Unlike bloated Electron-based Markdown tools or editors with crude global RTL switches that distort code and punctuation, Marko combines a native Rust core (Tauri v2) with an in-place Unified Live Editor (TipTap/ProseMirror). It features Obsidian-style syntax folding/expansion, automatic per-block Unicode text direction, BiDi isolation for embedded Latin terms, embedded offline Dastkhat Persian typography, and intelligent clipboard conversion of AI-generated rich text directly into clean GFM.

## Operating Context

Desktop operating systems (Linux, macOS, Windows) launched via OS file associations (double-clicking `.md` files), command-line invocation, or drag-and-drop. Used in focused reading, technical documentation authoring, research note organization, and rapid editing of local Markdown files with multi-tab session management.

## Capabilities and Constraints

- **Unified Live Editor**: In-place visual editing with syntax folding and expansion; instant toggle to raw Source Mode (`Ctrl+/`).
- **Bidirectional Engine**: Per-block auto-direction based on first strong Unicode character, manual direction overrides, and inline BiDi isolation for embedded code, numbers, and Latin terms.
- **Smart Paste Pipeline**: Intercepts rich HTML clipboard data from AI tools and web pages, converting them into clean GitHub-Flavored Markdown while preserving code blocks and tables.
- **Visual Tables**: Interactive table editing (row/column manipulation, cell navigation via Tab) serializing automatically to GFM pipe tables.
- **Rich Syntax Nodes**: KaTeX math rendering (`$math$`, `$$math$$`), GitHub Callouts (`[!NOTE]`, `[!WARNING]`, etc.), interactive task lists, and collapsible Frontmatter Cards for YAML.
- **Atomic Persistence**: Debounced auto-save executed via atomic file replacement in the Rust backend (`save_file_atomic`).
- **Typography & Themes**: Bundled offline Dastkhat font, monospace code font (JetBrains Mono), and GitHub Primer Light and Dark themes with auto-sync to OS preferences.
- **Document Workspace**: Multi-tab document shell, dirty state tracking, and export to PDF, HTML, and formatted clipboard.
- **Constraints**: Local-first and offline-only; no proprietary cloud sync or remote user tracking; pure standard GFM storage on disk.

## Brand Commitments

- **Name**: Marko
- **Typography**: Bundled Dastkhat font (`Dastkhat-Regular.woff2`, `Dastkhat-Bold.woff2`) for Persian body and headings; JetBrains Mono for monospace blocks.
- **Visual Identity**: Clean GitHub Primer aesthetic (Light and Dark) prioritizing reading comfort, scannable typography, and subtle chrome (Unified Header, Floating Island Toolbar, Ephemeral Scrollbar).

## Evidence on Hand

- `GLOSSARY.md`: Authoritative domain model and terminology (Live Preview, Unified Live Editor, BiDi Isolation, Ephemeral Scrollbar, Floating Island Toolbar, Smart Paste).
- `docs/adr/`: Architecture Decision Records (0001 through 0012) defining technical and UI boundaries.
- `.scratch/marko-mvp/spec.md`: Fully resolved MVP specification and user stories.
- `src/` & `src-tauri/`: Complete working Tauri v2 application codebase with automated test suites.
- Absence: No cloud backend, telemetry, or user accounts exist or should be fabricated.

## Product Principles

1. **Uncompromising Bidirectional Fidelity**: Persian and English text coexist naturally without inverted punctuation, cursor disorientation, or broken inline code.
2. **Sub-Second Native Performance**: Instant launch, minimal memory usage, and smooth rendering via Tauri v2, serving comfortably as the default OS Markdown viewer.
3. **Single-Surface Focus**: Content and syntax meet inside a single unified editing surface with inline folding rather than jarring split-pane views.
4. **Safe, Predictable Local Persistence**: All changes persist atomically to disk without risk of file corruption, preserving standard GFM compatibility.

## Accessibility & Inclusion

- Native Persian typography and reading rhythm tailored for RTL comfort.
- WCAG-compliant color contrast using GitHub Primer light and dark palette tokens.
- Full keyboard accessibility for tabs, block direction overrides, mode toggles, and table navigation.
