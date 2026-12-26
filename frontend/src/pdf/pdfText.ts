/**
 * Which font prints which letters. Every font also has English letters, digits
 * and punctuation, because a line may break wherever the font changes: a Hindi
 * word must never be parted from its comma, nor a letter from its matra.
 */
export type PdfFont = "Latin" | "Devanagari" | "Tamil";
export type TextRun = { font: PdfFont; text: string };

const JOINER = /[\u200c\u200d]/;
const LETTER = /[\p{L}\p{M}]/u;

/** Null when no font here can print it. */
function scriptOf(char: string): PdfFont | "any" | null {
  const code = char.codePointAt(0) ?? 0;
  if (char === "\u0964" || char === "\u0965") return "Devanagari";
  if (code >= 0x900 && code <= 0x97f) return "Devanagari";
  if (code >= 0xb80 && code <= 0xbff) return "Tamil";
  if ((code >= 0x100 && code <= 0x17f) || (code >= 0x1e00 && code <= 0x1eff)) return "Latin";
  const isBasic = (code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff);
  if (isBasic) return LETTER.test(char) ? "Latin" : "any";
  return JOINER.test(char) || "\u2013\u2014\u2018\u2019\u201a\u201c\u201d\u2022\u2026\u20b9".includes(char) ? "any" : null;
}

const clean = (text: string) => text.normalize("NFC").replace(/\s+/g, " ").trim();

export function splitByFont(input: string): TextRun[] {
  const runs: TextRun[] = [];
  let waiting = ""; // Punctuation and digits, until we know which word they belong to.

  for (const char of clean(input)) {
    const script = scriptOf(char);
    if (script === null) continue;
    const last = runs[runs.length - 1];
    if (script === "any") {
      waiting += char;
    } else if (last?.font === script) {
      last.text += waiting + char;
      waiting = "";
    } else {
      // Up to the last space it ends the word before; after it, it starts this one.
      const cut = last ? waiting.lastIndexOf(" ") + 1 : 0;
      if (last) last.text += waiting.slice(0, cut);
      runs.push({ font: script, text: waiting.slice(cut) + char });
      waiting = "";
    }
  }
  if (waiting) {
    const last = runs[runs.length - 1];
    if (last) last.text += waiting;
    else runs.push({ font: "Latin", text: waiting });
  }
  return runs;
}

/** Letters no font here can print. They would come out as empty boxes. */
export function findUnprintable(texts: string[]): string[] {
  return [...new Set(clean(texts.join(" ")))].filter((char) => scriptOf(char) === null);
}

type WordPart = { string: string; hyphen: null };

/**
 * A line may break after a dash in a name, but not in a date. Otherwise only a word too long for its column
 * is broken, never inside a joined letter, and never with a hyphen: in a name
 * or an email address it would look like part of it.
 */
export function breakWord(word: string): WordPart[] {
  const pieces = word.split(/-(?=\p{L})/u);
  const parts = pieces.flatMap((text, index) => {
    const piece = index < pieces.length - 1 ? `${text}-` : text;
    if (piece.length <= 22) return [piece];
    const letters = piece.match(/\P{M}(?:\u094d[\u200c\u200d]?\P{M}|[\p{M}\u200c\u200d])*/gu) ?? [piece];
    const chunks: string[] = [];
    for (let i = 0; i < letters.length; i += 8) chunks.push(letters.slice(i, i + 8).join(""));
    return chunks;
  });
  return parts.map((string) => ({ string, hyphen: null }));
}
