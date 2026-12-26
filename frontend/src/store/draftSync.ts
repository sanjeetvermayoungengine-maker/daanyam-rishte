import { useSyncExternalStore } from "react";
import { deleteDraftApi, fetchDraftApi, saveDraftApi, type AccountDraft } from "../services/draftApi";
import { getContentKey, hasContent } from "../utils/contentKey";
import { defaultBioDataState, type BioDataState } from "./bioDataSlice";
import { compareDrafts, getDraftSync, newDraftSync, saveDraft, setDraftSync } from "./draftStorage";
import { replaceDraft, store } from "./index";
import { normalizeDraft } from "./normalizeDraft";

/**
 * Keeps the draft in this browser and the one in the family's account in step.
 * The browser copy always comes first, so weak internet never loses work. Where
 * both sides changed, nothing is overwritten until the family has chosen.
 */

/** Two different biodatas, and what each one is. `account` is null when it was deleted on another device. */
export type DraftChoice = {
  account: { bioData: BioDataState; version: string; updatedAt: string } | null;
  /** The biodata in this browser was made with another sign-in. */
  otherSignIn: boolean;
};

export type DraftSyncState = {
  status: "signed_out" | "checking" | "saved" | "unsaved" | "offline" | "too_large" | "choose";
  choice: DraftChoice | null;
  /** This visit started with the biodata from the account. */
  cameFromAccount: boolean;
};

export const SAVE_DELAY_MS = 3000;
const RETRY_MS = [5_000, 15_000, 60_000];
const RECHECK_AFTER_MS = 30_000;

const signedOut: DraftSyncState = { status: "signed_out", choice: null, cameFromAccount: false };

let state = signedOut;
let userId: string | null = null;
/** Goes up on every sign-in and sign-out, so a late answer for an earlier one is dropped. */
let visit = 0;
let isChecked = false;
let checkedAt = 0;
let failures = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
let running: Promise<void> | null = null;
const listeners = new Set<() => void>();

