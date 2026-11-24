# TipTap and ProseMirror as Core Editor Engine

Marko requires seamless bidirectional text isolation, live interactive tables, and in-place element formatting without broken cursors. We chose TipTap/ProseMirror because its node-based document model treats blocks and tables as distinct structured AST nodes, allowing precise `dir="rtl"` / `dir="ltr"` encapsulation and rich table manipulation while serializing cleanly to Markdown.
