import { defaultBioDataState, type BioDataState } from "./bioDataSlice";

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** A stored draft, from this browser or the account, filled up to today's shape. Null when it is not one. */
export function normalizeDraft(stored: unknown): BioDataState | null {
  if (!isObject(stored)) return null;
  // Shares are server-backed, and `sync` is about the draft, not part of it.
  const { shares: _shares, sync: _sync, ...draft } = stored as Partial<BioDataState> & { sync?: unknown };

  if (
    !isObject(draft.personalDetails) ||
    !isObject(draft.photos) ||
    !isObject(draft.family) ||
    !isObject(draft.horoscope)
  ) {
    return null;
  }

  return {
    ...defaultBioDataState,
    ...draft,
    personalDetails: { ...defaultBioDataState.personalDetails, ...draft.personalDetails },
    photos: { ...defaultBioDataState.photos, ...draft.photos },
    family: {
      ...defaultBioDataState.family,
      ...draft.family,
      siblings: draft.family.siblings?.length ? draft.family.siblings : defaultBioDataState.family.siblings
    },
    horoscope: {
      ...defaultBioDataState.horoscope,
      ...draft.horoscope,
      computedKundli: { ...defaultBioDataState.horoscope.computedKundli, ...draft.horoscope.computedKundli }
    },
    shares: []
  };
}
