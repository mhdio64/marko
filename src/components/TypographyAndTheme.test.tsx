import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
// @ts-expect-error no @types/node in browser tsconfig
import fs from "node:fs";
// @ts-expect-error no @types/node in browser tsconfig
import path from "node:path";
import dastkhatRegularWoff2 from "../assets/fonts/dastkhat/Dastkhat-Regular.woff2";
import dastkhatBoldWoff2 from "../assets/fonts/dastkhat/Dastkhat-Bold.woff2";
import dastkhatRegularTtf from "../assets/fonts/dastkhat/Dastkhat-Regular.ttf";
import dastkhatBoldTtf from "../assets/fonts/dastkhat/Dastkhat-Bold.ttf";
import { Editor } from "./Editor";
import { Viewer } from "./Viewer";

describe("Typography & GitHub Themes Verification", () => {
  it("bundles Dastkhat font assets into local assets and can be imported", () => {
    expect(dastkhatRegularWoff2).toBeDefined();
    expect(typeof dastkhatRegularWoff2).toBe("string");
    expect(dastkhatRegularWoff2).toMatch(/Dastkhat-Regular.*\.woff2/);

    expect(dastkhatBoldWoff2).toBeDefined();
    expect(dastkhatBoldWoff2).toMatch(/Dastkhat-Bold.*\.woff2/);

    expect(dastkhatRegularTtf).toBeDefined();
    expect(dastkhatRegularTtf).toMatch(/Dastkhat-Regular.*\.ttf/);

    expect(dastkhatBoldTtf).toBeDefined();
    expect(dastkhatBoldTtf).toMatch(/Dastkhat-Bold.*\.ttf/);
  });

  it("declares @font-face for Dastkhat in theme.css without external network URLs", () => {
    const themeCssPath = path.resolve("src/styles/theme.css");
    const themeCss = fs.readFileSync(themeCssPath, "utf-8");

    // Must define font-family 'Dastkhat'
    expect(themeCss).toContain("font-family: 'Dastkhat'");
    expect(themeCss).toContain("Dastkhat-Regular.woff2");
    expect(themeCss).toContain("Dastkhat-Bold.woff2");

    // Must not contain any http or https external font requests
    expect(themeCss).not.toMatch(/url\(['"]?https?:\/\//i);
  });

  it("configures monospace font stack for code elements and raw containers", () => {
    const themeCssPath = path.resolve("src/styles/theme.css");
    const themeCss = fs.readFileSync(themeCssPath, "utf-8");

    expect(themeCss).toContain("--font-mono:");
    expect(themeCss).toContain("JetBrains Mono");

    const editorCssPath = path.resolve("src/components/Editor.css");
    const editorCss = fs.readFileSync(editorCssPath, "utf-8");

    expect(editorCss).toContain("var(--font-mono)");

    const viewerCssPath = path.resolve("src/components/Viewer.css");
    const viewerCss = fs.readFileSync(viewerCssPath, "utf-8");

    expect(viewerCss).toContain("var(--font-mono)");
  });

  it("defines GitHub Primer color tokens for both Light and Dark themes", () => {
    const themeCssPath = path.resolve("src/styles/theme.css");
    const themeCss = fs.readFileSync(themeCssPath, "utf-8");

    // Primer tokens for Light
    expect(themeCss).toContain("--color-canvas-default: #ffffff;");
    expect(themeCss).toContain("--color-canvas-subtle: #f6f8fa;");
    expect(themeCss).toContain("--color-fg-default: #1f2328;");
    expect(themeCss).toContain("--color-border-default: #d0d7de;");

    // Primer tokens for Dark
    expect(themeCss).toContain('[data-theme="dark"]');
    expect(themeCss).toContain("--color-canvas-default: #0d1117;");
    expect(themeCss).toContain("--color-canvas-subtle: #161b22;");
    expect(themeCss).toContain("--color-fg-default: #e6edf3;");
    expect(themeCss).toContain("--color-border-default: #30363d;");
  });

  it("renders Editor with proper container classes using CSS variables", () => {
    const { container } = render(
      <Editor initialContent={"# Heading\n\n```js\nconst x = 1;\n```"} />
    );

    const editorEl = container.querySelector(".marko-editor");
    expect(editorEl).toBeInTheDocument();

    const toolbarEl = container.querySelector(".editor-toolbar");
    expect(toolbarEl).toBeInTheDocument();
  });

  it("renders Viewer with proper container classes using CSS variables", () => {
    // In default Live Preview mode
    const { container, unmount } = render(<Viewer initialContent="Sample markdown preview" />);
    const contentContainer = screen.getByTestId("viewer-content");
    expect(contentContainer).toBeInTheDocument();
    expect(contentContainer.className).toContain("viewer-content-container");
    expect(container.querySelector(".marko-editor")).toBeInTheDocument();
    unmount();

    // When raw mode is selected
    render(<Viewer initialContent="Sample markdown preview" defaultEditing={false} />);
    const rawEl = screen.getByTestId("viewer-content").querySelector(".viewer-markdown-raw");
    expect(rawEl).toBeInTheDocument();
  });
});
