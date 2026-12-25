import { differenceInYears, format, parseISO } from "date-fns";
import type { BioDataState, BioPhoto, PhotosState, Sibling } from "../store/bioDataSlice";

export const stepRoutes = [
  "/biodata/personal",
  "/biodata/photos",
  "/biodata/family",
  "/biodata/horoscope",
  "/biodata/template",
  "/biodata/review"
];

export function formatDisplayDate(value: string) {
  if (!value) {
    return "Not provided";
  }

  try {
    return format(parseISO(value), "dd MMM yyyy");
  } catch {
    return value;
  }
}

/** "25 Dec 2026, 6:05 pm", in the family's own time. */
export function formatMoment(value: string | null) {
  if (!value) return "Not known";
  try {
    return format(parseISO(value), "dd MMM yyyy, h:mm aaa");
  } catch {
    return "Not known";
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

/** The main photo as the biodata shows it: the square the family chose, when there is one. */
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

function describeSibling({ name, relation, occupation, maritalStatus }: Sibling) {
  const married = maritalStatus === "married" ? "married" : maritalStatus === "not_married" ? "not married" : "";
  const text = [name, relation, occupation, married].filter(Boolean).join(", ");
  // A name is shown as typed; without one the line starts with "Sister" or "Married".
  return name ? text : text.charAt(0).toUpperCase() + text.slice(1);
}

/** "Aman, brother, Consultant, married · Sister, married". Empty when nothing is filled in. */
export function describeSiblings(siblings: Sibling[]) {
  return siblings.map(describeSibling).filter(Boolean).join(" · ");
}

export function getPublicShareUrl(token: string) {
  if (typeof window === "undefined") {
    return `/share/${token}`;
  }

  return `${window.location.origin}/share/${token}`;
}

export function hasStartedBioData(state: BioDataState) {
  return Boolean(
    state.submittedAt ||
      state.personalDetails.fullName ||
      state.personalDetails.phone ||
      state.family.fatherName ||
      state.photos.items.length
  );
}
