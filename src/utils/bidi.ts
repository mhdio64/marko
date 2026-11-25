/**
 * BiDi Unicode Detection Engine
 *
 * Provides direction detection based on leading strong directional characters
 * adhering to the Unicode Bidirectional Algorithm (UAX #9) principles.
 */

export type Direction = "rtl" | "ltr" | "auto";

/**
 * Neutral and weak Unicode character categories:
 * - Whitespace (\s, \u200B-\u200D, \uFEFF)
 * - Punctuation (\p{P})
 * - Symbols (\p{S})
 * - Numbers (\p{N}, including Arabic/Persian digits 0-9, ۰-۹, ٠-٩)
 * - Combining marks / diacritics (\p{M})
 */
const NEUTRAL_OR_WEAK_REGEX = /^[\s\p{P}\p{S}\p{N}\p{M}\u200B-\u200D\uFEFF]$/u;

/**
 * Strong RTL Unicode character ranges:
 * - Arabic letters (including Persian: گ, چ, پ, ژ, ک, ی)
 * - Arabic Supplement & Extended
 * - Arabic Presentation Forms A & B
 * - Hebrew
 * - Syriac, Thaana
 */
const RTL_CHAR_REGEX =
  /[\u0591-\u07FF\u0870-\u08FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;

/**
 * Strong LTR Unicode character ranges:
 * - Basic Latin & Latin Extensions
 * - Greek, Cyrillic, Armenian
 * - CJK (Han, Hiragana, Katakana, Hangul)
 */
const LTR_CHAR_REGEX =
  /[A-Za-z\u00C0-\u024F\u0370-\u052F\u1E00-\u1EFF\u2C00-\u2DFF\uA720-\uA7FF\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/;

/**
 * Checks if a single character is neutral or weak in terms of bidirectional strength
 * (e.g. whitespace, punctuation, digits, brackets, symbols, combining marks).
 */
export function isNeutralOrWeakChar(char: string): boolean {
  if (!char) return true;
  return NEUTRAL_OR_WEAK_REGEX.test(char);
}

/**
 * Checks if a single character is a strong RTL character.
 */
export function isRtlChar(char: string): boolean {
  if (!char) return false;
  if (isNeutralOrWeakChar(char)) return false;
  return RTL_CHAR_REGEX.test(char);
}

/**
 * Checks if a single character is a strong LTR character.
 */
export function isLtrChar(char: string): boolean {
  if (!char) return false;
  if (isNeutralOrWeakChar(char)) return false;
  return LTR_CHAR_REGEX.test(char);
}

/**
 * Evaluates the bidirectional text direction of a string by finding the first
 * strong directional character, skipping leading whitespace, punctuation,
 * numbers, brackets, and symbols.
 *
 * @param text The input text to evaluate.
 * @returns 'rtl' if the first strong character is Persian/Arabic/RTL,
 *          'ltr' if the first strong character is Latin/LTR,
 *          'auto' if no strong directional character is found (e.g. empty or only numbers/symbols).
 */
export function detectDirection(text: string): Direction {
  if (!text || text.length === 0) {
    return "auto";
  }

  // Check if text has an explicit HTML dir attribute like dir="rtl" or dir="ltr"
  const explicitDirMatch = text.match(/\bdir=["'](rtl|ltr)["']/i);
  if (explicitDirMatch) {
    return explicitDirMatch[1].toLowerCase() as Direction;
  }

  // Strip HTML tags to prevent tag names like <p>, <h1>, <div>, <a> from triggering false LTR detection
  const cleanText = text.replace(/<[^>]+>/g, "");

  // If all text was within stripped tags and nothing is left
  if (!cleanText || cleanText.trim().length === 0) {
    // If original had characters, evaluate without stripping
    for (const char of text) {
      if (isNeutralOrWeakChar(char)) continue;
      if (isRtlChar(char)) return "rtl";
      if (isLtrChar(char)) return "ltr";
      return "ltr";
    }
    return "auto";
  }

  // Iterate over Unicode code points to handle multi-byte characters and surrogate pairs correctly
  for (const char of cleanText) {
    if (isNeutralOrWeakChar(char)) {
      continue;
    }

    if (isRtlChar(char)) {
      return "rtl";
    }

    if (isLtrChar(char)) {
      return "ltr";
    }

    // Default to LTR for other unclassified strong characters
    return "ltr";
  }

  // If no strong character was encountered (e.g. numbers, spaces, punctuation only)
  return "auto";
}

/**
 * Helper to determine if the detected direction is right-to-left.
 */
export function isRtl(text: string): boolean {
  return detectDirection(text) === "rtl";
}
