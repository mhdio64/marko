# 03: Bundled Dastkhat Typography & GitHub Themes

**What to build:** An offline-first typography system bundling the Dastkhat font for Persian prose and headings, paired with a clean monospace font (JetBrains Mono) for code blocks. Implements pixel-accurate GitHub Light (default) and GitHub Dark themes using Primer tokens with instant switching and operating system theme auto-sync.

**Blocked by:** 02: In-Place Live Preview & Atomic Save

**Status:** resolved

- [x] Dastkhat font files (`.woff2`) bundled into local assets and loaded via `@font-face` without network access.
- [x] JetBrains Mono font bundled and applied to code blocks, inline code, and technical delimiters.
- [x] GitHub Light theme active by default with Primer colors, borders, and typography scales.
- [x] GitHub Dark theme available with instant toggle and zero white flash.
- [x] "Sync with OS" theme mode automatically matches operating system dark/light mode preference.
- [x] Visual tests verify font rendering and theme token consistency.
