import type { PdfContent, PdfField } from "../pdf/pdfContent";
import { getText } from "../i18n/text";

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();
/** "Date of Birth" is a heading; in a message it reads "Date of birth". */
const asSentence = (label: string) => label.charAt(0) + label.slice(1).toLowerCase();

const gotraIds = ["gotra", "motherGotra", "dadiGotra", "naniGotra"];

/**
 * The biodata as families write it on WhatsApp, one detail per line. It is made
 * from what the PDF would show, so nothing hidden there can appear here. Null
 * when there is nothing to send.
 */
export function buildBiodataMessage(content: PdfContent, link?: string): string | null {
  const t = getText(content.language);
  const fields = [content.personal, content.family, content.more, content.horoscope, content.contact].flatMap(
    (section) => section?.fields ?? []
  );
  const write = (field?: PdfField) =>
    (field ? field.message ?? [field] : [])
      .filter(({ value }) => value.trim())
      .map(({ label, value }) => `${asSentence(label)}: ${oneLine(value)}`);
  const pick = (...ids: string[]) => ids.flatMap((id) => write(fields.find((field) => field.id === id)));

  const [own, ...others] = gotraIds.map((id) => fields.find((field) => field.id === id)?.value ?? "");
  const gotras = others.some(Boolean)
    ? [
        t("Gotra"),
        ...[t("Self"), t("Mother"), t("Dadi"), t("Nani")]
          .map((who, index) => ({ who, gotra: oneLine([own, ...others][index]) }))
          .filter(({ gotra }) => gotra)
          .map(({ who, gotra }) => `${who}: ${gotra}`)
      ]
    : pick("gotra");

  const details = [
    ...(content.name ? [`${t("Name")}: ${oneLine(content.name)}`] : []),
    ...(content.isKundliOnly
      ? (content.horoscope?.fields ?? []).filter(({ id = "" }) => !gotraIds.includes(id)).flatMap(write)
      : pick("dob", "birthPlace", "height", "maritalStatus", "caste")),
    // The degree says more than "Bachelor's" does.
    ...(fields.some(({ id }) => id === "degree") ? pick("degree") : pick("education")),
    ...pick("work", "income"),
    ...(content.family?.fields ?? []).flatMap(write),
    ...gotras,
    ...pick("lookingFor"),
    // Already the family's own lines, such as "Weight: 55 kg".
    ...(fields.find(({ id }) => id === "otherDetails")?.value ?? "").split("\n").map(oneLine).filter(Boolean),
    ...pick("phone", "secondPhone", "address")
  ];
  if (!details.length) return null;

  return [
    (content.isKundliOnly ? t("Kundli") : t("Biodata")).toUpperCase(),
    ...details,
    "",
    ...(link ? [`${t("Private link")}: ${link}`, ""] : []),
    `${t("Made free on Rishte")}: rishte.daanyam.in`
  ].join("\n");
}
