import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Editor } from "../components/Editor";

vi.mock("../services/fileService", () => ({
  saveFileAtomic: vi.fn().mockResolvedValue(undefined),
  readFileContent: vi.fn(),
}));

describe("Extended Syntax: GitHub Alerts, Task Lists, KaTeX & Frontmatter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("1. GitHub Alerts / Callouts", () => {
    it.each([
      ["NOTE", "note", "Note"],
      ["TIP", "tip", "Tip"],
      ["IMPORTANT", "important", "Important"],
      ["WARNING", "warning", "Warning"],
      ["CAUTION", "caution", "Caution"],
    ])(
      "parses > [!%s] blockquote into styled alert container with class callout-%s, icon and title",
      (typeUpper, typeLower, title) => {
        const markdown = `> [!${typeUpper}]\n> Highlights information that users should know.\n`;

        const { container } = render(
          <Editor initialContent={markdown} filePath={`alert-${typeLower}.md`} />
        );

        const alertContainer = container.querySelector(`.callout.callout-${typeLower}`);
        expect(alertContainer).toBeInTheDocument();
        expect(alertContainer).toHaveAttribute("data-callout-type", typeLower);

        // Verify header, title and icon
        const header = alertContainer?.querySelector(".callout-header");
        expect(header).toBeInTheDocument();
        expect(header).toHaveTextContent(title);
        const icon = header?.querySelector("svg");
        expect(icon).toBeInTheDocument();

        // Verify body content
        const content = alertContainer?.querySelector(".callout-content");
        expect(content).toHaveTextContent("Highlights information that users should know.");
      }
    );

    it("serializes callout alerts back to > [!TYPE] markdown syntax cleanly", () => {
      const markdown = `> [!WARNING]\n> Be careful with dangerous operations.\n`;

      render(<Editor initialContent={markdown} filePath="alert-roundtrip.md" />);

      // Switch to Source Mode to verify serialization
      const sourceToggle = screen.getByRole("button", { name: /source mode/i });
      fireEvent.click(sourceToggle);

      const textarea = screen.getByTestId("editor-source-textarea") as HTMLTextAreaElement;
      expect(textarea).toBeInTheDocument();
      expect(textarea.value).toContain("> [!WARNING]");
      expect(textarea.value).toContain("Be careful with dangerous operations.");
    });

    it("does not treat normal blockquotes as callouts", () => {
      const markdown = `> This is just a standard quote without an alert tag.\n`;

      const { container } = render(
        <Editor initialContent={markdown} filePath="normal-quote.md" />
      );

      expect(container.querySelector(".callout")).not.toBeInTheDocument();
      const bq = container.querySelector("blockquote");
      expect(bq).toBeInTheDocument();
      expect(bq).toHaveTextContent("This is just a standard quote without an alert tag.");
    });
  });

  describe("2. Interactive Task Lists", () => {
    it("renders - [ ] and - [x] as interactive checkboxes in Live Preview", () => {
      const markdown = `- [ ] Pending task item\n- [x] Completed task item\n`;

      const { container } = render(
        <Editor initialContent={markdown} filePath="tasks.md" />
      );

      const taskList = container.querySelector('ul[data-type="taskList"]');
      expect(taskList).toBeInTheDocument();

      const taskItems = container.querySelectorAll('li[data-type="taskItem"]');
      expect(taskItems).toHaveLength(2);

      const checkboxes = container.querySelectorAll<HTMLInputElement>(
        'li[data-type="taskItem"] input[type="checkbox"]'
      );
      expect(checkboxes).toHaveLength(2);
      expect(checkboxes[0].checked).toBe(false);
      expect(checkboxes[1].checked).toBe(true);
    });

    it("toggles checkbox checked state on click and updates markdown serialization", async () => {
      const markdown = `- [ ] Item to complete\n`;

      const { container } = render(
        <Editor
          initialContent={markdown}
          filePath="task-toggle.md"
        />
      );

      const checkbox = container.querySelector<HTMLInputElement>(
        'li[data-type="taskItem"] input[type="checkbox"]'
      );
      expect(checkbox).toBeInTheDocument();
      expect(checkbox!.checked).toBe(false);

      // Click the checkbox to toggle it
      fireEvent.click(checkbox!);

      // Switch to Source Mode to inspect serialized Markdown
      const sourceToggle = screen.getByRole("button", { name: /source mode/i });
      fireEvent.click(sourceToggle);

      const textarea = screen.getByTestId("editor-source-textarea") as HTMLTextAreaElement;
      expect(textarea.value).toMatch(/-\s*\[x\]\s*Item to complete/);
    });
  });

  describe("3. KaTeX Math Expressions", () => {
    it("renders inline math $formula$ with visual KaTeX in Live Preview", () => {
      const markdown = `The formula $E = mc^2$ is famous.\n`;

      const { container } = render(
        <Editor initialContent={markdown} filePath="inline-math.md" />
      );

      const mathInline = container.querySelector('[data-type="mathInline"]');
      expect(mathInline).toBeInTheDocument();
      expect(mathInline?.querySelector(".katex")).toBeInTheDocument();
      expect(mathInline).toHaveAttribute("data-latex", "E = mc^2");
    });

    it("renders block math $$formula$$ with visual display KaTeX in Live Preview", () => {
      const markdown = `$$\n\\int_{0}^{\\infty} e^{-x^2} dx = \\frac{\\sqrt{\\pi}}{2}\n$$\n`;

      const { container } = render(
        <Editor initialContent={markdown} filePath="block-math.md" />
      );

      const mathBlock = container.querySelector('[data-type="mathBlock"]');
      expect(mathBlock).toBeInTheDocument();
      expect(mathBlock?.querySelector(".katex-display, .katex")).toBeInTheDocument();
    });

    it("reveals raw LaTeX input when clicking or focusing on math formula", () => {
      const markdown = `Formula: $x + y = z$\n`;

      const { container } = render(
        <Editor initialContent={markdown} filePath="math-focus.md" />
      );

      const mathInline = container.querySelector('[data-type="mathInline"]');
      expect(mathInline).toBeInTheDocument();

      // Click to focus and edit raw formula
      fireEvent.click(mathInline!);

      const input = container.querySelector(".math-raw-input") as HTMLInputElement;
      expect(input).toBeInTheDocument();
      expect(input.value).toBe("x + y = z");
    });

    it("serializes inline and block math back to markdown with dollar delimiters", () => {
      const markdown = `Here is $a^2 + b^2 = c^2$ inline.\n\n$$\nf(x) = x^2\n$$\n`;

      render(<Editor initialContent={markdown} filePath="math-serialize.md" />);

      const sourceToggle = screen.getByRole("button", { name: /source mode/i });
      fireEvent.click(sourceToggle);

      const textarea = screen.getByTestId("editor-source-textarea") as HTMLTextAreaElement;
      expect(textarea.value).toContain("$a^2 + b^2 = c^2$");
      expect(textarea.value).toContain("$$");
      expect(textarea.value).toContain("f(x) = x^2");
    });
  });

  describe("4. YAML Frontmatter Card", () => {
    it("detects leading YAML frontmatter at document start and presents a collapsible Frontmatter Card", () => {
      const markdown = `---
title: My Research Paper
author: Marko Agent
tags: [math, editor]
---

# Introduction

First paragraph of text.
`;

      const { container } = render(
        <Editor initialContent={markdown} filePath="frontmatter.md" />
      );

      const card = container.querySelector('[data-type="frontmatterCard"]');
      expect(card).toBeInTheDocument();
      expect(card).toHaveTextContent("My Research Paper");
      expect(card).toHaveTextContent("Marko Agent");

      // Verify collapsible controls
      const toggleBtn = card?.querySelector(".frontmatter-toggle-btn");
      expect(toggleBtn).toBeInTheDocument();
    });

    it("serializes frontmatter faithfully back to leading --- ... --- block upon saving/source mode", () => {
      const markdown = `---
title: Preserved Title
category: Notes
---

# Main Content
`;

      render(<Editor initialContent={markdown} filePath="frontmatter-save.md" />);

      const sourceToggle = screen.getByRole("button", { name: /source mode/i });
      fireEvent.click(sourceToggle);

      const textarea = screen.getByTestId("editor-source-textarea") as HTMLTextAreaElement;
      expect(textarea.value.trim().startsWith("---")).toBe(true);
      expect(textarea.value).toContain("title: Preserved Title");
      expect(textarea.value).toContain("category: Notes");
      expect(textarea.value).toContain("# Main Content");
    });

    it("does not render Frontmatter Card if document does not start with frontmatter", () => {
      const markdown = `# Regular Document\n\nNo frontmatter here.\n`;

      const { container } = render(
        <Editor initialContent={markdown} filePath="no-frontmatter.md" />
      );

      expect(container.querySelector('[data-type="frontmatterCard"]')).not.toBeInTheDocument();
    });
  });
});
