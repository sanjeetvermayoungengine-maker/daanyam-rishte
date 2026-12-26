import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { defaultBioDataState, type BioDataState } from "../store/bioDataSlice";
import { getContentKey } from "../utils/contentKey";
import { describeSiblings, formatDisplayDate, formatMoment } from "../utils/formHelpers";
import { listMissing } from "../utils/matchCheck";
import { describeWhatReceiverSees } from "../utils/shareMessage";
import { getSharePresetPermissions } from "../services/shareService";
import { chartNames, hindiAnswers } from "./answers";
import { hindi } from "./hindi";
import { getPageLanguage } from "./pageLanguage";
import { english, getText } from "./text";

const inHindi = getText("hindi");
const placeholders = (text: string): string[] => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort();

function readSource(folder: string): string {
  return readdirSync(folder, { withFileTypes: true })
    .map((entry) => {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) return readSource(path);
      return /\.tsx?$/.test(entry.name) && entry.name !== "hindi.ts" && !entry.name.includes(".test.") ? readFileSync(path, "utf8") : "";
    })
    .join("\n");
}

describe("the Hindi text", () => {
  it("has Hindi letters everywhere and the same names and numbers to fill in", () => {
    for (const [key, text] of Object.entries(hindi)) {
      if (key !== "{number} of {total}") expect(text, key).toMatch(key === "out of {max}" ? /गुण/ : /[\u0900-\u097f]/);
      // "Select height" is just "चुनें": the field's name is right above it.
      if (key !== "Select {field}") expect(placeholders(text), key).toEqual(placeholders(key));
      expect(text, key).toBe(text.normalize("NFC").trim());
    }
  });

  it("holds nothing the site no longer says", () => {
    const source = readSource(join(process.cwd(), "src"));
    const unused = Object.keys(hindi).filter(
      (key) => !source.includes(JSON.stringify(key)) && !new RegExp(`\\b${key.replace(/[^\w]/g, "\\$&")}:`).test(source)
    );
    expect(unused).toEqual([]);
  });

  it("translates every answer a family can pick from a list", () => {
    for (const file of ["Step1_PersonalDetails", "Step3_Family"]) {
      const source = readFileSync(join(process.cwd(), `src/pages/BioDataForm/${file}.tsx`), "utf8");
      const lists = [...source.matchAll(/(?:const (?!height)\w+Options = |options=\{)(\[[^\]]+\])/g)].flatMap(
        (match) => JSON.parse(match[1]) as string[]
      );
      expect(lists.length).toBeGreaterThan(1);
      expect(lists.filter((answer) => !hindiAnswers[answer])).toEqual([]);
    }
  });
});

describe("what is stored in English", () => {
  it("reads the kundli engine's names in both languages", () => {
    expect(Object.keys(chartNames)).toHaveLength(12 + 27 + 9);
    expect([english.chart("uttara_ashadha"), inHindi.chart("uttara_ashadha")]).toEqual(["Uttara Ashadha", "उत्तराषाढ़ा"]);
    expect([english.chart("Kanya"), inHindi.chart("Kanya")]).toEqual(["Kanya", "कन्या"]);
    expect(english.chart("constructor")).toBe("constructor");
    const dasha = "Maha: venus (2024-01-01 to 2044-01-01) | Antar: sun (2026-01-01 to 2027-01-01)";
    expect(english.dasha(dasha)).toBe(dasha.replace("venus", "Venus").replace("sun", "Sun"));
    expect(inHindi.dasha(dasha)).toBe("महादशा: शुक्र (2024-01-01 से 2044-01-01) | अंतर्दशा: सूर्य (2026-01-01 से 2027-01-01)");
  });

  it("leaves what the family typed alone", () => {
    expect(inHindi.answer("Chartered Accountant")).toBe("Chartered Accountant");
    const siblings = [{ id: "1", name: "Aman", occupation: "Teacher", relation: "brother", maritalStatus: "not_married" }] as const;
    expect(describeSiblings([...siblings], inHindi)).toBe("Aman, भाई, Teacher, अविवाहित");
    expect(describeSiblings([...siblings])).toBe("Aman, brother, Teacher, not married");
  });

  it("writes dates in Hindi", () => {
    expect(formatDisplayDate("1998-02-05", inHindi)).toBe("5 फ़रवरी 1998");
    expect(formatDisplayDate("1998-02-05")).toBe("05 Feb 1998");
    expect(formatDisplayDate("soon", inHindi)).toBe("soon");
    expect(formatMoment("2026-12-25T18:05:00", inHindi)).toBe("25 दिसंबर 2026, 6:05 pm");
    expect(formatMoment("nonsense")).toBe("Not known");
  });
});

it("says in Hindi what a link shows and what a match still needs", () => {
  const text = describeWhatReceiverSees(getSharePresetPermissions("broker"), 3, undefined, "phone number", undefined, inHindi);
  expect(text).toBe(
    "वे देखेंगे: व्यक्तिगत और परिवार की जानकारी, जन्म तिथि और आय के साथ; सभी 3 फ़ोटो; कुंडली का सार। छिपा रहेगा: फ़ोन नंबर।"
  );
  expect(listMissing(["date", "time", "place"], inHindi)).toBe("जन्म तिथि, जन्म का समय और जन्म स्थान");
});

it("marks only translated pages as Hindi", () => {
  expect(["/biodata/family", "/share/abc", "/onboarding", "/"].map((path) => getPageLanguage(path, "hindi"))).toEqual(["hi", "hi", "hi", "en"]);
  expect(getPageLanguage("/biodata-format", "hindi")).toBe("en");
  expect(["/preview", "/onboarding"].map((path) => getPageLanguage(path, "tamil"))).toEqual(["en", "ta"]);
});

it("counts Hindi headings as a change to the biodata, and English ones as no change", () => {
  const bioData: BioDataState = { ...defaultBioDataState, personalDetails: { ...defaultBioDataState.personalDetails, fullName: "Asha" } };
  const key = getContentKey(bioData);
  // Links made before this choice existed must not look out of date.
  expect(getContentKey({ ...bioData, headingLanguage: "english" })).toBe(key);
  expect(getContentKey({ ...bioData, headingLanguage: "hindi" })).not.toBe(key);
});
