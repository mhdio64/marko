import { describe, it, expect } from "vitest";
import {
  detectDirection,
  isRtl,
  isRtlChar,
  isLtrChar,
  isNeutralOrWeakChar,
} from "./bidi";

describe("BiDi Unicode Detection Engine (bidi.ts)", () => {
  describe("detectDirection()", () => {
    it("detects RTL for pure Persian and Arabic text", () => {
      expect(detectDirection("سلام دنیا")).toBe("rtl");
      expect(detectDirection("متن تستی به زبان فارسی")).toBe("rtl");
      expect(detectDirection("گچپژ - حروف مخصوص فارسی")).toBe("rtl");
      expect(detectDirection("کتاب و قلم و کاغذ")).toBe("rtl");
      expect(detectDirection("مرحبا بالعالم")).toBe("rtl");
    });

    it("detects LTR for pure English and Latin text", () => {
      expect(detectDirection("Hello world")).toBe("ltr");
      expect(detectDirection("This is an English sentence.")).toBe("ltr");
      expect(detectDirection("quick brown fox")).toBe("ltr");
    });

    it("returns 'auto' for empty strings or strings containing only whitespace", () => {
      expect(detectDirection("")).toBe("auto");
      expect(detectDirection("   ")).toBe("auto");
      expect(detectDirection("\t\n\r  ")).toBe("auto");
    });

    it("returns 'auto' for text with only numbers or symbols", () => {
      expect(detectDirection("1234567890")).toBe("auto");
      expect(detectDirection("۱۲۳۴۵۶۷۸۹۰")).toBe("auto");
      expect(detectDirection("12.34")).toBe("auto");
      expect(detectDirection("---")).toBe("auto");
      expect(detectDirection("!@#$%^&*()_+-=[]{}|;':\",./<>?")).toBe("auto");
    });

    it("correctly handles leading whitespace to find the first strong character", () => {
      expect(detectDirection("   سلام")).toBe("rtl");
      expect(detectDirection("\t\n   Hello")).toBe("ltr");
    });

    it("correctly handles leading punctuation, brackets, numbers, and symbols", () => {
      // Leading numbers and brackets
      expect(detectDirection("1. سلام")).toBe("rtl");
      expect(detectDirection("1. First item")).toBe("ltr");
      expect(detectDirection("(1) [مهم]: پیام جدید")).toBe("rtl");
      expect(detectDirection("(1) [IMPORTANT]: New message")).toBe("ltr");
      expect(detectDirection("«کتابخانه»")).toBe("rtl");
      expect(detectDirection("\"Quoted English\"")).toBe("ltr");
      expect(detectDirection("[#42] به روز رسانی شد")).toBe("rtl");
      expect(detectDirection("[#42] Updated successfully")).toBe("ltr");
      expect(detectDirection("2026/11/24 - یادداشت روزانه")).toBe("rtl");
      expect(detectDirection("2026/11/24 - Daily note")).toBe("ltr");
    });

    it("handles leading Markdown formatting markers", () => {
      expect(detectDirection("# تیتر فارسی")).toBe("rtl");
      expect(detectDirection("## Heading level 2")).toBe("ltr");
      expect(detectDirection("> نقل‌قول حکیمانه")).toBe("rtl");
      expect(detectDirection("> Quote of the day")).toBe("ltr");
      expect(detectDirection("- مورد اول لیست")).toBe("rtl");
      expect(detectDirection("- First bullet point")).toBe("ltr");
      expect(detectDirection("* ستاره‌دار فارسی")).toBe("rtl");
      expect(detectDirection("`کد درون‌خطی فارسی`")).toBe("rtl");
      expect(detectDirection("`const x = 1;`")).toBe("ltr");
    });

    it("evaluates direction based on the first strong character in mixed sentences", () => {
      // Persian sentence with English words, numbers, and brackets
      expect(
        detectDirection("نسخه 2.0 نرم‌افزار Marko با موفقیت build شد!")
      ).toBe("rtl");
      expect(
        detectDirection("پروژه ما از React و Vite و Rust استفاده می‌کند.")
      ).toBe("rtl");

      // English sentence with Persian words
      expect(
        detectDirection("Marko is a fast ویرایشگر for Markdown files.")
      ).toBe("ltr");
      expect(
        detectDirection("Version 2.0 includes فونت دستخط by default.")
      ).toBe("ltr");
    });

    it("handles zero-width characters gracefully", () => {
      // \u200C is Zero Width Non-Joiner (ZWNJ / نیم‌فاصله)
      // \u200B is Zero Width Space
      // \uFEFF is Byte Order Mark
      expect(detectDirection("\u200Bسلام")).toBe("rtl");
      expect(detectDirection("\u200Cسلام")).toBe("rtl");
      expect(detectDirection("\uFEFFHello")).toBe("ltr");
      expect(detectDirection("می\u200Cخواهم")).toBe("rtl");
    });

    it("detects explicit dir='rtl' or dir='ltr' in HTML tags", () => {
      expect(detectDirection('<p dir="rtl">فونت فارسی</p>')).toBe("rtl");
      expect(detectDirection("<h1 dir='rtl'>تیتر فارسی</h1>")).toBe("rtl");
      expect(detectDirection('<div dir="ltr">English container</div>')).toBe("ltr");
      expect(detectDirection('<span dir="rtl">RTL span</span>')).toBe("rtl");
    });

    it("strips HTML tags to find genuine directional text content", () => {
      // Tags like <p>, <h1>, <a> should not falsely trigger LTR on 'p', 'h', 'a'
      expect(detectDirection('<p>متن فارسی داخل تگ پاراگراف ساده</p>')).toBe("rtl");
      expect(detectDirection('<h1>تیتر فارسی تگ اچ یک</h1>')).toBe("rtl");
      expect(
        detectDirection(
          '<a href="http://example.com/font">نمایش و دانلود فونت فارسی</a>'
        )
      ).toBe("rtl");
      expect(detectDirection('<b>متن برجسته فارسی</b>')).toBe("rtl");
      expect(detectDirection('<em>ایتالیک فارسی</em>')).toBe("rtl");
      expect(detectDirection('<p>English text inside p tag</p>')).toBe("ltr");
    });
  });

  describe("Helper functions", () => {
    it("isRtl returns true only for RTL detected text", () => {
      expect(isRtl("سلام")).toBe(true);
      expect(isRtl("Hello")).toBe(false);
      expect(isRtl("12345")).toBe(false);
      expect(isRtl("")).toBe(false);
    });

    it("isRtlChar identifies Persian/Arabic strong characters", () => {
      expect(isRtlChar("س")).toBe(true);
      expect(isRtlChar("گ")).toBe(true);
      expect(isRtlChar("چ")).toBe(true);
      expect(isRtlChar("پ")).toBe(true);
      expect(isRtlChar("ژ")).toBe(true);
      expect(isRtlChar("A")).toBe(false);
      expect(isRtlChar("1")).toBe(false);
      expect(isRtlChar(" ")).toBe(false);
    });

    it("isLtrChar identifies Latin strong characters", () => {
      expect(isLtrChar("A")).toBe(true);
      expect(isLtrChar("z")).toBe(true);
      expect(isLtrChar("س")).toBe(false);
      expect(isLtrChar("1")).toBe(false);
      expect(isLtrChar(" ")).toBe(false);
    });

    it("isNeutralOrWeakChar identifies spaces, digits, punctuation, and symbols", () => {
      expect(isNeutralOrWeakChar(" ")).toBe(true);
      expect(isNeutralOrWeakChar("1")).toBe(true);
      expect(isNeutralOrWeakChar("!")).toBe(true);
      expect(isNeutralOrWeakChar("(")).toBe(true);
      expect(isNeutralOrWeakChar("س")).toBe(false);
      expect(isNeutralOrWeakChar("a")).toBe(false);
    });
  });
});
