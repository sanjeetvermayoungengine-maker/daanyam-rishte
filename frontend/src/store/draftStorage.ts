import { useSyncExternalStore } from "react";
import { getContentKey } from "../utils/contentKey";
import type { BioDataState } from "./bioDataSlice";

export const draftStorageKey = "rishta:biodata-state";

/**
 * How the draft in this browser relates to the one in the family's account. It
 * is stored inside the draft, so the two can never disagree after a failed save.
 */
export type DraftSync = {
  /** The account this draft belongs to. Null before the first sign-in. */
  userId: string | null;
  /** The account's version this draft started from. */
  version: string | null;
  /** When the family last changed something here. Null on drafts from before we kept it. */
  changedAt: string | null;
  /** Something here is not in the account yet. */
  dirty: boolean;
  photosDirty: boolean;
  /** Saves whose answer never arrived. If the account has one of these, it was our own save. */
  attempted: string[];
  /** The biodata for which the family answered "Not now" about updating links. */
  notNowKey: string | null;
};

/** A draft we know nothing about must reach the account, so it starts as unsaved. */
export const newDraftSync: DraftSync = {
  userId: null,
  version: null,
  changedAt: null,
  dirty: true,
  photosDirty: true,
  attempted: [],
  notNowKey: null
};

let sync: DraftSync = newDraftSync;

export const getDraftSync = () => sync;

/** Only in memory until the next saveDraft. */
export function setDraftSync(next: Partial<DraftSync>) {
  sync = { ...sync, ...next };
}

export type DraftChange = { any: boolean; photos: boolean; content: boolean };

export function compareDrafts(before: BioDataState, after: BioDataState): DraftChange {
  const photos = before.photos !== after.photos;
  const content = getContentKey(before) !== getContentKey(after);
  return { photos, content, any: photos || content || before.submittedAt !== after.submittedAt };
}

/** Marks what the family just changed as not saved to the account yet. */
export function noteDraftChange(before: BioDataState, after: BioDataState) {
  const change = compareDrafts(before, after);
  if (!change.any) return;
  setDraftSync({
    dirty: true,
    photosDirty: sync.photosDirty || change.photos,
    ...(change.content ? { changedAt: new Date().toISOString() } : {})
  });
}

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
    window.localStorage.setItem(draftStorageKey, JSON.stringify({ ...draftOnly, sync }));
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
