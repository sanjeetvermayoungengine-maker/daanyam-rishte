import { differenceInYears, format, isValid, parseISO } from "date-fns";
import type { BioDataState, BioPhoto, PersonalDetails, PhotosState, Sibling } from "../store/bioDataSlice";
import { english, type Translate } from "../i18n/text";

export const stepRoutes = [
  "/biodata/personal",
  "/biodata/photos",
  "/biodata/family",
  "/biodata/horoscope",
  "/biodata/template",
  "/biodata/review"
];

const hindiMonths = [
  "जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून",
  "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"
];

const formatDay = (date: Date, t: Translate) =>
  t.language === "hindi"
    ? `${date.getDate()} ${hindiMonths[date.getMonth()]} ${date.getFullYear()}`
    : format(date, "dd MMM yyyy");

export function formatDisplayDate(value: string, t: Translate = english) {
  if (!value) {
    return t("Not provided");
  }

  try {
    const date = parseISO(value);
    return isValid(date) ? formatDay(date, t) : value;
  } catch {
    return value;
  }
}

/** "12 March 1999", for a message, where there is room for the whole month. */
export function formatLongDate(value: string, t: Translate = english) {
  const date = parseISO(value);
  if (!isValid(date)) return value;
  return t.language === "hindi" ? formatDay(date, t) : format(date, "d MMMM yyyy");
}

/** "25 Dec 2026, 6:05 pm", in the family's own time. */
export function formatMoment(value: string | null, t: Translate = english) {
  if (!value) return t("Not known");
  try {
    const date = parseISO(value);
    return `${formatDay(date, t)}, ${format(date, "h:mm aaa")}`;
  } catch {
    return t("Not known");
  }
}

export function getAgeFromDob(value: string) {
  if (!value) {
    return null;
  }

  try {
    return differenceInYears(new Date(), parseISO(value));
  } catch {
    return null;
  }
}

/** The main photo as the biodata shows it: the part the family chose, when there is one. */
export function getPrimaryPhoto(state: BioDataState): BioPhoto | undefined {
  const photo =
    state.photos.items.find((item) => item.id === state.photos.primaryPhotoId) ?? state.photos.items[0];
  return photo?.croppedUrl ? { ...photo, url: photo.croppedUrl } : photo;
}

/** The id of the uncropped copy of the main photo, on a shared biodata. */
export const getWholePhotoId = (mainPhotoId: string) => `${mainPhotoId}-whole`;

/** Every photo uncropped, the main one first. Empty for a single photo: the biodata already shows it. */
export function getGalleryPhotos({ items, primaryPhotoId }: PhotosState): BioPhoto[] {
  const main = items.find((photo) => photo.id === primaryPhotoId) ?? items[0];
  if (!main) return [];

  const wholeMain = items.find((photo) => photo.id === getWholePhotoId(main.id)) ?? main;
  const photos = [wholeMain, ...items.filter((photo) => photo !== main && photo !== wholeMain)];
  return photos.length > 1 ? photos : [];
}

function describeSibling({ name, relation, occupation, maritalStatus }: Sibling, t: Translate) {
  const text = [name, t.answer(relation ?? ""), occupation, t.answer(maritalStatus ?? "")].filter(Boolean).join(", ");
  // A name is shown as typed; without one the line starts with "Sister" or "Married".
  return name ? text : text.charAt(0).toUpperCase() + text.slice(1);
}

/** "Aman, brother, Consultant, married · Sister, married". Empty when nothing is filled in. */
export function describeSiblings(siblings: Sibling[], t: Translate = english) {
  return siblings.map((sibling) => describeSibling(sibling, t)).filter(Boolean).join(" · ");
}

export function getPublicShareUrl(token: string) {
  if (typeof window === "undefined") {
    return `/share/${token}`;
  }

  return `${window.location.origin}/share/${token}`;
}

/** Null when the income line has to be left out: "Prefer not to say", or "Other" with nothing written. */
export function getIncome({ income, incomeDetails }: PersonalDetails, t: Translate = english): string | null {
  if (income === "Prefer not to say") return null;
  return income === "Other" ? incomeDetails?.trim() || null : t.answer(income);
}

/** Longer answers, across the page. Empty ones are left out. */
/** The address is a contact detail, so it is left out unless a page says it may be shown. */
export const getLongAnswers = ({ lookingFor = "", otherDetails = "", address = "" }: PersonalDetails, t: Translate, showContact = false) =>
  [
    { id: "lookingFor", label: t("Looking for"), value: lookingFor.trim() },
    { id: "otherDetails", label: t("Other details"), value: otherDetails.trim() },
    { id: "address", label: t("Residential address"), value: showContact ? address.trim() : "" }
  ].filter(({ value }) => value);

export function hasStartedBioData(state: BioDataState) {
  return Boolean(
    state.submittedAt ||
      state.personalDetails.fullName ||
      state.personalDetails.phone ||
      state.family.fatherName ||
      state.photos.items.length
  );
}
