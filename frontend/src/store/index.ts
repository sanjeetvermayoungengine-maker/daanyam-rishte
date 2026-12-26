import { combineReducers, configureStore, type AnyAction } from "@reduxjs/toolkit";
import { bioDataReducer, defaultBioDataState, replaceBioData, type BioDataState } from "./bioDataSlice";
import { draftStorageKey, noteDraftChange, saveDraft, setDraftSync, type DraftSync } from "./draftStorage";
import { normalizeDraft } from "./normalizeDraft";
import { hasContent } from "../utils/contentKey";
import { defaultOnboardingState, onboardingReducer, type Language, type Role } from "./onboardingSlice";

const languageKey = "rishte:language";
const roleKey = "rishte:role";

/** Kept so the WhatsApp message still uses the family's language after a reload. */
function loadLanguage(): Language | null {
  try {
    const value = window.localStorage.getItem(languageKey);
    return value === "english" || value === "hindi" || value === "tamil" ? value : null;
  } catch {
    return null; // No window (prerender) or storage blocked.
  }
}

/** Kept so the form still says "your child's" after a reload. */
function loadRole(): Role | null {
  try {
    const value = window.localStorage.getItem(roleKey);
    return value === "self" || value === "parent" ? value : null;
  } catch {
    return null;
  }
}

function loadBioDataState(): BioDataState {
  if (typeof window === "undefined") {
    return defaultBioDataState;
  }

  try {
    const storedValue = window.localStorage.getItem(draftStorageKey);
    if (!storedValue) {
      return defaultBioDataState;
    }

    const parsed = JSON.parse(storedValue) as { sync?: Partial<DraftSync> };
    const draft = normalizeDraft(parsed);
    if (draft && parsed.sync) {
      setDraftSync(parsed.sync);
    }
    return draft ?? defaultBioDataState;
  } catch {
    return defaultBioDataState;
  }
}

const slices = combineReducers({ bioData: bioDataReducer, onboarding: onboardingReducer });

/**
 * A new biodata starts with headings in the language the family is using. Only
 * its very first detail decides this, so one that is finished or already has
 * links never changes. Nor does one opened from the account or this browser.
 */
function rootReducer(state: ReturnType<typeof slices> | undefined, action: AnyAction) {
  const next = slices(state, action);
  const isFirstDetail =
    state !== undefined &&
    next.bioData !== state.bioData &&
    next.onboarding.language === "hindi" &&
    next.bioData.headingLanguage === undefined &&
    !next.bioData.submittedAt &&
    !replaceBioData.match(action) &&
    !hasContent(state.bioData) &&
    hasContent(next.bioData);

  return isFirstDetail ? { ...next, bioData: { ...next.bioData, headingLanguage: "hindi" as const } } : next;
}

export const store = configureStore({
  reducer: rootReducer,
  preloadedState: {
    bioData: loadBioDataState(),
    onboarding: { ...defaultOnboardingState, language: loadLanguage(), role: loadRole() }
  }
});

let isReplacingDraft = false;

/** Swaps the whole draft, which is not a change made by the family. */
export function replaceDraft(bioData: BioDataState, sync: Partial<DraftSync>) {
  setDraftSync(sync);
  isReplacingDraft = true;
  try {
    store.dispatch(replaceBioData(bioData));
  } finally {
    isReplacingDraft = false;
  }
}

if (typeof window !== "undefined") {
  let savedBioData = store.getState().bioData;
  let savedLanguage = store.getState().onboarding.language;
  let savedRole = store.getState().onboarding.role;

  // Nothing in here may throw: an error in a store listener surfaces in
  // whichever click caused the change, and that used to stop the Next button.
  store.subscribe(() => {
    const { bioData, onboarding } = store.getState();

    if (bioData !== savedBioData) {
      if (!isReplacingDraft) {
        noteDraftChange(savedBioData, bioData);
      }
      savedBioData = bioData;
      saveDraft(bioData);
    }

    if (onboarding.language && onboarding.language !== savedLanguage) {
      savedLanguage = onboarding.language;
      try {
        window.localStorage.setItem(languageKey, onboarding.language);
      } catch {
        // Only the WhatsApp message language is lost, and only after a reload.
      }
    }

    if (onboarding.role && onboarding.role !== savedRole) {
      savedRole = onboarding.role;
      try {
        window.localStorage.setItem(roleKey, onboarding.role);
      } catch {
        // The form falls back to labels that fit either case.
      }
    }
  });
}

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
