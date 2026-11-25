# Centered Reading Column and Minimal Manual Direction Controls

## Context
When displaying Markdown files on desktop displays, unconstrained full-width text layouts stretch reading lines excessively and stick content against the viewport boundaries with inadequate horizontal padding. Furthermore, relying exclusively on auto-detection for text direction makes it difficult for users to force English or Persian text to specific alignments, and bulky toolbar labels crowd the interface.

## Decision
1. **Direct Live Preview Mounting**: The viewer directly mounts the rich TipTap Live Preview engine for all opened documents by default, eliminating unrendered plain text fallbacks.
2. **Centered Reading Column**: Introduce a centered typography column constrained to `max-width: 860px` with responsive horizontal padding (`padding: 32px clamp(24px, 6vw, 72px)`) across both Live Preview and Source Mode.
3. **Minimal Icon-Only Toolbar**: Convert toolbar buttons into minimal, icon-based controls with tooltips, reducing visual clutter.
4. **Explicit Manual Direction Controls**: Expose dedicated RTL and LTR buttons (`AlignRight` and `AlignLeft`) backed by `Ctrl+Shift+R` and `Ctrl+Shift+L` shortcuts, applying per-block to preserve bilingual document structure.
