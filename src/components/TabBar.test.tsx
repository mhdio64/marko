import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { TabBar } from "./TabBar";
import { TabProvider, useTabs } from "../context/TabContext";

describe("TabBar component", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <TabProvider>{children}</TabProvider>
  );

  it("renders tab bar with initial tab and new tab button", () => {
    render(
      <TestWrapper>
        <TabBar />
      </TestWrapper>
    );

    expect(screen.getByRole("tablist", { name: /open documents/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { selected: true })).toHaveTextContent("Untitled 1");
    expect(screen.getByRole("button", { name: /new tab/i })).toBeInTheDocument();
  });

  it("creates a new tab when clicking the '+' button", () => {
    render(
      <TestWrapper>
        <TabBar />
      </TestWrapper>
    );

    const newTabBtn = screen.getByRole("button", { name: /new tab/i });
    fireEvent.click(newTabBtn);

    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(2);
    expect(tabs[1]).toHaveTextContent("Untitled 2");
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
  });

  it("switches active tab when a tab is clicked", () => {
    render(
      <TestWrapper>
        <TabBar />
      </TestWrapper>
    );

    // Create a second tab
    fireEvent.click(screen.getByRole("button", { name: /new tab/i }));
    const tabs = screen.getAllByRole("tab");
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");

    // Click first tab
    fireEvent.click(tabs[0]);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(tabs[1]).toHaveAttribute("aria-selected", "false");
  });

  it("displays dirty indicator '*' when tab has unsaved modifications", () => {
    const TestComponent = () => {
      const { updateTabContent, activeTabId } = useTabs();
      return (
        <div>
          <TabBar />
          <button
            onClick={() => activeTabId && updateTabContent(activeTabId, "some new content")}
          >
            Modify Content
          </button>
        </div>
      );
    };

    render(
      <TestWrapper>
        <TestComponent />
      </TestWrapper>
    );

    expect(screen.queryByTestId(/tab-dirty-/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByText("Modify Content"));

    const dirtyIndicator = screen.getByTestId(/tab-dirty-/);
    expect(dirtyIndicator).toBeInTheDocument();
    expect(dirtyIndicator).toHaveTextContent("*");
  });

  it("closes tab when clicking the close button", () => {
    render(
      <TestWrapper>
        <TabBar />
      </TestWrapper>
    );

    // Create a second tab
    fireEvent.click(screen.getByRole("button", { name: /new tab/i }));
    expect(screen.getAllByRole("tab")).toHaveLength(2);

    const closeBtn = screen.getByRole("button", { name: /close untitled 2/i });
    fireEvent.click(closeBtn);

    expect(screen.getAllByRole("tab")).toHaveLength(1);
    expect(screen.queryByText("Untitled 2")).not.toBeInTheDocument();
  });

  it("closes tab when middle-clicking on it (button === 1)", async () => {
    render(
      <TestWrapper>
        <TabBar />
      </TestWrapper>
    );

    // Create a second tab
    fireEvent.click(screen.getByRole("button", { name: /new tab/i }));
    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(2);

    // Middle-click on the second tab
    fireEvent(tabs[1], new MouseEvent("auxclick", { button: 1, bubbles: true, cancelable: true }));

    const remainingTabs = screen.getAllByRole("tab");
    expect(remainingTabs).toHaveLength(1);
    expect(screen.queryByText("Untitled 2")).not.toBeInTheDocument();
  });
});
