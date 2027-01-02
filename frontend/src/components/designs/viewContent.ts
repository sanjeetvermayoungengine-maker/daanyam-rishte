import { getPdfContent, type PdfContent, type PdfSection } from "../../pdf/pdfContent";
import type { BioDataState } from "../../store/bioDataSlice";
import type { HoroscopeAccessLevel } from "../../utils/sharePermissions";

export type BiodataViewProps = {
  bioData: BioDataState;
  publicMode?: boolean;
  showPhotos?: boolean;
  horoscopeAccess?: HoroscopeAccessLevel;
  /** Shows the home address. The phone and email are buttons above the biodata. */
  showContact?: boolean;
};

/** The same words as in the PDF. Birth details a link hides never reach the browser, so they need no flag here. */
export function getViewContent({ bioData, showPhotos = true, horoscopeAccess = "detailed", showContact = false }: BiodataViewProps): PdfContent {
  const showsHoroscope = horoscopeAccess !== "none";
  const content = getPdfContent(bioData, {
    viewBasic: true,
    viewPhotos: showPhotos,
    viewHoroscopeSummary: showsHoroscope,
    viewHoroscopeBirthDetails: showsHoroscope,
    viewHoroscopeDasha: showsHoroscope,
    viewDetailedKundli: horoscopeAccess === "detailed",
    viewContact: showContact
  });
  return { ...content, contact: pickFields(content.contact, (id) => id === "address") };
}

export function pickFields(section: PdfSection | null, keep: (id?: string) => boolean): PdfSection | null {
  const fields = section?.fields.filter(({ id }) => keep(id)) ?? [];
  return section && fields.length ? { ...section, fields } : null;
}

/** Shown large on Big photo, so its columns leave them out. */
export const bigPhotoFacts = ["height", "location", "work"];

const LETTERS = /\P{M}(?:\u094d[\u200c\u200d]?\P{M}|[\p{M}\u200c\u200d])*/gu;

/** About how wide the longest word of a name is, in letter heights, so that it can be made small enough not to break. */
export function getLongestWordWidth(name: string): number {
  return Math.max(
    1,
    ...name.split(/[\s-]+/).map((word) => (word.match(LETTERS)?.length ?? 0) * (/[\u0900-\u0dff]/.test(word) ? 1 : 0.64))
  );
}

/** "AS". A Hindi name gives its first two letters, never half a joined one. */
export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((word) => word.match(LETTERS)?.[0] ?? "").join("").toUpperCase();
}
