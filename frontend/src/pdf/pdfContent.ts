import type { BioDataState, HoroscopeDetails, SharePermissions, TemplateId } from "../store/bioDataSlice";
import { describeSiblings, formatDisplayDate, getAgeFromDob, getPrimaryPhoto } from "../utils/formHelpers";
import { getHoroscopeAccessLevel, getHoroscopeFieldsForAccess, getHoroscopeSectionTitle, normalizeSharePermissions } from "../utils/sharePermissions";
import { findUnprintable } from "./pdfText";

export type PdfField = { label: string; value: string };
export type PdfSection = { title: string; fields: PdfField[] };

/** Everything that will be printed, and nothing else. */
export type PdfContent = {
  template: TemplateId;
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

const marsDoshaText: Record<string, string> = { yes: "Yes", no: "No", unknown: "Not known" };

function section(title: string, fields: PdfField[]): PdfSection | null {
  const filled = fields.filter((field) => field.value.trim());
  return filled.length ? { title, fields: filled } : null;
}

const join = (...parts: string[]) => parts.filter(Boolean).join(", ");

export function getPdfContent(bioData: BioDataState, input: SharePermissions): PdfContent {
  const permissions = normalizeSharePermissions(input);
  const { personalDetails: person, family } = bioData;
  const showsBasic = permissions.viewBasic;
  const age = getAgeFromDob(person.dob);
  const access = getHoroscopeAccessLevel(permissions);
  const horoscope = hideHoroscopeDetails(bioData.horoscope, permissions);

  return {
    template: bioData.template,
    title: showsBasic ? "Vivah Biodata" : "Kundli",
    name: showsBasic ? person.fullName.trim() : "",
    subtitle: showsBasic ? [age ? `${age} years` : "", person.profession].filter(Boolean).join(" · ") : "",
    photoUrl: (permissions.viewPhotos && getPrimaryPhoto(bioData)?.url) || null,
    personal: showsBasic
      ? section("Personal", [
          { label: "Date of Birth", value: person.dob ? formatDisplayDate(person.dob) : "" },
          { label: "Height", value: person.height },
          { label: "Religion", value: person.religion },
          { label: "Caste", value: person.caste },
          { label: "Education", value: person.education },
          { label: "Profession", value: person.profession },
          { label: "Income", value: person.income }
        ])
      : null,
    family: showsBasic
      ? section("Family", [
          { label: "Father", value: join(family.fatherName, family.fatherOccupation) },
          { label: "Mother", value: join(family.motherName, family.motherOccupation) },
          { label: "Siblings", value: describeSiblings(family.siblings) },
          { label: "Family Type", value: family.familyType },
          { label: "Location", value: family.location }
        ])
      : null,
    horoscope: section(
      getHoroscopeSectionTitle(horoscope, access),
      getHoroscopeFieldsForAccess(horoscope, access).map((field) =>
        field.label === "Mars Dosha" ? { ...field, value: marsDoshaText[field.value] ?? field.value } : field
      )
    ),
    contact: permissions.viewContact
      ? section("Contact", [
          { label: "Phone", value: person.phone },
          { label: "Email", value: person.email }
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
export function getPdfFileName({ name, title }: PdfContent): string {
  const safeName = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  return `${safeName ? `${safeName} - ` : ""}${title === "Kundli" ? "Kundli" : "Biodata"}.pdf`;
}
