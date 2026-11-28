import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import React from "react";
import { RecentFilesMenu } from "./RecentFilesMenu";
import { TabProvider } from "../context/TabContext";
import { InMemoryWorkspaceHost } from "../services/workspaceHost";

describe("RecentFilesMenu component", () => {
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

  it("renders recent files toggle button in header", () => {
    render(
      <TestWrapper>
        <RecentFilesMenu />
      </TestWrapper>
    );

    const btn = screen.getByTestId("header-recent-files-btn");
    expect(btn).toBeInTheDocument();
    expect(btn).toHaveAttribute("title", "Recent Files");
  });

  it("opens dropdown and displays empty state when there are no recent files", () => {
    render(
      <TestWrapper>
        <RecentFilesMenu />
      </TestWrapper>
    );

    const btn = screen.getByTestId("header-recent-files-btn");
    fireEvent.click(btn);

    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(screen.getByText(/no recent files/i)).toBeInTheDocument();
  });

  it("displays recent files list and opens tab when a file item is clicked", async () => {
    host.recentFiles = ["/workspace/docs/guide.md", "/workspace/notes.md"];
    host.files.set("/workspace/docs/guide.md", "# Guide Content");
    host.files.set("/workspace/notes.md", "# Notes Content");

    render(
      <TestWrapper>
        <RecentFilesMenu />
      </TestWrapper>
    );

    const btn = screen.getByTestId("header-recent-files-btn");
    fireEvent.click(btn);

    expect(screen.getByText("guide.md")).toBeInTheDocument();
    expect(screen.getByText("notes.md")).toBeInTheDocument();

    fireEvent.click(screen.getByText("guide.md"));

    await waitFor(() => {
      // Dropdown closes after selecting a file
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });
  });

  it("renders bidirectional filename with bdi tag", () => {
    host.recentFiles = ["/workspace/یادداشت.md"];

    const { container } = render(
      <TestWrapper>
        <RecentFilesMenu />
      </TestWrapper>
    );

    const btn = screen.getByTestId("header-recent-files-btn");
    fireEvent.click(btn);

    const bdi = container.querySelector(".recent-file-name bdi");
    expect(bdi).toBeInTheDocument();
    expect(bdi?.textContent).toBe("یادداشت.md");
  });

  it("requires two-step confirmation before clearing recent files", async () => {
    host.recentFiles = ["/workspace/test.md"];

    render(
      <TestWrapper>
        <RecentFilesMenu />
      </TestWrapper>
    );

    const btn = screen.getByTestId("header-recent-files-btn");
    fireEvent.click(btn);

    expect(screen.getByText("test.md")).toBeInTheDocument();

    const clearBtn = screen.getByTitle("Clear recent files history");
    expect(clearBtn).toHaveTextContent("Clear");

    // First click: enters confirmation mode
    fireEvent.click(clearBtn);
    expect(screen.getByText("Confirm?")).toBeInTheDocument();
    expect(screen.getByText("test.md")).toBeInTheDocument();

    // Second click: confirms and clears
    const confirmBtn = screen.getByText("Confirm?");
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(screen.getByText(/no recent files/i)).toBeInTheDocument();
    });
  });

  it("closes dropdown when Escape key is pressed", () => {
    render(
      <TestWrapper>
        <RecentFilesMenu />
      </TestWrapper>
    );

    const btn = screen.getByTestId("header-recent-files-btn");
    fireEvent.click(btn);
    expect(screen.getByRole("menu")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});
