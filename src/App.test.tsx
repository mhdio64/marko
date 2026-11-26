import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import App from "./App";
import * as tauriCore from "@tauri-apps/api/core";
import * as tauriDialog from "@tauri-apps/plugin-dialog";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

vi.mock("@tauri-apps/plugin-dialog", () => ({
  open: vi.fn(),
  save: vi.fn(),
  message: vi.fn(),
}));

describe("App Desktop Shell", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    vi.clearAllMocks();
  });

  it("mounts application window, renders Marko brand header, and includes ThemeToggle", () => {
    render(<App />);
    expect(screen.getByText("Marko")).toBeInTheDocument();
    expect(screen.getByTestId("viewer-content")).toBeInTheDocument();

    // ExportMenu should be rendered in the header
    expect(screen.getByRole("button", { name: /export document/i })).toBeInTheDocument();

    // ThemeToggle should be rendered in the header as a cyclical button
    expect(screen.getByRole("group", { name: /theme selection/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /toggle theme/i })).toBeInTheDocument();

    // TabBar should be rendered inside header
    expect(screen.getByRole("tablist", { name: /open documents/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { selected: true })).toHaveTextContent("Untitled 1");

    // Sidebar should be rendered
    expect(screen.getByRole("complementary", { name: /workspace sidebar/i })).toBeInTheDocument();
  });

  it("allows switching theme mode from the header", () => {
    render(<App />);

    const themeBtn = screen.getByRole("button", { name: /toggle theme/i });
    // Default is light; clicking cycles to dark
    fireEvent.click(themeBtn);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");

    // Clicking again cycles to auto
    fireEvent.click(themeBtn);
    // Clicking again cycles back to light
    fireEvent.click(themeBtn);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });

  it("toggles sidebar visibility when toggle button is clicked (starts collapsed by default)", () => {
    const { container } = render(<App />);

    const sidebar = container.querySelector(".marko-sidebar");
    expect(sidebar).toHaveClass("collapsed");

    const toggleBtn = screen.getByRole("button", { name: /toggle sidebar/i });
    fireEvent.click(toggleBtn);

    expect(sidebar).toHaveClass("open");

    fireEvent.click(toggleBtn);
    expect(sidebar).toHaveClass("collapsed");
  });

  it("supports creating new tabs and switching between them", () => {
    render(<App />);

    const newTabBtn = screen.getByRole("button", { name: /new tab/i });
    fireEvent.click(newTabBtn);

    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(2);
    expect(tabs[1]).toHaveTextContent("Untitled 2");
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");

    // Switch back to Untitled 1
    fireEvent.click(tabs[0]);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(tabs[1]).toHaveAttribute("aria-selected", "false");
  });

  it("automatically opens files passed via CLI startup arguments", async () => {
    vi.mocked(tauriCore.invoke).mockImplementation((cmd) => {
      if (cmd === "get_cli_args") {
        return Promise.resolve(["C:/notes/startup.md"]);
      }
      if (cmd === "read_file_content") {
        return Promise.resolve("# Content from startup argument");
      }
      return Promise.resolve(undefined);
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole("tab", { selected: true })).toHaveTextContent("startup.md");
    });
  });

  it("opens native file dialog and creates tab when header Open File button is clicked", async () => {
    vi.mocked(tauriDialog.open).mockResolvedValueOnce("C:/notes/picked-header.md");
    vi.mocked(tauriCore.invoke).mockImplementation((cmd) => {
      if (cmd === "read_file_content") {
        return Promise.resolve("# Header picked content");
      }
      return Promise.resolve(undefined);
    });

    render(<App />);

    const openBtn = screen.getByTestId("header-open-file-btn");
    fireEvent.click(openBtn);

    await waitFor(() => {
      expect(tauriDialog.open).toHaveBeenCalled();
      expect(screen.getByRole("tab", { selected: true })).toHaveTextContent("picked-header.md");
    });
  });

  it("opens native file dialog when Ctrl+O shortcut is pressed", async () => {
    vi.mocked(tauriDialog.open).mockResolvedValueOnce("C:/notes/shortcut.md");
    vi.mocked(tauriCore.invoke).mockImplementation((cmd) => {
      if (cmd === "read_file_content") {
        return Promise.resolve("# Shortcut opened file");
      }
      return Promise.resolve(undefined);
    });

    render(<App />);

    fireEvent.keyDown(window, { key: "o", ctrlKey: true });

    await waitFor(() => {
      expect(tauriDialog.open).toHaveBeenCalled();
      expect(screen.getByRole("tab", { selected: true })).toHaveTextContent("shortcut.md");
    });
  });

  it("closes the single remaining tab and displays the empty state with the Open File button", () => {
    render(<App />);

    // Initially there is 1 tab: Untitled 1
    const closeBtn = screen.getByRole("button", { name: /close untitled 1/i });
    fireEvent.click(closeBtn);

    // Tab bar should now have 0 tabs
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();

    // Editor should not be rendered
    expect(screen.queryByTestId("marko-editor")).not.toBeInTheDocument();

    // The center empty state with the Open File button should be displayed
    expect(screen.getByText("No document opened")).toBeInTheDocument();
    expect(screen.getByTestId("no-tab-open-file-btn")).toBeInTheDocument();
  });

  it("triggers saveFileDialog and saves file when Ctrl+S is pressed on active untitled tab", async () => {
    vi.mocked(tauriDialog.save).mockResolvedValueOnce("C:/notes/saved-via-ctrl-s.md");
    vi.mocked(tauriCore.invoke).mockImplementation((cmd) => {
      if (cmd === "save_file_atomic") {
        return Promise.resolve(undefined);
      }
      return Promise.resolve(undefined);
    });

    render(<App />);

    fireEvent.keyDown(window, { key: "s", ctrlKey: true });

    await waitFor(() => {
      expect(tauriDialog.save).toHaveBeenCalled();
      expect(screen.getByRole("tab", { selected: true })).toHaveTextContent("saved-via-ctrl-s.md");
    });
  });
});
