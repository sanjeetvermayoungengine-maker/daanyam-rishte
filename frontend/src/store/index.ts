import { configureStore } from "@reduxjs/toolkit";
import { bioDataReducer, defaultBioDataState, type BioDataState } from "./bioDataSlice";
import { defaultOnboardingState, onboardingReducer, type Language } from "./onboardingSlice";

const storageKey = "rishta:biodata-state";
const languageKey = "rishte:language";

/** Kept so the WhatsApp message still uses the family's language after a reload. */
function loadLanguage(): Language | null {
  try {
    const value = window.localStorage.getItem(languageKey);
    return value === "english" || value === "hindi" || value === "tamil" ? value : null;
  } catch {
    return null; // No window (prerender) or storage blocked.
  }
}

function loadBioDataState(): BioDataState {
  if (typeof window === "undefined") {
    return defaultBioDataState;
  }

  try {
    const storedValue = window.localStorage.getItem(storageKey);
    if (!storedValue) {
      return defaultBioDataState;
    }

    const parsed = JSON.parse(storedValue) as Partial<BioDataState>;
    // Shares are server-backed; keep local draft only.
    const { shares: _ignoredShares, ...rest } = parsed;

    const isObject = (value: unknown): value is Record<string, unknown> =>
      typeof value === "object" && value !== null && !Array.isArray(value);

    if (
      !isObject(rest.personalDetails) ||
      !isObject(rest.photos) ||
      !isObject(rest.family) ||
      !isObject(rest.horoscope)
    ) {
      return defaultBioDataState;
    }

    return {
      ...defaultBioDataState,
      ...rest,
      personalDetails: {
        ...defaultBioDataState.personalDetails,
        ...rest.personalDetails
      },
      photos: {
        ...defaultBioDataState.photos,
        ...rest.photos
      },
      family: {
        ...defaultBioDataState.family,
        ...rest.family,
        siblings: rest.family?.siblings?.length ? rest.family.siblings : defaultBioDataState.family.siblings
      },
      horoscope: {
        ...defaultBioDataState.horoscope,
        ...rest.horoscope,
        computedKundli: {
          ...defaultBioDataState.horoscope.computedKundli,
          ...rest.horoscope?.computedKundli
        }
      },
      shares: []
    };
  } catch {
    return defaultBioDataState;
  }
}

export const store = configureStore({
  reducer: {
    bioData: bioDataReducer,
    onboarding: onboardingReducer
  },
  preloadedState: {
    bioData: loadBioDataState(),
    onboarding: { ...defaultOnboardingState, language: loadLanguage() }
  }
});

if (typeof window !== "undefined") {
  store.subscribe(() => {
    const state = store.getState().bioData;
    const { shares: _ignoredShares, ...draftOnly } = state;
    window.localStorage.setItem(storageKey, JSON.stringify(draftOnly));
    const { language } = store.getState().onboarding;
    if (language) {
      window.localStorage.setItem(languageKey, language);
    }
  });
}

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
