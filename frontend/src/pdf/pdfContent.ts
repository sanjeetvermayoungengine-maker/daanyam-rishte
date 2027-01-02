import type { BioDataState, HoroscopeDetails, OpeningLineId, SharePermissions, Sibling, TemplateId } from "../store/bioDataSlice";
import { describeSiblings, formatDisplayDate, formatLongDate, getAgeFromDob, getIncome, getLongAnswers, getPrimaryPhoto } from "../utils/formHelpers";
import { getHoroscopeAccessLevel, getHoroscopeFieldsForAccess, getHoroscopeSectionTitle, normalizeSharePermissions } from "../utils/sharePermissions";
import { findUnprintable } from "./pdfText";
import { getText, type TextLanguage, type Translate } from "../i18n/text";

type Line = { label: string; value: string };
export type PdfField = Line & {
  id?: string;
  /** How the same detail is written in a WhatsApp message, where that differs. */
  message?: Line[];
};
export type PdfFact = { label: string; value: string };
export type PdfSection = { title: string; fields: PdfField[] };

/** Everything that will be printed, and nothing else. */
export type PdfContent = {
  template: TemplateId;
  /** The language of the headings. The file name stays in English, which every phone can save. */
  language: TextLanguage;
  isKundliOnly: boolean;
  title: string;
  openingLine: OpeningLineId | null;
  name: string;
  subtitle: string;
  /** The same details as a short list, for a design that shows them large. */
  facts: PdfFact[];
  photoUrl: string | null;
  personal: PdfSection | null;
  family: PdfSection | null;
  /** Longer answers, across the page. */
  more: PdfSection | null;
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

/** "Ramesh Sharma (Business)" */
const withWork = (name: string, work: string) => (name && work ? `${name} (${work})` : name || work);

/** One line each, but two brothers without a name become "Brother: 2, married". */
function listSiblings(siblings: Sibling[], t: Translate): Line[] {
  const lines = new Map<string, { label: string; who: string; rest: string; count: number }>();
  siblings.forEach(({ id, name, relation, occupation, maritalStatus }) => {
    const label = relation ? t(relation === "brother" ? "Brother" : "Sister") : t("Siblings");
    const rest = name.trim() ? "" : occupation.trim();
    const status = t.answer(maritalStatus ?? "");
    if (!relation && !name.trim() && !rest && !status) return;
    const key = name.trim() ? id : [relation, rest, status].join("|");
    const same = lines.get(key);
    if (same) same.count++;
    else lines.set(key, { label, who: name.trim() && withWork(name.trim(), occupation.trim()), rest: join(rest, status), count: 1 });
  });
  return [...lines.values()].map(({ label, who, rest, count }) => ({ label, value: join(who || String(count), rest) }));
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
    // It tells the family's faith, so it is hidden with the religion.
    openingLine: (showsBasic && bioData.openingLine) || null,
    name: showsBasic ? person.fullName.trim() : "",
    subtitle: showsBasic ? [age ? t("{age} years", { age }) : "", person.profession].filter(Boolean).join(" · ") : "",
    facts: showsBasic
      ? [
          { label: t("Age"), value: age ? t("{age} years", { age }) : "" },
          { label: t("Height"), value: person.height },
          { label: t("Location"), value: family.location },
          { label: t("Profession"), value: person.profession }
        ].filter(({ value }) => value.trim())
      : [],
    photoUrl: (permissions.viewPhotos && getPrimaryPhoto(bioData)?.url) || null,
    personal: showsBasic
      ? section(t("Personal"), [
          {
            id: "dob",
            label: t("Date of Birth"),
            value: person.dob ? formatDisplayDate(person.dob, t) : "",
            message: [{ label: t("Date of Birth"), value: formatLongDate(person.dob, t) }]
          },
          { id: "height", label: t("Height"), value: person.height },
          { id: "maritalStatus", label: t("Marital status"), value: t.answer(person.maritalStatus ?? "") },
          { label: t("Religion"), value: t.answer(person.religion) },
          { id: "caste", label: t("Caste"), value: person.caste },
          { id: "education", label: t("Education"), value: t.answer(person.education) },
          { id: "degree", label: t("Degree and college"), value: person.degree ?? "", message: [{ label: t("Education"), value: person.degree ?? "" }] },
          { id: "work", label: t("Profession"), value: person.profession, message: [{ label: t("Work"), value: person.profession }] },
          { id: "income", label: t("Income"), value: getIncome(person, t) ?? "" }
        ])
      : null,
    family: showsBasic
      ? section(t("Family"), [
          {
            label: t("Father"),
            value: join(family.fatherName, family.fatherOccupation),
            message: [{ label: t("Father"), value: withWork(family.fatherName, family.fatherOccupation) }]
          },
          {
            label: t("Mother"),
            value: join(family.motherName, family.motherOccupation),
            message: [{ label: t("Mother"), value: withWork(family.motherName, family.motherOccupation) }]
          },
          { label: t("Siblings"), value: describeSiblings(family.siblings, t), message: listSiblings(family.siblings, t) },
          { label: t("Family Type"), value: t.answer(family.familyType) },
          { id: "location", label: t("Location"), value: family.location }
        ])
      : null,
    more: showsBasic ? section("", getLongAnswers(person, t)) : null,
    horoscope: section(
      getHoroscopeSectionTitle(horoscope, access, t),
      getHoroscopeFieldsForAccess(horoscope, access, t)
    ),
    contact: permissions.viewContact
      ? section(t("Contact"), [
          { id: "phone", label: t("Phone"), value: person.phone },
          { id: "secondPhone", label: t("Second phone number"), value: person.secondPhone ?? "" },
          { label: t("Email"), value: person.email },
          { id: "address", label: t("Residential address"), value: person.address ?? "" }
        ])
      : null
  };
}

const getSections = ({ personal, family, more, horoscope, contact }: PdfContent) =>
  [personal, family, more, horoscope, contact].filter((item): item is PdfSection => item !== null);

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
