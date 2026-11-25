# Robust BiDi Auto-Direction, HTML Tag Stripping, and Source Mode RTL

## Context
When loading markdown documents that contain embedded HTML formatting (common in Persian GitHub READMEs such as `Vazir-Code-Font`), lines frequently start with tags like `<p dir="rtl">`, `<a href="...">`, or `<h1 dir="rtl">`.
Previously, the directional detection engine (`detectDirection`) analyzed the raw string from index 0. The first non-neutral character encountered in `<p>` was the Latin letter `p` (or `h` in `<h1>`), falsely categorizing entire Persian paragraphs as English/LTR.
Furthermore:
1. `tiptap-markdown` had `html: false`, resulting in HTML blocks rendering as literal code text on screen rather than formatted document elements.
2. The plain-text Source Mode (`<textarea>`) lacked `dir="auto"` and `unicode-bidi: plaintext`, forcing all raw Persian text to align to the left.
3. Inline code blocks had `text-align: left !important`, which could disrupt inline bidirectional embedding flow in RTL lines.

## Decision
1. **HTML-Aware Direction Detection**:
   - `detectDirection` strips HTML tags (`<[^>]+>`) prior to evaluating the first strong Unicode character.
   - Any explicit `dir="rtl"` or `dir="ltr"` attribute declared within HTML tags on that line is honored immediately with highest priority.
2. **HTML Parsing in Live Preview**:
   - Enable `html: true` in `tiptap-markdown` configuration so that valid HTML blocks with direction tags (`<p dir="rtl">`, `<br />`, `<h1>`) parse cleanly into document nodes.
3. **BiDi in Source Mode**:
   - Equip the Source Mode `<textarea>` with `dir="auto"` and `unicode-bidi: plaintext; text-align: start;`, ensuring each paragraph or line naturally aligns according to its dominant script.
4. **Strict BiDi Isolation**:
   - Enforce `unicode-bidi: isolate;` across inline code, links, math, and formatted segments in RTL contexts, while keeping `text-align: left` exclusive to block `pre` elements.

## Consequences
- Persian markdown documents with embedded HTML tags automatically align right and apply the Dastkhat Persian font.
- Source Mode natively supports Persian and mixed bidirectional text alongside Live Preview.
- Inline technical terms and code snippets embed seamlessly within Persian sentences without punctuation flipping.
