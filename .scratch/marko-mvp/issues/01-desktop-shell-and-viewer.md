# 01: Core Desktop Shell & Basic Markdown Viewer

**What to build:** A lightweight, cross-platform desktop application built on Tauri v2 and Rust with a modern web frontend. The app launches immediately, provides native window controls, and can open and display a local `.md` file passed via file dialog or command-line argument.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Tauri v2 project initialized with Rust backend and modern TypeScript frontend.
- [x] Application window launches quickly with low memory footprint on Windows, macOS, and Linux.
- [x] Rust command `read_file_content` reads UTF-8 `.md` files asynchronously from disk.
- [x] Frontend displays the opened Markdown file content.
- [x] Basic unit tests verify file reading IPC commands and initial component mounting.

## Answer

Ticket 01 has been fully implemented following strict Test-Driven Development (TDD):
1. **Desktop Shell Initialization**:
   - Initialized Tauri v2 desktop application with React 19, Vite, and TypeScript.
   - Configured Cargo workspace (`Cargo.toml`) and `src-tauri` crate (`marko_lib`).
   - Setup Vitest testing environment with JSDOM and `@testing-library/react`.

2. **Rust Backend (`read_file_content`)**:
   - Implemented asynchronous Tauri command `read_file_content` in `src-tauri/src/commands.rs` using `tokio::fs::read_to_string`.
   - Returns string content on success or descriptive error message on failure.
   - Verified with unit tests covering valid UTF-8 files (including Persian characters) and missing/non-existent files.

3. **Frontend Markdown Viewer**:
   - Implemented `Viewer` component in `src/components/Viewer.tsx` and service `src/services/fileService.ts`.
   - Provides file path input, open action, loading state, error banner, and markdown content viewer container.
   - Verified with component unit tests covering initial rendering, IPC invocation, error handling, and `filePath` auto-loading.

4. **Test Verification**:
   - Rust: `cargo test` (2 passing tests).
   - Frontend: `pnpm test` (6 passing tests across 2 test suites).
   - Build: `pnpm build` (TypeScript check and bundle compilation passing).
