import type { HoroscopeDetails, SharePermissions, ShareRecord } from "../store/bioDataSlice";
import { getBirthPlaceLabel, getComputedKundli, getHoroscopeField } from "./horoscope";
import { english, type TextKey, type Translate } from "../i18n/text";

export type HoroscopeAccessLevel = "none" | "summary" | "detailed";

export function normalizeSharePermissions(input?: Partial<SharePermissions> | null): SharePermissions {
  const legacyHoroscopeAccess = input?.viewHoroscope === true;
  const detailed = input?.viewDetailedKundli ?? legacyHoroscopeAccess ?? false;
  const birthDetails = input?.viewHoroscopeBirthDetails ?? detailed;
  const dasha = input?.viewHoroscopeDasha ?? detailed;
  const summary = (input?.viewHoroscopeSummary ?? false) || birthDetails || dasha || detailed;

  return {
    viewBasic: input?.viewBasic ?? false,
    viewPhotos: input?.viewPhotos ?? false,
    viewHoroscopeSummary: summary || detailed,
    viewHoroscopeBirthDetails: birthDetails || detailed,
    viewHoroscopeDasha: dasha || detailed,
    viewDetailedKundli: detailed,
    viewContact: input?.viewContact ?? false,
    viewHoroscope: summary || detailed,
  };
}

/** One switch changed. The horoscope switches depend on each other. */
export function changeSharePermission(
  current: SharePermissions,
  id: keyof SharePermissions,
  checked: boolean
): SharePermissions {
  const next = { ...current, [id]: checked };

  if (id === "viewHoroscopeSummary" && !checked) {
    next.viewHoroscopeBirthDetails = false;
    next.viewHoroscopeDasha = false;
    next.viewDetailedKundli = false;
  }
  if ((id === "viewHoroscopeBirthDetails" || id === "viewHoroscopeDasha") && checked) {
    next.viewHoroscopeSummary = true;
  }
  if (id === "viewDetailedKundli" && checked) {
    next.viewHoroscopeSummary = true;
    next.viewHoroscopeBirthDetails = true;
    next.viewHoroscopeDasha = true;
  }

  return normalizeSharePermissions(next);
}

export function normalizeShareRecord<T extends Pick<ShareRecord, "permissions">>(record: T): T {
  return {
    ...record,
    permissions: normalizeSharePermissions(record.permissions),
  };
}

export function getHoroscopeAccessLevel(permissions: Partial<SharePermissions> | null | undefined): HoroscopeAccessLevel {
  const normalized = normalizeSharePermissions(permissions);

  if (normalized.viewDetailedKundli) {
    return "detailed";
  }

  if (normalized.viewHoroscopeSummary) {
    return "summary";
  }

  return "none";
}

export function setHoroscopeAccessLevel(
  permissions: SharePermissions,
  accessLevel: HoroscopeAccessLevel
): SharePermissions {
  return normalizeSharePermissions({
    ...permissions,
    viewHoroscopeSummary: accessLevel !== "none",
    viewDetailedKundli: accessLevel === "detailed",
  });
}

export function getHoroscopeAccessLabel(accessLevel: HoroscopeAccessLevel) {
  if (accessLevel === "detailed") {
    return "Full kundli";
  }

  if (accessLevel === "summary") {
    return "Summary only";
  }

  return "Hidden";
}

export function describeHoroscopeSharing(
  permissions: Partial<SharePermissions> | null | undefined,
  t: Translate = english
) {
  const normalized = normalizeSharePermissions(permissions);
  const extras = [
    normalized.viewHoroscopeBirthDetails ? t("birth details") : null,
    normalized.viewHoroscopeDasha ? t("dasha") : null,
  ].filter(Boolean);

  if (normalized.viewDetailedKundli) {
    return t("Full kundli");
  }

  if (!normalized.viewHoroscopeSummary) {
    return t("Hidden");
  }

  return extras.length ? t("Summary + {extras}", { extras: extras.join(" + ") }) : t("Summary only");
}

/** A family can share without a kundli, so only call it one when it is there. */
export function getHoroscopeSectionTitle(
  horoscope: HoroscopeDetails,
  accessLevel: HoroscopeAccessLevel,
  t: Translate = english
) {
  if (!getComputedKundli(horoscope)) {
    return t("Horoscope");
  }

  return accessLevel === "detailed" ? t("Detailed Kundli") : t("Horoscope Summary");
}

function listGotraFields(horoscope: HoroscopeDetails): HoroscopeField[] {
  return [
    { id: "gotra", label: "Gotra", value: horoscope.gotra },
    { id: "motherGotra", label: "Mother's Gotra", value: horoscope.motherGotra ?? "" },
    { id: "dadiGotra", label: "Dadi's Gotra", value: horoscope.dadiGotra ?? "" },
    { id: "naniGotra", label: "Nani's Gotra", value: horoscope.naniGotra ?? "" },
  ];
}

export function getHoroscopeFieldsForAccess(
  horoscope: HoroscopeDetails,
  accessLevel: HoroscopeAccessLevel,
  t: Translate = english
): Array<{ id?: string; label: string; value: string }> {
  return listHoroscopeFields(horoscope, accessLevel, t)
    .filter((field) => field.value)
    .map(({ label, ...field }) => ({ ...field, label: t(label) }));
}

type HoroscopeField = { id?: string; label: TextKey; value: string };

function listHoroscopeFields(
  horoscope: HoroscopeDetails,
  accessLevel: HoroscopeAccessLevel,
  t: Translate
): HoroscopeField[] {
  if (accessLevel === "none") {
    return [];
  }

  if (accessLevel === "summary") {
    return [
      { label: "Rashi", value: t.chart(getHoroscopeField(horoscope, "rashi")) },
      { label: "Nakshatra", value: t.chart(getHoroscopeField(horoscope, "nakshatra")) },
      ...listGotraFields(horoscope),
      { label: "Mars Dosha", value: t.answer(horoscope.marsDosha) },
      { label: "Dasha", value: t.dasha(getHoroscopeField(horoscope, "dashaSummary")) },
      { label: "Birth Time", value: horoscope.birthTime },
      { id: "birthPlace", label: "Birth Place", value: getBirthPlaceLabel(horoscope) },
    ];
  }

  return [
    { label: "Rashi", value: t.chart(getHoroscopeField(horoscope, "rashi")) },
    { label: "Nakshatra", value: t.chart(getHoroscopeField(horoscope, "nakshatra")) },
    { label: "Lagna", value: t.chart(getHoroscopeField(horoscope, "lagna")) },
    { label: "Pada", value: getHoroscopeField(horoscope, "pada") },
    ...listGotraFields(horoscope),
    { label: "Mars Dosha", value: t.answer(horoscope.marsDosha) },
    { label: "Birth Time", value: horoscope.birthTime },
    { id: "birthPlace", label: "Birth Place", value: getBirthPlaceLabel(horoscope) },
    { label: "Dasha", value: t.dasha(getHoroscopeField(horoscope, "dashaSummary")) },
  ];
}
