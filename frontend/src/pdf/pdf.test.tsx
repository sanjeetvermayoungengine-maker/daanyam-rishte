import path from "node:path";
import { Font, renderToBuffer } from "@react-pdf/renderer";
import { openSync, type Font as FontFile } from "fontkit";
import { expect, it } from "vitest";
import { biodataViews } from "../components/designs/BiodataView";
import { getSharePresetPermissions } from "../services/shareService";
import { defaultBioDataState, type BioDataState, type TemplateId } from "../store/bioDataSlice";
import { BiodataPdf } from "./BiodataPdf";
import glyphs from "./fonts/harfbuzz-glyphs.json";
import { findUnprintableLetters, getPdfContent, getPdfFileName, isPdfEmpty, type PdfContent } from "./pdfContent";
import { breakWord, findUnprintable, splitByFont } from "./pdfText";

const fontPath = (name: string) => path.join(__dirname, "fonts", `${name}.ttf`);

const bioData: BioDataState = {
  ...defaultBioDataState,
  personalDetails: {
    ...defaultBioDataState.personalDetails,
    fullName: "ज्ञानेश्वरी शर्मा", dob: "1998-08-15", phone: "9000000001", email: "asha@example.com", income: "₹18 LPA"
  },
  photos: {
    items: [
      { id: "a", url: "whole-a", name: "", uploadedAt: "" },
      { id: "b", url: "whole-b", croppedUrl: "cropped-b", name: "", uploadedAt: "" }
    ],
    primaryPhotoId: "b"
  },
  family: { ...defaultBioDataState.family, fatherName: "லட்சுமி கிருஷ்ணமூர்த்தி", location: "Pune" },
  horoscope: {
    ...defaultBioDataState.horoscope,
    birthTime: "09:30", birthPlace: "Varanasi", gotra: "Kashyap", marsDosha: "unknown",
    computedKundli: {
      status: "ready", error: null,
      result: {
        rashi: "Kanya", nakshatra: "Hasta", pada: 2, lagna: "Tula", dashaSummary: "Maha: Venus", generatedAt: "", source: "astro_engine",
        engine: { apiVersion: null, engineSemanticVersion: null, schemaVersion: null, ayanamsa: null, houseSystem: null },
        rawEngineResponse: null
      }
    }
  }
};
const printed = (content: PdfContent) => JSON.stringify(content);

it("joins Hindi, Marathi and Tamil letters exactly as HarfBuzz does", () => {
  for (const [font, words] of Object.entries(glyphs)) {
    const file = openSync(fontPath(font)) as FontFile;
    for (const [word, expected] of Object.entries(words)) {
      expect([word, file.layout(word).glyphs.map((glyph) => glyph.id)]).toEqual([word, expected]);
    }
  }
});

it("keeps punctuation with its word and gives each script its own font", () => {
  expect(splitByFont("Ramesh (रमेश), पुणे ₹5")).toEqual([
    { font: "Latin", text: "Ramesh " },
    { font: "Devanagari", text: "(रमेश), पुणे ₹5" }
  ]);
  expect(splitByFont("दर्‍या")).toEqual([{ font: "Devanagari", text: "दर्‍या" }]);
  expect(splitByFont("₹18-25")).toEqual([{ font: "Latin", text: "₹18-25" }]);
  expect(findUnprintable(["Asha आशा லட்சுமி ā ₹", "আশা 😀"])).toEqual(["আ", "শ", "া", "😀"]);
});

it("breaks names after a dash, but not dates, and never adds a hyphen", () => {
  const parts = (word: string) => breakWord(word).map(({ string }) => string);
  expect(parts("Fernandes-D’Souza")).toEqual(["Fernandes-", "D’Souza"]);
  expect(parts("2024-01-01")).toEqual(["2024-01-01"]);
  const long = parts("क्ष्मी".repeat(12));
  expect(long.length).toBeGreaterThan(1);
  expect(long.every((part) => /^क/.test(part))).toBe(true);
  expect(breakWord("a".repeat(60)).every(({ hyphen }) => hyphen === null)).toBe(true);
});

it("shows everything except phone and email, with the cropped main photo", () => {
  const content = getPdfContent(bioData, getSharePresetPermissions("family"));
  expect(content.photoUrl).toBe("cropped-b");
  expect(printed(content)).toMatch(/09:30.*Not known|Not known.*09:30/);
  expect(printed(content)).not.toMatch(/9000000001|asha@example/);
  expect(getPdfFileName(content)).toBe("ज्ञानेश्वरी शर्मा - Biodata.pdf");
});

it("hides what a link would hide", () => {
  const short = printed(getPdfContent(bioData, getSharePresetPermissions("broker")));
  expect(short).toContain("Kanya");
  expect(short).not.toMatch(/09:30|Varanasi|Tula|Maha/);

  const kundli = getPdfContent(bioData, getSharePresetPermissions("horoscope_only"));
  expect(printed(kundli)).toContain("Tula");
  expect(printed(kundli)).not.toMatch(/ज्ञान|1998|LPA|Pune|cropped/);
  expect(getPdfFileName(kundli)).toBe("Kundli.pdf");
});

it("adds phone and email only when the family turns them on", () => {
  const content = getPdfContent(bioData, { ...getSharePresetPermissions("family"), viewContact: true });
  expect(content.contact?.fields.map(({ value }) => value)).toEqual(["9000000001", "asha@example.com"]);
});

it("knows when there is nothing to print, or letters it cannot print", () => {
  expect(isPdfEmpty(getPdfContent(defaultBioDataState, getSharePresetPermissions("horoscope_only")))).toBe(true);
  const bengali = { ...bioData, family: { ...bioData.family, motherName: "আশা" } };
  expect(findUnprintableLetters(getPdfContent(bengali, getSharePresetPermissions("family")))).toHaveLength(3);
});

it("fits one page in every design, with the fonts inside and only the homepage address", async () => {
  const add = (family: string, regular: string, bold: string) =>
    Font.register({ family, fonts: [{ src: fontPath(regular) }, { src: fontPath(bold), fontWeight: 700 }] });
  add("Latin", "noto-latin-400", "noto-latin-700");
  add("Devanagari", "noto-devanagari-400", "noto-devanagari-700");
  add("Tamil", "noto-tamil-400", "noto-tamil-700");
  add("LatinSerif", "noto-latin-serif-700", "noto-latin-serif-700");
  add("Laila", "laila-700", "laila-700");
  add("Eczar", "eczar-400", "eczar-700");
  add("CormorantGaramond", "cormorant-garamond-600", "cormorant-garamond-600");
  add("Marcellus", "marcellus-400", "marcellus-400");
  add("RozhaOne", "rozha-one-400", "rozha-one-400");

  for (const template of Object.keys(biodataViews) as TemplateId[]) {
    let pages = 0;
    const content = getPdfContent({ ...bioData, template }, getSharePresetPermissions("family"));
    const file = await renderToBuffer(
      <BiodataPdf content={content} photo={null} scale={1} onPageCount={(count) => (pages = count)} />
    );
    const text = file.toString("latin1");
    expect(pages).toBe(1);
    expect(text).toMatch(/NotoSansDevanagari/);
    expect(text).toMatch(/NotoSansTamil/);
    expect(text.match(/\/FontFile2/g)?.length).toBeGreaterThanOrEqual(4);
    expect([...text.matchAll(/\/URI \(([^)]*)\)/g)].map((match) => match[1])).toEqual(["https://rishte.daanyam.in"]);
  }
});
