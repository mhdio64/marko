import { Table as BaseTable } from "@tiptap/extension-table";
export { TableRow } from "@tiptap/extension-table-row";
export { TableCell } from "@tiptap/extension-table-cell";
export { TableHeader } from "@tiptap/extension-table-header";

export const Table = BaseTable.extend({
  addStorage() {
    return {
      markdown: {
        serialize(state: any, node: any) {
          state.inTable = true;

          const rows: { text: string; isHeader: boolean; align: string | null }[][] = [];

          node.forEach((rowNode: any) => {
            const cells: { text: string; isHeader: boolean; align: string | null }[] = [];
            rowNode.forEach((cellNode: any) => {
              const savedOut = state.out;
              state.out = "";

              const blockTexts: string[] = [];
              cellNode.forEach((childBlock: any) => {
                const blockSavedOut = state.out;
                state.out = "";
                state.renderInline(childBlock);
                const rendered = state.out.trim();
                if (rendered) {
                  blockTexts.push(rendered);
                }
                state.out = blockSavedOut;
              });

              state.out = savedOut;

              let cellText = blockTexts.join("<br>").replace(/\r?\n/g, "<br>");
              // Escape pipes not already escaped
              cellText = cellText.replace(/(?<!\\)\|/g, "\\|");

              const isHeader = cellNode.type.name === "tableHeader";
              const align = cellNode.attrs.align || null;

              cells.push({ text: cellText, isHeader, align });
            });
            rows.push(cells);
          });

          if (rows.length === 0) {
            state.inTable = false;
            return;
          }

          const columnCount = rows.reduce((max, r) => Math.max(max, r.length), 0);
          if (columnCount === 0) {
            state.inTable = false;
            return;
          }

          // Compute max width per column (minimum 3 characters for standard GFM '---')
          const colWidths = Array.from<number>({ length: columnCount }).fill(3);
          const colAlignments: (string | null)[] = Array.from<string | null>({
            length: columnCount,
          }).fill(null);

          rows.forEach((r) => {
            for (let i = 0; i < columnCount; i++) {
              const cell = r[i];
              if (cell) {
                if (cell.text.length > colWidths[i]) {
                  colWidths[i] = cell.text.length;
                }
                if (!colAlignments[i] && cell.align) {
                  colAlignments[i] = cell.align;
                }
              }
            }
          });

          const pad = (s: string, width: number) =>
            s + " ".repeat(Math.max(0, width - s.length));

          const formatDelimiter = (width: number, align: string | null) => {
            const w = Math.max(3, width);
            if (align === "center") {
              return `:${"-".repeat(Math.max(1, w - 2))}:`;
            }
            if (align === "right") {
              return `${"-".repeat(Math.max(2, w - 1))}:`;
            }
            if (align === "left") {
              return `:${"-".repeat(Math.max(2, w - 1))}`;
            }
            return "-".repeat(w);
          };

          const headerRow = rows[0];
          const hasHeader = headerRow.some((c) => c.isHeader);

          // Render Header Row
          const headerTexts = Array.from({ length: columnCount }).map((_, i) =>
            hasHeader ? headerRow[i]?.text || "" : headerRow[i]?.text || `Col ${i + 1}`
          );

          state.write("| ");
          state.write(headerTexts.map((t, i) => pad(t, colWidths[i])).join(" | "));
          state.write(" |");
          state.ensureNewLine();

          // Render Delimiter Row
          state.write("| ");
          state.write(
            colWidths
              .map((w, i) => formatDelimiter(w, colAlignments[i]))
              .join(" | ")
          );
          state.write(" |");
          state.ensureNewLine();

          // Render Body Rows
          const bodyRows = hasHeader ? rows.slice(1) : rows;
          bodyRows.forEach((r) => {
            state.write("| ");
            const bodyTexts = Array.from({ length: columnCount }).map((_, i) =>
              pad(r[i]?.text || "", colWidths[i])
            );
            state.write(bodyTexts.join(" | "));
            state.write(" |");
            state.ensureNewLine();
          });

          state.closeBlock(node);
          state.inTable = false;
        },
        parse: {
          // Handled by markdown-it
        },
      },
    };
  },
});
