# 09: Export Capabilities (PDF, HTML, Rich Formatted Copy)

**What to build:** Comprehensive export functionality enabling users to export documents to print-ready PDF files with full Dastkhat font and RTL fidelity, export to standalone self-contained HTML files with embedded styling and fonts, and copy formatted rich HTML to the clipboard for direct pasting into Microsoft Word, Telegram, or email.

**Blocked by:** 03: Bundled Dastkhat Typography & GitHub Themes, 04: Per-Block Bidirectional Auto-Direction (BiDi Engine)

**Status:** ready-for-agent

- [ ] Single-click PDF export produces a document preserving Dastkhat typography, RTL alignment, and table styles.
- [ ] HTML export produces a self-contained `.html` file with inlined styles and base64/local fonts.
- [ ] "Copy as Formatted HTML" command places rich rendered markup onto the system clipboard for external app pasting.
- [ ] Automated tests verify export command execution and HTML payload generation.
