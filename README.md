<p align="center">
  <img src="public/app-icon.png" width="128" height="128" alt="Marko Logo" />
</p>

<h1 align="center">Marko</h1>

<p align="center">
  <strong>High-performance, cross-platform Markdown viewer and editor with Obsidian-style Live Preview and first-class Persian bidirectional (BiDi) typography.</strong>
</p>

<p align="center">
  <a href="https://github.com/mhdio64/marko/releases/latest"><img src="https://img.shields.io/github/v/release/mhdio64/marko?style=flat-square&color=10b981" alt="Latest Release" /></a>
  <a href="https://github.com/mhdio64/marko/actions"><img src="https://img.shields.io/github/actions/workflow/status/mhdio64/marko/release.yml?style=flat-square" alt="Build Status" /></a>
  <img src="https://img.shields.io/badge/Tauri-v2-f59e0b?style=flat-square" alt="Tauri v2" />
  <img src="https://img.shields.io/badge/React-19-61dafb?style=flat-square" alt="React 19" />
  <img src="https://img.shields.io/badge/License-MIT-3b82f6?style=flat-square" alt="License: MIT" />
</p>

---

## Overview

**Marko** is an ultra-fast desktop Markdown viewer and editor designed to bridge the gap between modern, distraction-free document editing and complex bidirectional (RTL / LTR) typography.

Traditional editors force writers to choose between split-screen previews and raw code markup, while often mangling mixed Persian/Arabic and English text. Marko resolves this with an **Obsidian-style Live Preview** engine and strict **BiDi Isolation**, ensuring symbols, punctuation, code blocks, and math equations never break or reverse direction.

---

## ✨ Key Features

- **🚀 Obsidian-Style Live Preview**:
  A single, seamless document surface. Raw syntax characters (like asterisks, hashtags, and delimiters) automatically fold away when you read, and expand inline right under your cursor when editing.
- **🇮🇷 First-Class Persian & BiDi Support**:
  Intelligent per-block direction detection (Auto-Direction) with strict character isolation. Latin technical terms, code snippets, inline math, and punctuation marks never jump to the wrong side of the sentence.
- **📐 Standard Reading Column**:
  Ergonomically tuned 800px reading measure inspired by modern typography standards and Obsidian defaults, ensuring optimal readability and zero neck strain on ultrawide monitors.
- **📑 Document Workspace & Atomic Persistence**:
  Manage multiple files simultaneously in clean tabs. Supports middle-click mouse closure, flush-on-close safety, and atomic disk writes that prevent corruption.
- **📁 Pinned Workspace Folder & Navigation**:
  Browse your project directories with instant `.md` file scanning, pinned top controls, and dedicated recent files history.
- **🧮 Native KaTeX Math & Formula Rendering**:
  Write inline math with `$E = mc^2$` and complex block math with `$$\int_0^\infty ...$$` with instant live typesetting.
- **📊 Interactive Visual Tables & GitHub Callouts**:
  Visual tables with intuitive row and column controls, alongside GitHub-style Alert Callouts (`NOTE`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`).
- **🎨 Modern Theming**:
  Hand-crafted Dark and Light themes with persistent preferences and high contrast readability.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| <kbd>Ctrl</kbd> + <kbd>O</kbd> / <kbd>Cmd</kbd> + <kbd>O</kbd> | Open Markdown file via system dialog |
| <kbd>Ctrl</kbd> + <kbd>S</kbd> / <kbd>Cmd</kbd> + <kbd>S</kbd> | Save active document (opens *Save As* for untitled notes) |
| <kbd>Ctrl</kbd> + <kbd>B</kbd> / <kbd>Cmd</kbd> + <kbd>B</kbd> | Toggle Sidebar |
| <kbd>Middle Click</kbd> | Close document tab |
| <kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd> | Indent / outdent lists and navigate table cells |

---

## 📦 Downloads & Installation

Pre-built binaries for all major desktop platforms are available on the [**Releases Page**](https://github.com/mhdio64/marko/releases):

- **Linux**: Download `.AppImage` (standalone, portable) or `.deb` (Debian, Ubuntu).
- **Windows**: Download `.exe` (NSIS setup installer) or `.msi` (Windows Installer).
- **macOS**: Download `.dmg` (Universal binary supporting both Apple Silicon M1/M2/M3/M4 and Intel Macs).

---

## 🛠️ Development Setup

Marko is built with [Tauri v2](https://v2.tauri.app/), [React 19](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), and [TipTap / ProseMirror](https://tiptap.dev/).

### Prerequisites

- [Node.js](https://nodejs.org/) (v20+)
- [pnpm](https://pnpm.io/) (`corepack enable pnpm`)
- [Rust](https://www.rust-lang.org/tools/install) (stable toolchain)
- Platform-specific Tauri dependencies:
  - **Linux**: `libwebkit2gtk-4.1-dev`, `libappindicator3-dev`, `librsvg2-dev`, `patchelf`
  - **macOS**: Xcode Command Line Tools
  - **Windows**: Microsoft C++ Build Tools & WebView2

### Running Locally

```bash
# Clone the repository
git clone git@github.com:mhdio64/marko.git
cd marko

# Install dependencies
pnpm install

# Start development desktop environment
pnpm dev
# in another terminal:
pnpm tauri dev
```

### Running Tests

Marko maintains comprehensive unit and integration test coverage across all editing extensions, BiDi transformers, and workspace persistence adapters:

```bash
# Run all unit and integration tests (Vitest)
pnpm test

# Type-check and production bundle build
pnpm build
```

---

## 🏗️ Architecture

Marko follows a clean **Ports and Adapters** architecture:
- **`Document Workspace`**: Central coordinator for open document tabs, dirty computation, auto-save timers, and save status.
- **`WorkspaceHost` Seam**: Clean decoupled interface for all platform I/O with two concrete adapters:
  - `TauriWorkspaceHost`: Production runtime bridging to native Tauri IPC and native OS dialogs.
  - `InMemoryWorkspaceHost`: Deterministic, zero-mock in-memory adapter enabling lightning-fast unit tests.
- **`TipTap / ProseMirror Engine`**: Custom syntax expansion extensions and per-block BiDi text direction resolvers.

See [`docs/adr/`](docs/adr/) for architectural decision records.

---

## 📄 License

Marko is open-source software licensed under the [MIT License](LICENSE).
