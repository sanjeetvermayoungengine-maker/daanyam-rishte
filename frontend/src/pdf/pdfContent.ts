import type { BioDataState, HoroscopeDetails, SharePermissions, TemplateId } from "../store/bioDataSlice";
import { describeSiblings, formatDisplayDate, getAgeFromDob, getPrimaryPhoto, isIncomeWithheld } from "../utils/formHelpers";
import { getHoroscopeAccessLevel, getHoroscopeFieldsForAccess, getHoroscopeSectionTitle, normalizeSharePermissions } from "../utils/sharePermissions";
import { findUnprintable } from "./pdfText";
import { getText, type TextLanguage } from "../i18n/text";

export type PdfField = { label: string; value: string };
export type PdfSection = { title: string; fields: PdfField[] };

/** Everything that will be printed, and nothing else. */
export type PdfContent = {
  template: TemplateId;
  /** The language of the headings. The file name stays in English, which every phone can save. */
  language: TextLanguage;
  isKundliOnly: boolean;
  title: string;
  name: string;
  subtitle: string;
  photoUrl: string | null;
  personal: PdfSection | null;
  family: PdfSection | null;
  horoscope: PdfSection | null;
  contact: PdfSection | null;
};

/**
 * A link hides these on the server. A PDF is made here, so it has to follow the
 * same rules (daanyam-webapp, lib/rishte/sharePermissions.ts).
 */
function hideHoroscopeDetails(horoscope: HoroscopeDetails, permissions: SharePermissions): HoroscopeDetails {
  const { result } = horoscope.computedKundli;
  return {
    ...horoscope,
    ...(permissions.viewHoroscopeBirthDetails ? {} : { birthTime: "", birthPlace: "", selectedBirthPlaceLabel: "" }),
    computedKundli: {
      ...horoscope.computedKundli,
      result: result && !permissions.viewHoroscopeDasha ? { ...result, dashaSummary: null } : result
    }
  };
}

function section(title: string, fields: PdfField[]): PdfSection | null {
  const filled = fields.filter((field) => field.value.trim());
  return filled.length ? { title, fields: filled } : null;
}

const join = (...parts: string[]) => parts.filter(Boolean).join(", ");

export function getPdfContent(bioData: BioDataState, input: SharePermissions): PdfContent {
  const permissions = normalizeSharePermissions(input);
  const t = getText(bioData.headingLanguage);
  const { personalDetails: person, family } = bioData;
  const showsBasic = permissions.viewBasic;
  const age = getAgeFromDob(person.dob);
  const access = getHoroscopeAccessLevel(permissions);
  const horoscope = hideHoroscopeDetails(bioData.horoscope, permissions);

  return {
    template: bioData.template,
    language: t.language,
    isKundliOnly: !showsBasic,
    title: showsBasic ? t("Vivah Biodata") : t("Kundli"),
    name: showsBasic ? person.fullName.trim() : "",
    subtitle: showsBasic ? [age ? t("{age} years", { age }) : "", person.profession].filter(Boolean).join(" · ") : "",
    photoUrl: (permissions.viewPhotos && getPrimaryPhoto(bioData)?.url) || null,
    personal: showsBasic
      ? section(t("Personal"), [
          { label: t("Date of Birth"), value: person.dob ? formatDisplayDate(person.dob, t) : "" },
          { label: t("Height"), value: person.height },
          { label: t("Religion"), value: t.answer(person.religion) },
          { label: t("Caste"), value: person.caste },
          { label: t("Education"), value: t.answer(person.education) },
          { label: t("Profession"), value: person.profession },
          { label: t("Income"), value: isIncomeWithheld(person.income) ? "" : t.answer(person.income) }
        ])
      : null,
    family: showsBasic
      ? section(t("Family"), [
          { label: t("Father"), value: join(family.fatherName, family.fatherOccupation) },
          { label: t("Mother"), value: join(family.motherName, family.motherOccupation) },
          { label: t("Siblings"), value: describeSiblings(family.siblings, t) },
          { label: t("Family Type"), value: t.answer(family.familyType) },
          { label: t("Location"), value: family.location }
        ])
      : null,
    horoscope: section(
      getHoroscopeSectionTitle(horoscope, access, t),
      getHoroscopeFieldsForAccess(horoscope, access, t)
    ),
    contact: permissions.viewContact
      ? section(t("Contact"), [
          { label: t("Phone"), value: person.phone },
          { label: t("Email"), value: person.email }
        ])
      : null
  };
}

const getSections = ({ personal, family, horoscope, contact }: PdfContent) =>
  [personal, family, horoscope, contact].filter((item): item is PdfSection => item !== null);

export const isPdfEmpty = (content: PdfContent) => !content.name && getSections(content).length === 0;

export function findUnprintableLetters(content: PdfContent): string[] {
  const values = getSections(content).flatMap(({ fields }) => fields.map(({ value }) => value));
  return findUnprintable([content.name, content.subtitle, ...values]);
}

/** Never a name that is hidden in the PDF itself. */
export function getPdfFileName({ name, isKundliOnly }: PdfContent): string {
  const safeName = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  return `${safeName ? `${safeName} - ` : ""}${isKundliOnly ? "Kundli" : "Biodata"}.pdf`;
}
