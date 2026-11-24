# 04: Per-Block Bidirectional Auto-Direction (BiDi Engine)

**What to build:** An automatic text direction engine that evaluates each document Block node independently based on its leading strong Unicode character. Persian paragraphs flow right-to-left (RTL) while English paragraphs and code blocks remain left-to-right (LTR), with correct inline mixed text alignment and a manual `Ctrl+Shift` direction override shortcut.

**Blocked by:** 02: In-Place Live Preview & Atomic Save

**Status:** ready-for-agent

- [ ] Paragraphs and headings starting with Persian/Arabic characters automatically receive `dir="rtl"`.
- [ ] Paragraphs starting with Latin characters or code fences automatically receive `dir="ltr"`.
- [ ] Inline mixed English words, numbers, and punctuation inside Persian sentences render with correct punctuation placement.
- [ ] Pressing `Ctrl+Shift` (or clicking a block menu button) toggles manual direction override on the current block.
- [ ] Automated tests verify that leading Persian characters assign `dir="rtl"` in the document node AST.
