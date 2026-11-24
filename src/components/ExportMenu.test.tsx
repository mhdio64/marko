import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ExportMenu } from "./ExportMenu";
import * as exportService from "../utils/exportService";
import { TabProvider } from "../context/TabContext";

vi.mock("../utils/exportService", () => ({
  copyFormattedHtml: vi.fn().mockResolvedValue(true),
  exportStandaloneHtml: vi.fn().mockReturnValue("<html>mock</html>"),
  exportPdf: vi.fn(),
  renderDocumentHtml: vi.fn().mockReturnValue("<p>mock</p>"),
  generateStandaloneHtml: vi.fn().mockReturnValue("<!DOCTYPE html><html>mock</html>"),
  downloadFile: vi.fn(),
}));

describe("ExportMenu component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the Export trigger button in closed state", () => {
    render(
      <TabProvider>
        <ExportMenu />
      </TabProvider>
    );

    const triggerBtn = screen.getByRole("button", { name: /export/i });
    expect(triggerBtn).toBeInTheDocument();
    expect(triggerBtn).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("opens the dropdown menu when trigger button is clicked", () => {
    render(
      <TabProvider>
        <ExportMenu />
      </TabProvider>
    );

    const triggerBtn = screen.getByRole("button", { name: /export/i });
    fireEvent.click(triggerBtn);

    expect(triggerBtn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menu")).toBeInTheDocument();

    expect(screen.getByRole("menuitem", { name: /export to pdf/i })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: /export to html/i })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: /copy formatted html/i })).toBeInTheDocument();
  });

  it("copies formatted HTML and shows feedback toast when 'Copy Formatted HTML' is clicked", async () => {
    render(
      <TabProvider>
        <ExportMenu content={"# Persian text\nمتن تستی"} title="MyDoc" />
      </TabProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: /export/i }));
    const copyBtn = screen.getByRole("menuitem", { name: /copy formatted html/i });
    fireEvent.click(copyBtn);

    expect(exportService.copyFormattedHtml).toHaveBeenCalledWith(
      expect.objectContaining({
        markdown: "# Persian text\nمتن تستی",
        title: "MyDoc",
      })
    );

    // Toast notification should appear
    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/copied to clipboard/i);
    });

    // Dropdown menu should close
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("exports standalone HTML and shows feedback toast when 'Export to HTML' is clicked", async () => {
    render(
      <TabProvider>
        <ExportMenu content={"# HTML Export\nمحتوا"} title="Document 1" />
      </TabProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: /export/i }));
    const exportHtmlBtn = screen.getByRole("menuitem", { name: /export to html/i });
    fireEvent.click(exportHtmlBtn);

    expect(exportService.exportStandaloneHtml).toHaveBeenCalledWith(
      expect.objectContaining({
        markdown: "# HTML Export\nمحتوا",
        title: "Document 1",
      })
    );

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/html exported/i);
    });

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("triggers PDF export and shows feedback toast when 'Export to PDF' is clicked", async () => {
    render(
      <TabProvider>
        <ExportMenu content="# PDF Export" title="DocPDF" />
      </TabProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: /export/i }));
    const exportPdfBtn = screen.getByRole("menuitem", { name: /export to pdf/i });
    fireEvent.click(exportPdfBtn);

    expect(exportService.exportPdf).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/print dialog/i);
    });

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("closes dropdown menu when Escape key is pressed", () => {
    render(
      <TabProvider>
        <ExportMenu />
      </TabProvider>
    );

    const triggerBtn = screen.getByRole("button", { name: /export/i });
    fireEvent.click(triggerBtn);
    expect(screen.getByRole("menu")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("displays error toast when copyFormattedHtml rejects", async () => {
    vi.mocked(exportService.copyFormattedHtml).mockRejectedValueOnce(
      new Error("Clipboard permission denied")
    );

    render(
      <TabProvider>
        <ExportMenu content="# Failing copy" />
      </TabProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: /export/i }));
    const copyBtn = screen.getByRole("menuitem", { name: /copy formatted html/i });
    fireEvent.click(copyBtn);

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/permission denied|failed/i);
    });
  });
});
