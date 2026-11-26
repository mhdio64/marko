import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
// @ts-expect-error no @types/node in browser tsconfig
import fs from "node:fs";
// @ts-expect-error no @types/node in browser tsconfig
import path from "node:path";
import { Editor } from "./Editor";

vi.mock("../services/fileService", () => ({
  saveFileAtomic: vi.fn().mockResolvedValue(undefined),
  readFileContent: vi.fn(),
}));

describe("Visual Interactive Tables in Editor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders GFM markdown pipe tables into visual table nodes in Live Preview", () => {
    const tableMarkdown = `| Name | Role | Location |
| --- | --- | --- |
| Alice | Engineer | Tehran |
| Bob | Designer | London |
`;

    const { container } = render(
      <Editor initialContent={tableMarkdown} filePath="table-test.md" />
    );

    const table = container.querySelector("table");
    expect(table).toBeInTheDocument();

    const headers = container.querySelectorAll("th");
    expect(headers).toHaveLength(3);
    expect(headers[0]).toHaveTextContent("Name");
    expect(headers[1]).toHaveTextContent("Role");
    expect(headers[2]).toHaveTextContent("Location");

    const cells = container.querySelectorAll("td");
    expect(cells).toHaveLength(6);
    expect(cells[0]).toHaveTextContent("Alice");
    expect(cells[1]).toHaveTextContent("Engineer");
    expect(cells[2]).toHaveTextContent("Tehran");
  });

  it("serializes interactive visual tables back to clean GFM pipe table syntax on save or mode switch", () => {
    const tableMarkdown = `| Item | Quantity |
| --- | --- |
| Apple | 10 |
| Banana | 20 |
`;

    const { container } = render(<Editor initialContent={tableMarkdown} filePath="roundtrip.md" />);

    // Switch to Source Mode to inspect serialized Markdown
    fireEvent.keyDown(container.firstChild as Element, { key: "/", ctrlKey: true });

    const textarea = screen.getByTestId("editor-source-textarea") as HTMLTextAreaElement;
    expect(textarea).toBeInTheDocument();
    expect(textarea.value).toMatch(/\|\s*Item\s*\|\s*Quantity\s*\|/);
    expect(textarea.value).toMatch(/\|\s*-+\s*\|\s*-+\s*\|/);
    expect(textarea.value).toMatch(/\|\s*Apple\s*\|\s*10\s*\|/);
    expect(textarea.value).toMatch(/\|\s*Banana\s*\|\s*20\s*\|/);
  });

  it("inserts a table when clicking the 'Insert Table' button in toolbar", () => {
    const { container } = render(<Editor initialContent="" filePath="insert.md" />);

    expect(container.querySelector("table")).not.toBeInTheDocument();

    const insertBtn = screen.getByTestId("insert-table-btn");
    expect(insertBtn).toBeInTheDocument();

    fireEvent.click(insertBtn);

    const table = container.querySelector("table");
    expect(table).toBeInTheDocument();

    // Default inserted table is 3 rows (1 header + 2 body) and 3 columns
    const rows = container.querySelectorAll("tr");
    expect(rows).toHaveLength(3);

    const headers = container.querySelectorAll("th");
    expect(headers).toHaveLength(3);

    const cells = container.querySelectorAll("td");
    expect(cells).toHaveLength(6);
  });

  it("displays contextual table controls when cursor is in a table and performs row/column operations", () => {
    const tableMarkdown = `| H1 | H2 |
| --- | --- |
| A1 | A2 |
| B1 | B2 |
`;

    let editorInstance: any = null;
    const { container } = render(
      <Editor
        initialContent={tableMarkdown}
        filePath="controls.md"
        onEditorReady={(ed) => {
          editorInstance = ed;
        }}
      />
    );

    // Place cursor inside the first td (tableCell)
    act(() => {
      let targetPos: number | null = null;
      editorInstance.state.doc.descendants((node: any, pos: number) => {
        if (node.type.name === "tableCell" && targetPos === null) {
          targetPos = pos + 1;
        }
      });
      if (targetPos !== null) {
        editorInstance.commands.setTextSelection(targetPos);
      }
    });

    // Contextual toolbar should now be rendered
    const contextToolbar = screen.getByTestId("table-context-toolbar");
    expect(contextToolbar).toBeInTheDocument();

    // 1. Add Row After
    const addRowAfterBtn = screen.getByTestId("table-add-row-after");
    fireEvent.click(addRowAfterBtn);
    expect(container.querySelectorAll("tr")).toHaveLength(4); // was 3 (1 header + 2 body), now 4

    // 2. Delete Row
    const deleteRowBtn = screen.getByTestId("table-delete-row");
    fireEvent.click(deleteRowBtn);
    expect(container.querySelectorAll("tr")).toHaveLength(3);

    // 3. Add Column After
    const addColAfterBtn = screen.getByTestId("table-add-col-after");
    fireEvent.click(addColAfterBtn);
    expect(container.querySelectorAll("th")).toHaveLength(3); // was 2 cols, now 3 cols

    // 4. Delete Column
    const deleteColBtn = screen.getByTestId("table-delete-col");
    fireEvent.click(deleteColBtn);
    expect(container.querySelectorAll("th")).toHaveLength(2);

    // 5. Delete Table
    const deleteTableBtn = screen.getByTestId("table-delete-table");
    fireEvent.click(deleteTableBtn);
    expect(container.querySelector("table")).not.toBeInTheDocument();
    expect(screen.queryByTestId("table-context-toolbar")).not.toBeInTheDocument();
  });

  it("styles contextual table action buttons with auto width and nowrap to prevent vertical text wrapping", () => {
    const editorCssPath = path.resolve("src/components/Editor.css");
    const editorCss = fs.readFileSync(editorCssPath, "utf-8");

    expect(editorCss).toMatch(/\.table-action-btn\s*\{[^}]*width:\s*auto;/);
    expect(editorCss).toMatch(/\.table-action-btn\s*\{[^}]*white-space:\s*nowrap;/);
  });

  it("handles Tab navigation through cells and automatically appends a new row at the table end", () => {
    const tableMarkdown = `| C1 | C2 |
| --- | --- |
| R1 | R2 |
`;

    let editorInstance: any = null;
    const { container } = render(
      <Editor
        initialContent={tableMarkdown}
        filePath="tab-test.md"
        onEditorReady={(ed) => {
          editorInstance = ed;
        }}
      />
    );

    // Position cursor at the beginning of the table
    act(() => {
      editorInstance.commands.focus("start");
    });

    const proseMirror = container.querySelector(".ProseMirror")!;

    // Press Tab on first cell (C1) -> navigates to C2
    fireEvent.keyDown(proseMirror, { key: "Tab", code: "Tab" });
    expect(container.querySelectorAll("tr")).toHaveLength(2);

    // Press Tab on C2 -> navigates to R1
    fireEvent.keyDown(proseMirror, { key: "Tab", code: "Tab" });
    expect(container.querySelectorAll("tr")).toHaveLength(2);

    // Press Tab on R1 -> navigates to R2 (last cell of table)
    fireEvent.keyDown(proseMirror, { key: "Tab", code: "Tab" });
    expect(container.querySelectorAll("tr")).toHaveLength(2);

    // Press Tab on R2 (last cell) -> automatically creates a new row!
    fireEvent.keyDown(proseMirror, { key: "Tab", code: "Tab" });
    expect(container.querySelectorAll("tr")).toHaveLength(3);

    // Press Tab again on the new row's first cell -> moves to second cell
    fireEvent.keyDown(proseMirror, { key: "Tab", code: "Tab" });
    expect(container.querySelectorAll("tr")).toHaveLength(3);

    // Press Tab again on the new row's second cell -> appends another row!
    fireEvent.keyDown(proseMirror, { key: "Tab", code: "Tab" });
    expect(container.querySelectorAll("tr")).toHaveLength(4);
  });

  it("renders Persian text in table cells with RTL direction and right-alignment", () => {
    const persianTable = `| نام | نقش | شهر |
| --- | --- | --- |
| سارا | مدیر محصول | تهران |
| John | Developer | London |
`;

    const { container } = render(
      <Editor initialContent={persianTable} filePath="persian-table.md" />
    );

    const headers = container.querySelectorAll("th");
    // All three headers are Persian
    expect(headers[0]).toHaveAttribute("dir", "rtl");
    expect(headers[1]).toHaveAttribute("dir", "rtl");
    expect(headers[2]).toHaveAttribute("dir", "rtl");

    const cells = container.querySelectorAll("td");
    // Row 1: Persian text
    expect(cells[0]).toHaveAttribute("dir", "rtl"); // سارا
    expect(cells[1]).toHaveAttribute("dir", "rtl"); // مدیر محصول
    expect(cells[2]).toHaveAttribute("dir", "rtl"); // تهران

    // Row 2: English text
    expect(cells[3]).toHaveAttribute("dir", "ltr"); // John
    expect(cells[4]).toHaveAttribute("dir", "ltr"); // Developer
    expect(cells[5]).toHaveAttribute("dir", "ltr"); // London
  });

  it("supports alignment markers and preserves them in roundtrip serialization", () => {
    const alignedTable = `| Left | Center | Right |
| :--- | :---: | ---: |
| L1 | C1 | R1 |
| L2 | C2 | R2 |
`;

    const { container } = render(<Editor initialContent={alignedTable} filePath="aligned.md" />);

    // Switch to source mode to inspect serialization
    fireEvent.keyDown(container.firstChild as Element, { key: "/", ctrlKey: true });
    const textarea = screen.getByTestId("editor-source-textarea") as HTMLTextAreaElement;

    expect(textarea.value).toMatch(/\|\s*:--+\s*\|\s*:--+:\s*\|\s*--+:\s*\|/);
  });
});
