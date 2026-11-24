# 07: Extended Syntax (GitHub Alerts, Task Lists, KaTeX & Frontmatter)

**What to build:** Rich Markdown node extensions including GitHub Callout alerts (`> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, `> [!CAUTION]`) with official Primer icons, interactive task checkboxes (`- [ ]`), inline and block LaTeX math formulas rendered with KaTeX, and a collapsible Frontmatter Card at the top of documents.

**Blocked by:** 02: In-Place Live Preview & Atomic Save

**Status:** ready-for-agent

- [ ] Blockquotes formatted as `> [!TYPE]` render as styled GitHub callouts with distinct color borders and icons.
- [ ] Task lists render as clickable interactive checkboxes that toggle checked state in the Markdown source.
- [ ] Math expressions (`$math$` and `$$math$$`) render visual LaTeX formulas via KaTeX, revealing raw syntax on focus.
- [ ] YAML frontmatter at document top displays as a clean, collapsible Frontmatter Card.
- [ ] Automated tests verify parsing, rendering, and serialization of callouts, tasks, math, and frontmatter.
