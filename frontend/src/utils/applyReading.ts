import type { AppDispatch } from "../store";
import { setSiblings, updateFamily, updateHoroscope, updatePersonalDetails, type BioDataState, type FamilyDetails, type HoroscopeDetails, type PersonalDetails } from "../store/bioDataSlice";
import type { ReadKey, ReadSibling } from "./readBiodata";

const familyKeys: ReadKey[] = ["fatherName", "fatherOccupation", "motherName", "motherOccupation", "familyType", "location"];
const horoscopeKeys: ReadKey[] = ["birthTime", "birthPlace", "gotra", "motherGotra", "dadiGotra", "naniGotra", "marsDosha"];
const listedIncomes = ["Prefer not to say", "Under 5 LPA", "5-10 LPA", "10-20 LPA", "20-35 LPA", "35 LPA+"];

/** Same limit as the form's own box. */
export const OTHER_DETAILS_MAX_CHARS = 500;

/** What the biodata already has for a detail. Empty when the family has not filled it in. */
export function getSavedValue({ personalDetails, family, horoscope }: BioDataState, key: ReadKey): string {
  if (key === "income") return personalDetails.income === "Other" ? personalDetails.incomeDetails ?? "" : personalDetails.income;
  const section = familyKeys.includes(key) ? family : horoscopeKeys.includes(key) ? horoscope : personalDetails;
  return String((section as unknown as Record<string, unknown>)[key] ?? "").trim();
}

export const joinOtherDetails = (saved: string | undefined, lines: string[]) => [saved?.trim(), ...lines].filter(Boolean).join("\n");

export const hasSiblings = ({ family }: BioDataState) =>
  family.siblings.some(({ name, occupation, relation, maritalStatus }) => name || occupation || relation || maritalStatus);

/** Saves only what the family kept on the review page. */
export function applyReading(
  dispatch: AppDispatch,
  bioData: BioDataState,
  { values, siblings, otherLines }: { values: Partial<Record<ReadKey, string>>; siblings: ReadSibling[] | null; otherLines: string[] }
) {
  const { income, birthPlace, ...rest } = values;
  const pick = (belongs: (key: ReadKey) => boolean) =>
    Object.fromEntries(Object.entries(rest).filter(([key]) => belongs(key as ReadKey)));

  const personal: Partial<PersonalDetails> = {
    ...pick((key) => !familyKeys.includes(key) && !horoscopeKeys.includes(key)),
    ...(income ? (listedIncomes.includes(income) ? { income } : { income: "Other", incomeDetails: income }) : {}),
    ...(otherLines.length ? { otherDetails: joinOtherDetails(bioData.personalDetails.otherDetails, otherLines) } : {})
  };
  if (personal.secondPhone && personal.secondPhone === (personal.phone ?? bioData.personalDetails.phone)) delete personal.secondPhone;
  const family = pick((key) => familyKeys.includes(key)) as Partial<Omit<FamilyDetails, "siblings">>;
  const horoscope: Partial<HoroscopeDetails> = {
    ...pick((key) => horoscopeKeys.includes(key)),
    // The place on the map belonged to the old name. The kundli step finds the new one.
    ...(birthPlace ? { birthPlace, selectedBirthPlaceLabel: "", birthLatitude: "", birthLongitude: "", birthLocation: null } : {})
  };

  if (Object.keys(personal).length) dispatch(updatePersonalDetails(personal));
  if (Object.keys(family).length) dispatch(updateFamily(family));
  if (Object.keys(horoscope).length) dispatch(updateHoroscope(horoscope));
  if (siblings?.length) dispatch(setSiblings(siblings));
}
