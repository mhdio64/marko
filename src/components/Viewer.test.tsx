import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { Viewer } from "./Viewer";
import * as tauriCore from "@tauri-apps/api/core";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

describe("Viewer component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not show file path input bar by default per user requirement", () => {
    render(<Viewer />);
    expect(screen.queryByPlaceholderText(/enter file path/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /open file path/i })).toBeInTheDocument();
    expect(screen.getByTestId("viewer-content")).toHaveTextContent(/no document opened/i);
  });

  it("renders with file path input when defaultShowPathBar is enabled", () => {
    render(<Viewer defaultShowPathBar={true} />);
    expect(screen.getByPlaceholderText(/enter file path/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^open$/i })).toBeInTheDocument();
    expect(screen.getByTestId("viewer-content")).toHaveTextContent(/no document opened/i);
  });

  it("renders initial content if provided", () => {
    render(<Viewer initialContent="# Hello from initial content" />);
    expect(screen.getByTestId("viewer-content")).toHaveTextContent("# Hello from initial content");
  });

  it("loads and displays markdown file content via read_file_content IPC", async () => {
    const mockContent = "# سلام دنیا\nWelcome to Marko Markdown Viewer.";
    vi.mocked(tauriCore.invoke).mockResolvedValueOnce(mockContent);

    render(<Viewer defaultShowPathBar={true} />);

    const input = screen.getByPlaceholderText(/enter file path/i);
    const button = screen.getByRole("button", { name: /^open$/i });

    fireEvent.change(input, { target: { value: "C:/docs/sample.md" } });
    fireEvent.click(button);

    expect(tauriCore.invoke).toHaveBeenCalledWith("read_file_content", {
      path: "C:/docs/sample.md",
    });

    await waitFor(() => {
      expect(screen.getByTestId("viewer-content").textContent).toContain(mockContent);
    });
  });

  it("displays error message when read_file_content IPC rejects", async () => {
    vi.mocked(tauriCore.invoke).mockRejectedValueOnce("Failed to read file: Not found");

    render(<Viewer defaultShowPathBar={true} />);

    const input = screen.getByPlaceholderText(/enter file path/i);
    const button = screen.getByRole("button", { name: /^open$/i });

    fireEvent.change(input, { target: { value: "missing.md" } });
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Failed to read file: Not found");
    });
  });

  it("automatically loads file if filePath prop is provided", async () => {
    const mockContent = "# Auto loaded file content";
    vi.mocked(tauriCore.invoke).mockResolvedValueOnce(mockContent);

    render(<Viewer filePath="C:/docs/auto.md" />);

    await waitFor(() => {
      expect(tauriCore.invoke).toHaveBeenCalledWith("read_file_content", {
        path: "C:/docs/auto.md",
      });
      expect(screen.getByTestId("viewer-content").textContent).toContain(mockContent);
    });
  });

  it("toggles between raw view and Live Editor when toggle button is clicked", () => {
    render(<Viewer initialContent="# Raw markdown" defaultShowPathBar={true} />);

    expect(screen.getByRole("button", { name: /live editor/i })).toBeInTheDocument();
    expect(screen.getByText("# Raw markdown")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /live editor/i }));

    expect(screen.getByTestId("editor-live-preview")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /view raw/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /view raw/i }));
    expect(screen.queryByTestId("editor-live-preview")).not.toBeInTheDocument();
  });
});
