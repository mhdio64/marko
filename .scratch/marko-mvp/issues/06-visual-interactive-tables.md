# 06: Visual Interactive Tables

**What to build:** An interactive table node in Live Preview that allows users to view and visually edit Markdown tables with intuitive row and column controls, keyboard navigation (Tab between cells, Enter to add row), right-alignment for Persian columns, and automatic serialization into standard GFM pipe syntax upon saving.

**Blocked by:** 02: In-Place Live Preview & Atomic Save, 04: Per-Block Bidirectional Auto-Direction (BiDi Engine)

**Status:** ready-for-agent

- [ ] GFM tables render as interactive visual grids in Live Preview mode.
- [ ] Contextual floating or border controls allow adding and deleting rows and columns.
- [ ] Pressing `Tab` navigates through cells and appends a new row when pressed at the end of the table.
- [ ] Cells and columns containing Persian text align to the right naturally.
- [ ] Document saving serializes the visual table into clean, well-aligned GFM pipe table Markdown syntax.
- [ ] Automated tests verify table node AST manipulation and serialization roundtrip.
