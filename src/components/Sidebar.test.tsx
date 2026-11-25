import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import React from "react";
import { Sidebar } from "./Sidebar";
import { TabProvider } from "../context/TabContext";
import * as fileService from "../services/fileService";

vi.mock("../services/fileService", () => ({
  readFileContent: vi.fn(),
  saveFileAtomic: vi.fn(),
  listDirectoryFiles: vi.fn(),
  getCliArgs: vi.fn(),
  openFileDialog: vi.fn(),
  openFolderDialog: vi.fn(),
}));

describe("Sidebar component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <TabProvider>{children}</TabProvider>
  );

  it("applies collapsed class when isOpen is false", () => {
    const { container } = render(
      <TestWrapper>
        <Sidebar isOpen={false} />
      </TestWrapper>
    );

    const sidebar = container.querySelector(".marko-sidebar");
    expect(sidebar).toHaveClass("collapsed");
  });

  it("renders Recent Files section with empty state when no recent files", () => {
    render(
      <TestWrapper>
        <Sidebar isOpen={true} />
      </TestWrapper>
    );

    expect(screen.getByText("Recent Files")).toBeInTheDocument();
    expect(screen.getByText(/no recent files/i)).toBeInTheDocument();
  });

  it("displays recent files and opens file when clicked", async () => {
    localStorage.setItem(
      "marko:recent-files",
      JSON.stringify(["/workspace/docs/guide.md", "/workspace/notes.md"])
    );
    vi.mocked(fileService.readFileContent).mockResolvedValueOnce("# Guide Content");

    render(
      <TestWrapper>
        <Sidebar isOpen={true} />
      </TestWrapper>
    );

    expect(screen.getByText("guide.md")).toBeInTheDocument();
    expect(screen.getByText("notes.md")).toBeInTheDocument();

    fireEvent.click(screen.getByText("guide.md"));

    await waitFor(() => {
      expect(fileService.readFileContent).toHaveBeenCalledWith("/workspace/docs/guide.md");
    });
  });

  it("scans workspace directory and lists markdown files", async () => {
    const mockFiles = [
      "/workspace/folder/doc1.md",
      "/workspace/folder/doc2.markdown",
    ];
    vi.mocked(fileService.listDirectoryFiles).mockResolvedValueOnce(mockFiles);
    vi.mocked(fileService.readFileContent).mockResolvedValueOnce("# Doc 1 Content");

    render(
      <TestWrapper>
        <Sidebar isOpen={true} />
      </TestWrapper>
    );

    expect(screen.getByText("Workspace Folder")).toBeInTheDocument();

    const input = screen.getByPlaceholderText(/folder path/i);
    const scanBtn = screen.getByRole("button", { name: /scan|open folder/i });

    fireEvent.change(input, { target: { value: "/workspace/folder" } });
    fireEvent.click(scanBtn);

    expect(fileService.listDirectoryFiles).toHaveBeenCalledWith("/workspace/folder");

    await waitFor(() => {
      expect(screen.getByText("doc1.md")).toBeInTheDocument();
      expect(screen.getByText("doc2.markdown")).toBeInTheDocument();
    });

    // Clicking file opens it in a tab
    fireEvent.click(screen.getByText("doc1.md"));
    await waitFor(() => {
      expect(fileService.readFileContent).toHaveBeenCalledWith("/workspace/folder/doc1.md");
    });
  });

  it("displays error message when directory scan fails", async () => {
    vi.mocked(fileService.listDirectoryFiles).mockRejectedValueOnce(
      new Error("Directory '/invalid' does not exist")
    );

    render(
      <TestWrapper>
        <Sidebar isOpen={true} />
      </TestWrapper>
    );

    const input = screen.getByPlaceholderText(/folder path/i);
    const scanBtn = screen.getByRole("button", { name: /scan|open folder/i });

    fireEvent.change(input, { target: { value: "/invalid" } });
    fireEvent.click(scanBtn);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Directory '/invalid' does not exist");
    });
  });

  it("displays empty message when folder contains no markdown files", async () => {
    vi.mocked(fileService.listDirectoryFiles).mockResolvedValueOnce([]);

    render(
      <TestWrapper>
        <Sidebar isOpen={true} />
      </TestWrapper>
    );

    const input = screen.getByPlaceholderText(/folder path/i);
    const scanBtn = screen.getByRole("button", { name: /scan|open folder/i });

    fireEvent.change(input, { target: { value: "/empty" } });
    fireEvent.click(scanBtn);

    await waitFor(() => {
      expect(screen.getByText(/no markdown files found/i)).toBeInTheDocument();
    });
  });

  it("browses folder via native folder dialog and scans directory automatically", async () => {
    vi.mocked(fileService.openFolderDialog).mockResolvedValueOnce("/chosen/folder");
    vi.mocked(fileService.listDirectoryFiles).mockResolvedValueOnce([
      "/chosen/folder/readme.md",
    ]);

    render(
      <TestWrapper>
        <Sidebar isOpen={true} />
      </TestWrapper>
    );

    const browseBtn = screen.getByTestId("sidebar-browse-folder-btn");
    fireEvent.click(browseBtn);

    await waitFor(() => {
      expect(fileService.openFolderDialog).toHaveBeenCalled();
      expect(fileService.listDirectoryFiles).toHaveBeenCalledWith("/chosen/folder");
      expect(screen.getByText("readme.md")).toBeInTheDocument();
    });
  });

  it("opens file from file manager when clicking Open in sidebar header", async () => {
    vi.mocked(fileService.openFileDialog).mockResolvedValueOnce("/chosen/file.md");
    vi.mocked(fileService.readFileContent).mockResolvedValueOnce("# Chosen File Content");

    render(
      <TestWrapper>
        <Sidebar isOpen={true} />
      </TestWrapper>
    );

    const openBtn = screen.getByTestId("sidebar-open-file-btn");
    fireEvent.click(openBtn);

    await waitFor(() => {
      expect(fileService.openFileDialog).toHaveBeenCalled();
      expect(fileService.readFileContent).toHaveBeenCalledWith("/chosen/file.md");
    });
  });
});
