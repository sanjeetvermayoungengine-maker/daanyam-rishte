import { api } from "./api";
import type { ComputedKundliResult, HoroscopeDetails, MarsDosha } from "../store/bioDataSlice";

/** Manglik from Daanyam's engine (same rules as daanyam.in/mangal-dosha). */
export type KundliManglik = {
  status: Exclude<MarsDosha, "">;
  severity: "high" | "medium" | "low" | "reduced" | null;
  hasException: boolean;
  marsHouse: number | null;
};

export async function generateKundliApi(
  horoscope: Pick<
    HoroscopeDetails,
    | "dob"
    | "birthTime"
    | "birthPlace"
    | "selectedBirthPlaceLabel"
    | "birthLatitude"
    | "birthLongitude"
    | "birthTimezone"
    | "birthLocation"
  >
) {
  const response = await api.post<{ kundli: ComputedKundliResult & { manglik?: KundliManglik } }>(
    "/api/rishte/kundli/generate",
    { birthDetails: horoscope }
  );

  const { manglik, ...kundli } = response.data.kundli;
  return { kundli: kundli as ComputedKundliResult, manglik: manglik ?? null };
}
