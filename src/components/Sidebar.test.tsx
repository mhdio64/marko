import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import React from "react";
import { Sidebar } from "./Sidebar";
import { TabProvider } from "../context/TabContext";
import { InMemoryWorkspaceHost } from "../services/workspaceHost";

describe("Sidebar component", () => {
  let host: InMemoryWorkspaceHost;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    host = new InMemoryWorkspaceHost();
  });

  const TestWrapper: React.FC<{ children: React.ReactNode; testHost?: InMemoryWorkspaceHost }> = ({
    children,
    testHost = host,
  }) => <TabProvider host={testHost}>{children}</TabProvider>;

  it("applies collapsed class when isOpen is false", () => {
    const { container } = render(
      <TestWrapper>
        <Sidebar isOpen={false} />
      </TestWrapper>
    );

    const sidebar = container.querySelector(".marko-sidebar");
    expect(sidebar).toHaveClass("collapsed");
  });

  it("pins workspace folder controls to the top of the sidebar", () => {
    const { container } = render(
      <TestWrapper>
        <Sidebar isOpen={true} />
      </TestWrapper>
    );

    const folderControls = container.querySelector(".sidebar-folder-controls");
    const content = container.querySelector(".sidebar-content");
    expect(folderControls).toBeInTheDocument();
    expect(content).toBeInTheDocument();
    expect(screen.getByText("Workspace Folder")).toBeInTheDocument();
  });

  it("scans workspace directory and lists markdown files", async () => {
    host.files.set("/workspace/folder/doc1.md", "# Doc 1 Content");
    host.files.set("/workspace/folder/doc2.markdown", "# Doc 2 Content");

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

    await waitFor(() => {
      expect(screen.getByText("doc1.md")).toBeInTheDocument();
      expect(screen.getByText("doc2.markdown")).toBeInTheDocument();
    });

    // Clicking file opens it in a tab
    fireEvent.click(screen.getByText("doc1.md"));
    await waitFor(() => {
      expect(screen.getByText("doc1.md").closest("button")).toHaveClass("active");
    });
  });

  it("displays error message when directory scan fails", async () => {
    host.nextListDirectoryError = "Directory '/invalid' does not exist";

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
    host.nextFolderDialogResult = "/chosen/folder";
    host.files.set("/chosen/folder/readme.md", "# Readme Content");

    render(
      <TestWrapper>
        <Sidebar isOpen={true} />
      </TestWrapper>
    );

    const browseBtn = screen.getByTestId("sidebar-browse-folder-btn");
    fireEvent.click(browseBtn);

    await waitFor(() => {
      expect(screen.getByText("readme.md")).toBeInTheDocument();
    });
  });

  it("opens file from file manager when clicking Open in sidebar header", async () => {
    host.nextFileDialogResult = "/chosen/file.md";
    host.files.set("/chosen/file.md", "# Chosen File Content");

    render(
      <TestWrapper>
        <Sidebar isOpen={true} />
      </TestWrapper>
    );

    const openBtn = screen.getByTestId("sidebar-open-file-btn");
    fireEvent.click(openBtn);

    await waitFor(() => {
      expect(host.files.has("/chosen/file.md")).toBe(true);
    });
  });

  it("renders bidirectional filename with bdi element in folder list", async () => {
    host.files.set("/workspace/یادداشت.md", "# Persian Note");

    const { container } = render(
      <TestWrapper>
        <Sidebar isOpen={true} />
      </TestWrapper>
    );

    const input = screen.getByPlaceholderText(/folder path/i);
    const scanBtn = screen.getByRole("button", { name: /scan|open folder/i });

    fireEvent.change(input, { target: { value: "/workspace" } });
    fireEvent.click(scanBtn);

    await waitFor(() => {
      const bdi = container.querySelector(".file-name bdi");
      expect(bdi).toBeInTheDocument();
      expect(bdi?.textContent).toBe("یادداشت.md");
    });
  });

  it("highlights active tab file item in sidebar list", async () => {
    host.files.set("/workspace/folder/doc1.md", "# Doc 1");
    host.files.set("/workspace/folder/doc2.md", "# Doc 2");

    render(
      <TestWrapper>
        <Sidebar isOpen={true} />
      </TestWrapper>
    );

    const input = screen.getByPlaceholderText(/folder path/i);
    const scanBtn = screen.getByRole("button", { name: /scan|open folder/i });
    fireEvent.change(input, { target: { value: "/workspace/folder" } });
    fireEvent.click(scanBtn);

    await waitFor(() => {
      expect(screen.getByText("doc1.md")).toBeInTheDocument();
    });

    const fileBtn = screen.getByText("doc1.md");
    fireEvent.click(fileBtn);

    await waitFor(() => {
      expect(fileBtn.closest("button")).toHaveClass("active");
    });
  });

  it("allows dragging resize handle to change width", () => {
    render(
      <TestWrapper>
        <Sidebar isOpen={true} />
      </TestWrapper>
    );

    const handle = screen.getByRole("separator", { name: /resize sidebar/i });
    expect(handle).toBeInTheDocument();

    fireEvent.mouseDown(handle, { clientX: 260 });
    fireEvent.mouseMove(window, { clientX: 320 });
    fireEvent.mouseUp(window);

    expect(localStorage.getItem("marko:sidebar-width")).toBe("320");
  });
});
