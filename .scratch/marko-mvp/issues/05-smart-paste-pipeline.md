# 05: Smart Paste Pipeline (AI & Web Clipboard to Markdown)

**What to build:** A smart clipboard handler that intercepts paste events containing rich HTML from sources like ChatGPT, Claude, Gemini, and web browsers, converting them into clean GitHub-Flavored Markdown while preserving tables, code blocks, language tags, and lists. Includes `Ctrl+Shift+V` for unformatted plain text paste.

**Blocked by:** 02: In-Place Live Preview & Atomic Save, 04: Per-Block Bidirectional Auto-Direction (BiDi Engine)

**Status:** ready-for-agent

- [ ] Paste event interceptor parses clipboard `text/html` through an HTML-to-Markdown pipeline.
- [ ] Tables, code blocks, language tags, and nested lists from ChatGPT, Claude, and Gemini paste as structured Markdown.
- [ ] Strips extraneous AI wrapper elements (such as copy button DOM artifacts) cleanly.
- [ ] Pasted Persian text respects per-block RTL direction rules upon insertion.
- [ ] Pressing `Ctrl+Shift+V` pastes unformatted plain text directly without HTML processing.
- [ ] Automated tests verify that sample HTML payloads from ChatGPT/Claude produce clean GFM output.
