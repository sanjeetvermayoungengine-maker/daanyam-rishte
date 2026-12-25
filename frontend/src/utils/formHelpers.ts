import { differenceInYears, format, parseISO } from "date-fns";
import type { BioDataState, BioPhoto, Sibling } from "../store/bioDataSlice";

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
