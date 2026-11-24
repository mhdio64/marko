import { describe, it, expect } from "vitest";
import { smartPaste } from "./smartPaste";

describe("Smart Paste Pipeline (HTML to Clean GFM Markdown)", () => {
  describe("ChatGPT HTML Payloads", () => {
    it("cleans and converts ChatGPT payload with Persian table, code block with copy button, and formatting", () => {
      const chatGptHtml = `
<div class="flex flex-col text-sm">
  <p>این یک پاسخ از طرف ChatGPT است همراه با متن <strong>پررنگ</strong> و <em>مورب</em>.</p>
  <div class="dark bg-gray-950 rounded-md">
    <div class="flex items-center relative text-gray-200 bg-gray-800 px-4 py-2 text-xs font-sans">
      <span>python</span>
      <button class="flex ml-auto gap-2">
        <svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" height="1em" width="1em">
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
          <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
        </svg>
        Copy code
      </button>
    </div>
    <div class="p-4 overflow-y-auto">
      <code class="!whitespace-pre hljs language-python"><span class="hljs-keyword">def</span> <span class="hljs-title function_">greet</span>(name: <span class="hljs-built_in">str</span>) -&gt; <span class="hljs-built_in">str</span>:
    <span class="hljs-string">"""یک تابع تستی"""</span>
    <span class="hljs-keyword">return</span> <span class="hljs-string">f"سلام {name}"</span></code>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>شناسه</th>
        <th>نام کاربری</th>
        <th>وضعیت</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>۱</td>
        <td>علی</td>
        <td>فعال</td>
      </tr>
      <tr>
        <td>۲</td>
        <td>مریم</td>
        <td>غیرفعال</td>
      </tr>
    </tbody>
  </table>
</div>
`;

      const markdown = smartPaste(chatGptHtml);

      // Verify Persian text and formatting
      expect(markdown).toContain("این یک پاسخ از طرف ChatGPT است همراه با متن");
      expect(markdown).toContain("**پررنگ**");
      expect(markdown).toContain("*مورب*");

      // Verify code block has language tag and clean code
      expect(markdown).toMatch(/```python[\s\S]*?def greet\(name: str\) -> str:[\s\S]*?```/);
      expect(markdown).toContain('return f"سلام {name}"');

      // Verify "Copy code" button is completely stripped
      expect(markdown).not.toContain("Copy code");
      expect(markdown).not.toContain("Copy");

      // Verify GFM table
      expect(markdown).toContain("| شناسه | نام کاربری | وضعیت |");
      expect(markdown).toMatch(/\|\s*---+\s*\|\s*---+\s*\|\s*---+\s*\|/);
      expect(markdown).toContain("| ۱ | علی | فعال |");
      expect(markdown).toContain("| ۲ | مریم | غیرفعال |");
    });
  });

  describe("Claude HTML Payloads", () => {
    it("cleans and converts Claude payload with header bar, typescript code block, and nested lists", () => {
      const claudeHtml = `
<div class="font-claude-message">
  <h2>تحلیل معماری سیستم</h2>
  <p>در ادامه ساختار ماژول‌ها و وظایف آمده است:</p>
  <div class="code-block relative">
    <div class="flex items-center justify-between text-xs text-text-300 bg-bg-300 px-4 py-1.5 rounded-t select-none">
      <span>typescript</span>
      <button class="copy-button flex items-center gap-1" aria-label="Copy to clipboard">
        <svg width="14" height="14" viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
        <span>Copy</span>
      </button>
    </div>
    <pre class="overflow-x-auto p-4"><code class="language-typescript">import { useState } from "react";

export function Counter() {
  const [count, setCount] = useState(0);
  return count;
}</code></pre>
  </div>
  <ul>
    <li>مرحله اول: تنظیم زیرساخت
      <ul>
        <li>نصب وابستگی‌ها</li>
        <li>پیکربندی Vite</li>
      </ul>
    </li>
    <li>مرحله دوم: پیاده‌سازی تست‌ها</li>
  </ul>
  <blockquote>
    <p>نکته مهم: همیشه پیش از کدنویسی تست‌ها را بنویسید.</p>
  </blockquote>
</div>
`;

      const markdown = smartPaste(claudeHtml);

      // Verify heading and blockquote
      expect(markdown).toMatch(/##\s+تحلیل معماری سیستم/);
      expect(markdown).toContain("> نکته مهم: همیشه پیش از کدنویسی تست‌ها را بنویسید.");

      // Verify code block with typescript tag
      expect(markdown).toMatch(/```typescript[\s\S]*?import \{ useState \} from "react";[\s\S]*?```/);
      expect(markdown).toContain("export function Counter()");

      // Verify header button and duplicate language tag are stripped
      expect(markdown).not.toContain("Copy to clipboard");
      expect(markdown).not.toContain("Copy");

      // Verify lists
      expect(markdown).toContain("مرحله اول: تنظیم زیرساخت");
      expect(markdown).toContain("نصب وابستگی‌ها");
      expect(markdown).toContain("پیکربندی Vite");
      expect(markdown).toContain("مرحله دوم: پیاده‌سازی تست‌ها");
    });
  });

  describe("Gemini HTML Payloads", () => {
    it("cleans and converts Gemini payload with nested wrapper elements and rust code block", () => {
      const geminiHtml = `
<div class="model-response-text" style="color: #24292f; font-family: -apple-system, BlinkMacSystemFont;">
  <div class="response-container-nested" style="padding: 12px; margin: 0px;" data-is-touch-wrapper="true">
    <p style="margin-bottom: 8px;">Here is the solution in <a href="https://rust-lang.org" style="text-decoration: underline;">Rust</a> with inline <code>Option&lt;T&gt;</code> type.</p>
    <div class="code-container">
      <div class="code-header">
        <span class="code-lang">rust</span>
        <button class="copy-button" aria-label="Copy code">
          <span class="icon"></span>
          <span>Copy code</span>
        </button>
      </div>
      <pre><code class="hljs language-rust">fn main() {
    println!("Hello from Gemini!");
}</code></pre>
    </div>
    <div class="extra-wrapper" style="border: 1px solid red;">
      <p>Final summary paragraph.</p>
    </div>
  </div>
</div>
`;

      const markdown = smartPaste(geminiHtml);

      // Verify links and inline code
      expect(markdown).toContain("[Rust](https://rust-lang.org)");
      expect(markdown).toContain("`Option<T>`");

      // Verify rust code fence
      expect(markdown).toMatch(/```rust[\s\S]*?fn main\(\) \{[\s\S]*?println!\("Hello from Gemini!"\);[\s\S]*?\}[\s\S]*?```/);

      // Verify stripping of buttons and wrapper styles
      expect(markdown).not.toContain("Copy code");
      expect(markdown).not.toContain("data-is-touch-wrapper");
      expect(markdown).not.toContain("style=");
      expect(markdown).toContain("Final summary paragraph.");
    });
  });

  describe("HTML Table Conversion", () => {
    it("converts tables without thead or th into valid GFM pipe tables", () => {
      const simpleTableHtml = `
<table>
  <tr>
    <td>ستون اول</td>
    <td>ستون دوم</td>
  </tr>
  <tr>
    <td>مقدار ۱</td>
    <td>مقدار ۲</td>
  </tr>
</table>
`;

      const markdown = smartPaste(simpleTableHtml);
      expect(markdown).toContain("| ستون اول | ستون دوم |");
      expect(markdown).toMatch(/\|\s*---+\s*\|\s*---+\s*\|/);
      expect(markdown).toContain("| مقدار ۱ | مقدار ۲ |");
    });

    it("preserves cell alignments in GFM pipe tables", () => {
      const alignedTableHtml = `
<table>
  <thead>
    <tr>
      <th align="left">Left</th>
      <th align="center">Center</th>
      <th align="right">Right</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>A</td>
      <td>B</td>
      <td>C</td>
    </tr>
  </tbody>
</table>
`;

      const markdown = smartPaste(alignedTableHtml);
      expect(markdown).toContain("| Left | Center | Right |");
      expect(markdown).toMatch(/\|\s*:---+\s*\|\s*:---*:\s*\|\s*---+:\s*\|/);
      expect(markdown).toContain("| A | B | C |");
    });
  });

  describe("Style to Semantic Conversions", () => {
    it("converts span styling into bold, italic, and strikethrough", () => {
      const styledHtml = `
<p>
  <span style="font-weight: bold">Bold Text</span>
  <span style="font-style: italic">Italic Text</span>
  <span style="text-decoration: line-through">Strikethrough Text</span>
</p>
`;

      const markdown = smartPaste(styledHtml);
      expect(markdown).toContain("**Bold Text**");
      expect(markdown).toContain("*Italic Text*");
      expect(markdown).toMatch(/~+Strikethrough Text~+/);
    });
  });

  describe("Edge Cases", () => {
    it("handles empty or whitespace HTML gracefully", () => {
      expect(smartPaste("")).toBe("");
      expect(smartPaste("   ")).toBe("");
    });

    it("handles plain text strings passed to smartPaste", () => {
      expect(smartPaste("Simple text")).toBe("Simple text");
    });
  });
});
