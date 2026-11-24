# 01: Core Desktop Shell & Basic Markdown Viewer

**What to build:** A lightweight, cross-platform desktop application built on Tauri v2 and Rust with a modern web frontend. The app launches immediately, provides native window controls, and can open and display a local `.md` file passed via file dialog or command-line argument.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Tauri v2 project initialized with Rust backend and modern TypeScript frontend.
- [ ] Application window launches quickly with low memory footprint on Windows, macOS, and Linux.
- [ ] Rust command `read_file_content` reads UTF-8 `.md` files asynchronously from disk.
- [ ] Frontend displays the opened Markdown file content.
- [ ] Basic unit tests verify file reading IPC commands and initial component mounting.
