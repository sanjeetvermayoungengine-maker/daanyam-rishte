import { useSyncExternalStore } from "react";
import type { BioDataState } from "./bioDataSlice";

export const draftStorageKey = "rishta:biodata-state";

let storageFull = false;
const listeners = new Set<() => void>();

function setStorageFull(next: boolean) {
  if (next !== storageFull) {
    storageFull = next;
    listeners.forEach((listener) => listener());
  }
}

function isQuotaError(error: unknown) {
  const name = (error as { name?: string } | null)?.name;
  return name === "QuotaExceededError" || name === "NS_ERROR_DOM_QUOTA_REACHED";
}

/**
 * Saves the draft in this browser. Never throws. When the browser is out of
 * room the last saved draft stays in place and the family is told, through
 * useDraftStorageFull, until a later save fits.
 */
export function saveDraft(bioData: BioDataState) {
  // Shares are server-backed; keep local draft only.
  const { shares: _ignoredShares, ...draftOnly } = bioData;

  try {
    window.localStorage.setItem(draftStorageKey, JSON.stringify(draftOnly));
    setStorageFull(false);
  } catch (error) {
    // Storage that is blocked altogether is not "full", so say nothing about space.
    setStorageFull(isQuotaError(error));
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useDraftStorageFull() {
  return useSyncExternalStore(subscribe, () => storageFull, () => false);
}
