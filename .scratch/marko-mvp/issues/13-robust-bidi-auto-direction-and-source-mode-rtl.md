# 13: Robust BiDi Auto-Direction, HTML Tag Stripping, and Source Mode RTL

**What to build:**
1. Update `src/utils/bidi.ts` to detect explicit `dir="rtl"` / `dir="ltr"` HTML attributes and strip HTML tags (`<[^>]+>`) before finding the first strong directional character.
2. Enable `html: true` in `tiptap-markdown` in `src/components/Editor.tsx` so embedded HTML tags render as formatted blocks with their intended direction.
3. Update `src/components/Editor.tsx` and `src/components/Editor.css` to add `dir="auto"` and `unicode-bidi: plaintext; text-align: start;` to `.editor-source-textarea`.
4. Refine inline code and span BiDi isolation in `src/components/Editor.css` ensuring `text-align: left` is exclusive to block `pre`.
5. Add comprehensive unit tests in `src/utils/bidi.test.ts` and `src/components/Editor.test.tsx` verifying HTML tag stripping and Source Mode direction.

**Blocked by:** None

**Status:** resolved

- [x] Enhance `detectDirection` in `bidi.ts` with explicit `dir` check and HTML tag stripping.
- [x] Add unit tests in `bidi.test.ts` for HTML tags and mixed BiDi strings.
- [x] Configure `html: true` and `dir="auto"` in `Editor.tsx`.
- [x] Update `Editor.css` with `unicode-bidi: plaintext` and refined inline code isolation.
- [x] Run full test suites and verify build.
