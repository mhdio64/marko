import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { Viewer } from "./Viewer";
import * as tauriCore from "@tauri-apps/api/core";
import * as tauriDialog from "@tauri-apps/plugin-dialog";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

vi.mock("@tauri-apps/plugin-dialog", () => ({
  open: vi.fn(),
}));

describe("Viewer component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not show file path input bar by default per user requirement and provides Open File button", () => {
    render(<Viewer />);
    expect(screen.queryByPlaceholderText(/enter file path/i)).not.toBeInTheDocument();
    expect(screen.getByTestId("viewer-open-file-btn")).toHaveTextContent(/open file/i);
    expect(screen.getByTestId("viewer-toggle-path-btn")).toHaveTextContent(/enter path manually/i);
    expect(screen.getByTestId("viewer-content")).toHaveTextContent(/no document opened/i);
  });

  it("opens native file dialog and loads selected file when Open File is clicked", async () => {
    const mockContent = "# Document from Native File Picker";
    vi.mocked(tauriDialog.open).mockResolvedValueOnce("/path/to/picked.md");
    vi.mocked(tauriCore.invoke).mockResolvedValueOnce(mockContent);

    render(<Viewer />);

    const openFileBtn = screen.getByTestId("viewer-open-file-btn");
    fireEvent.click(openFileBtn);

    await waitFor(() => {
      expect(tauriDialog.open).toHaveBeenCalled();
      expect(tauriCore.invoke).toHaveBeenCalledWith("read_file_content", {
        path: "/path/to/picked.md",
      });
      expect(screen.getByTestId("viewer-content").textContent).toContain("Document from Native File Picker");
    });
  });

  it("renders with file path input when defaultShowPathBar is enabled", () => {
    render(<Viewer defaultShowPathBar={true} />);
    expect(screen.getByPlaceholderText(/enter file path/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^open$/i })).toBeInTheDocument();
    expect(screen.getByTestId("viewer-content")).toHaveTextContent(/no document opened/i);
  });

  it("renders initial content if provided", () => {
    render(<Viewer initialContent="# Hello from initial content" />);
    expect(screen.getByTestId("viewer-content")).toHaveTextContent("Hello from initial content");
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
      expect(screen.getByTestId("viewer-content").textContent).toContain("سلام دنیا");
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
      expect(screen.getByTestId("viewer-content").textContent).toContain("Auto loaded file content");
    });
  });

  it("renders Live Editor by default and toggles to raw view when toggle button is clicked", () => {
    render(<Viewer initialContent="# Raw markdown" defaultShowPathBar={true} />);

    // Starts in Live Editor by default
    expect(screen.getByTestId("editor-live-preview")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /view raw/i })).toBeInTheDocument();

    // Toggle to raw view
    fireEvent.click(screen.getByRole("button", { name: /view raw/i }));

    expect(screen.getByText("# Raw markdown")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /live editor/i })).toBeInTheDocument();

    // Toggle back to Live Editor
    fireEvent.click(screen.getByRole("button", { name: /live editor/i }));
    expect(screen.getByTestId("editor-live-preview")).toBeInTheDocument();
  });
});
