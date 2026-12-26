import { chartNames, englishAnswers, hindiAnswers } from "./answers";
import { hindi } from "./hindi";

/** The languages the form and the shared page are written in. Tamil is only in sign-up, for now. */
export type TextLanguage = "english" | "hindi";

/** The English text itself is the key, so text without Hindi does not compile. */
export type TextKey = keyof typeof hindi;

export type Translate = {
  (text: TextKey, values?: Record<string, string | number>): string;
  language: TextLanguage;
  /** An answer picked from a list, which is stored in English. */
  answer: (stored: string) => string;
  /** A rashi, nakshatra or planet, as the kundli engine names it. */
  chart: (stored?: string) => string;
  /** "Maha: venus (2024-01-01 to 2044-01-01) | Antar: ..." */
  dasha: (stored: string) => string;
};

const fill = (text: string, values: Record<string, string | number> = {}) =>
  text.replace(/\{(\w+)\}/g, (whole, name: string) => String(values[name] ?? whole));

const lookUp = <T,>(table: Record<string, T>, key: string): T | undefined =>
  Object.prototype.hasOwnProperty.call(table, key) ? table[key] : undefined;

const hindiDasha: Record<string, string> = { Maha: "महादशा", Antar: "अंतर्दशा", Pratyantar: "प्रत्यंतर दशा" };

function makeTranslate(language: TextLanguage): Translate {
  const isHindi = language === "hindi";
  // A kundli saved long ago can miss a name.
  const chart = (stored = "") =>
    lookUp(chartNames, stored.trim().toLowerCase().replace(/[\s-]+/g, "_"))?.[isHindi ? 1 : 0] ?? stored;

  return Object.assign(
    (text: TextKey, values?: Record<string, string | number>) => fill((isHindi && hindi[text]) || text, values),
    {
      language,
      answer: (stored: string) => lookUp(isHindi ? hindiAnswers : englishAnswers, stored) ?? stored,
      chart,
      dasha: (stored: string) => {
        const named = stored.replace(/: ([A-Za-z]+)/g, (_, planet: string) => `: ${chart(planet)}`);
        return isHindi
          ? named.replace(/\b(Maha|Antar|Pratyantar):/g, (_, level: string) => `${hindiDasha[level]}:`).replace(/ to /g, " से ")
          : named;
      }
    }
  );
}

const translations = { english: makeTranslate("english"), hindi: makeTranslate("hindi") };

export const english = translations.english;

/** English for anyone who has not chosen Hindi. */
export const getText = (language: string | null | undefined): Translate =>
  language === "hindi" ? translations.hindi : translations.english;

/** "date, time and place" */
export const joinNames = (names: string[], t: Translate) =>
  names.length < 2
    ? names.join("")
    : t("{names} and {last}", { names: names.slice(0, -1).join(", "), last: names[names.length - 1] });
