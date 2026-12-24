import type { HoroscopeDetails, SharePermissions } from "../store/bioDataSlice";
import type { MissingBirthDetail } from "../services/matchApi";
import { getHoroscopeAccessLevel } from "./sharePermissions";
import { hasResolvedBirthPlace } from "./horoscope";

/** Which birth details a kundli match still needs. */
export function getMissingBirthDetails(horoscope: HoroscopeDetails, personalDob: string): MissingBirthDetail[] {
  const missing: MissingBirthDetail[] = [];
  if (!(horoscope.dob || personalDob)) missing.push("date");
  if (!horoscope.birthTime) missing.push("time");
  if (!hasResolvedBirthPlace(horoscope)) missing.push("place");
  return missing;
}

/** Tells the sender, before they share, that the other family can check a match. */
export function describeMatchCheck(
  permissions: Partial<SharePermissions>,
  horoscope: HoroscopeDetails,
  personalDob: string
): string {
  if (getHoroscopeAccessLevel(permissions) === "none") return "";
  if (getMissingBirthDetails(horoscope, personalDob).length > 0) return "";
  return "They can also check the kundli match with their child: gun milan score, Nadi and Manglik. We use your saved birth details for this but never show them in the result.";
}

const DETAIL_NAMES: Record<MissingBirthDetail, string> = {
  date: "birth date",
  time: "birth time",
  place: "birth place",
};

export function listMissing(missing: MissingBirthDetail[]): string {
  const names = missing.map((detail) => DETAIL_NAMES[detail]);
  if (names.length === 0) return "full birth details";
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
