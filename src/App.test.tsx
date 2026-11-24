import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "./App";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

describe("App Desktop Shell", () => {
  it("mounts application window and renders Marko brand header", () => {
    render(<App />);
    expect(screen.getByText("Marko")).toBeInTheDocument();
    expect(screen.getByTestId("viewer-content")).toBeInTheDocument();
  });
});