function setState(next: Partial<DraftSyncState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

const getDraft = () => store.getState().bioData;

/** Writes the sync record next to the draft it describes. */
function record(next: Parameters<typeof setDraftSync>[0]) {
  setDraftSync(next);
  saveDraft(getDraft());
}

function newVersion(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // iPhones before iOS 15.4.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

function runLater(delay: number) {
  clearTimeout(timer);
  timer = setTimeout(() => void sync(), delay);
}

function tryAgainLater() {
  setState({ status: "offline" });
  runLater(RETRY_MS[Math.min(failures, RETRY_MS.length - 1)]);
  failures += 1;
}

/** One request at a time. Checks the account first, then saves what it does not have. */
function sync(): Promise<void> {
  clearTimeout(timer);
  if (!userId || state.choice) return Promise.resolve();
  if (running) return running;
  const run = (isChecked ? save() : check()).finally(() => {
    // Signing out and in again may have started another one.
    if (running === run) running = null;
  });
  running = run;
  return run;
}

const finishSaved = () => {
  failures = 0;
  setState({ status: "saved", choice: null });
};

function takeAccountDraft(account: NonNullable<DraftChoice["account"]>) {
  replaceDraft(account.bioData, {
    userId,
    version: account.version,
    changedAt: account.updatedAt,
    dirty: false,
    photosDirty: false,
    attempted: []
  });
  setState({ cameFromAccount: true });
  finishSaved();
}

/** Compares this browser with the account. Neither side is touched if the family must choose. */
async function check(knownAnswer?: AccountDraft | null): Promise<void> {
  const started = visit;
  const known = getDraftSync().userId === userId && hasContent(getDraft()) ? getDraftSync().version : null;

  let answer: AccountDraft | null;
  try {
    answer = knownAnswer !== undefined ? knownAnswer : await fetchDraftApi(known);
  } catch {
    if (started === visit) tryAgainLater();
    return;
  }
  if (started !== visit) return;

  // Read again: the family may have typed while the answer was on its way.
  const draft = getDraft();
  const local = getDraftSync();
  const isEmpty = !hasContent(draft);
  const otherSignIn = local.userId !== null && local.userId !== userId;
  isChecked = true;
  checkedAt = Date.now();
  failures = 0;

  if (answer?.unchanged || (answer && !otherSignIn && answer.version === local.version && !isEmpty)) {
    return save();
  }

  const accountDraft = answer ? normalizeDraft(answer.bioData) : null;
  if (answer && !accountDraft) {
    // Never save over something we could not read.
    isChecked = false;
    tryAgainLater();
    return;
  }
  const account = answer && accountDraft
    ? { bioData: accountDraft, version: answer.version, updatedAt: answer.updatedAt }
    : null;

  if (isEmpty) {
    if (account) return takeAccountDraft(account);
    record({ ...newDraftSync, userId, dirty: false, photosDirty: false });
    return finishSaved();
  }

  if (!otherSignIn) {
    if (account && !local.dirty) return takeAccountDraft(account);
    if (account && local.attempted.includes(account.version)) {
      record({ version: account.version });
      return save();
    }
    if (account && getContentKey(account.bioData) === getContentKey(draft)) {
      record({ userId, version: account.version, dirty: false, photosDirty: false, attempted: [] });
      return finishSaved();
    }
    if (!account && local.version === null) {
      record({ userId });
      return save();
    }
  }

  setState({ status: "choose", choice: { account, otherSignIn } });
}

async function save(): Promise<void> {
  const started = visit;
  const sent = getDraft();
  const before = getDraftSync();
  if (!before.dirty) return finishSaved();

  setState({ status: "unsaved" });
  const version = newVersion();
  record({ userId, attempted: [...before.attempted, version].slice(-5) });

  let result;
  try {
    result = await saveDraftApi({
      version,
      baseVersion: before.version,
      bioData: sent,
      withPhotos: before.photosDirty || before.version === null
    });
  } catch {
    if (started === visit) tryAgainLater();
    return;
  }
  if (started !== visit) return;

  if (result.kind === "too_large") {
    setState({ status: "too_large" });
    return;
  }
  if (result.kind === "conflict") {
    if (result.draft && before.attempted.includes(result.draft.version)) {
      // Our own earlier save, whose answer got lost.
      record({ version: result.draft.version });
      return save();
    }
    // The browser still names the version it started from, so this downloads the other one.
    return check(result.draft ? undefined : null);
  }

  // Anything typed while this was being sent still has to go.
  const later = compareDrafts(sent, getDraft());
  record({ version: result.draft.version, dirty: later.any, photosDirty: later.photos, attempted: [] });
  failures = 0;
  if (later.any) {
    runLater(SAVE_DELAY_MS);
  } else {
    finishSaved();
  }
}

export function startDraftSync(nextUserId: string) {
  if (userId === nextUserId) return;
  stopDraftSync();
  userId = nextUserId;
  setState({ status: "checking" });
  void sync();
}

/** The draft stays in this browser. */
export function stopDraftSync() {
  visit += 1;
  clearTimeout(timer);
  running = null;
  userId = null;
  isChecked = false;
  failures = 0;
  setState(signedOut);
}

/** Saves now. False when something here would be lost by leaving. */
export async function saveDraftNow(waitMs = 10_000): Promise<boolean> {
  if (!hasContent(getDraft()) && !getDraftSync().dirty) return true;
  const isSaved = () => state.status === "saved" && !getDraftSync().dirty;
  const deadline = new Promise<void>((resolve) => setTimeout(resolve, waitMs));
  // Twice: a save already on its way may not have the last change.
  for (let round = 0; round < 2 && userId && !isSaved(); round++) {
    await Promise.race([sync(), deadline]);
  }
  return isSaved();
}

export function keepDraftOnThisDevice() {
  if (!state.choice) return;
  record({ userId, version: state.choice.account?.version ?? null, dirty: true, photosDirty: true, attempted: [] });
  setState({ choice: null, status: "unsaved" });
  void sync();
}

export function keepDraftInAccount() {
  if (!state.choice) return;
  const { account } = state.choice;
  if (account) {
    takeAccountDraft(account);
  } else {
    clearDraft();
    finishSaved();
  }
}

function clearDraft() {
  replaceDraft(defaultBioDataState, { ...newDraftSync, userId, dirty: false, photosDirty: false });
}

/** "Delete my biodata". Throws when the account could not be reached, and then deletes nothing here. */
export async function deleteBioData() {
  clearTimeout(timer);
  if (userId) {
    // A save on its way must land first, or it would come after the delete.
    await running;
    clearTimeout(timer);
    try {
      await deleteDraftApi();
    } catch (error) {
      runLater(SAVE_DELAY_MS);
      throw error;
    }
  }
  clearDraft();
  if (userId) {
    isChecked = true;
    finishSaved();
  }
}

if (typeof window !== "undefined") {
  let seen = getDraft();
  store.subscribe(() => {
    const draft = getDraft();
    if (draft === seen) return;
    seen = draft;
    if (!userId || state.choice || !getDraftSync().dirty) return;
    if (isChecked) setState({ status: "unsaved" });
    // While the first check is running, it will see this change itself.
    if (!running) runLater(SAVE_DELAY_MS);
  });

  window.addEventListener("online", () => void sync());
  document.addEventListener("visibilitychange", () => {
    if (!userId) return;
    if (document.visibilityState === "hidden") {
      if (getDraftSync().dirty) void sync();
    } else if (!getDraftSync().dirty && Date.now() - checkedAt > RECHECK_AFTER_MS) {
      // Another device may have changed the biodata since.
      isChecked = false;
      void sync();
    }
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getDraftSyncState = () => state;

export function useDraftSync(): DraftSyncState {
  return useSyncExternalStore(subscribe, getDraftSyncState, () => signedOut);
}
