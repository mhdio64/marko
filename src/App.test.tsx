import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import App from "./App";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

describe("App Desktop Shell", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
  });

  it("mounts application window, renders Marko brand header, and includes ThemeToggle", () => {
    render(<App />);
    expect(screen.getByText("Marko")).toBeInTheDocument();
    expect(screen.getByTestId("viewer-content")).toBeInTheDocument();

    // ThemeToggle should be rendered in the header
    expect(screen.getByRole("group", { name: /theme selection/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /light/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /dark/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /auto/i })).toBeInTheDocument();
  });

  it("allows switching theme mode from the header", () => {
    render(<App />);

    const darkBtn = screen.getByRole("button", { name: /dark/i });
    fireEvent.click(darkBtn);

    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");

    const lightBtn = screen.getByRole("button", { name: /light/i });
    fireEvent.click(lightBtn);

    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });
});
