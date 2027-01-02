import type { BioDataState } from "../store/bioDataSlice";
import { api, PHOTO_UPLOAD_TIMEOUT_MS } from "./api";

export type DraftVersion = { version: string; updatedAt: string };
export type AccountDraft = DraftVersion & { bioData?: unknown; unchanged?: true };

export type SaveResult =
  | { kind: "saved"; draft: DraftVersion }
  /** The account has moved on since `baseVersion`. Null when its biodata was deleted. */
  | { kind: "conflict"; draft: DraftVersion | null }
  | { kind: "too_large" };

const path = "/api/rishte/draft";

/** The API's own limits. Vercel cuts off larger requests before our API can answer. */
export const PHOTOS_MAX_CHARS = 3_400_000;

/** With `known`, a biodata this browser already has is not downloaded again. */
export async function fetchDraftApi(known: string | null): Promise<AccountDraft | null> {
  const response = await api.get<{ draft: AccountDraft | null }>(path, {
    params: known ? { known } : {},
    timeout: PHOTO_UPLOAD_TIMEOUT_MS
  });
  return response.data.draft;
}

export async function saveDraftApi(input: {
  version: string;
  baseVersion: string | null;
  bioData: BioDataState;
  withPhotos: boolean;
}): Promise<SaveResult> {
  const { personalDetails, family, horoscope, template, headingLanguage, openingLine, currentStep, submittedAt, photos } = input.bioData;
  const { computedKundli } = horoscope;
  const { items, primaryPhotoId } = photos;

  if (input.withPhotos && JSON.stringify(items).length > PHOTOS_MAX_CHARS - 1000) {
    return { kind: "too_large" };
  }

  const body = {
    version: input.version,
    baseVersion: input.baseVersion,
    bioData: {
      personalDetails,
      family,
      horoscope: {
        ...horoscope,
        computedKundli: {
          ...computedKundli,
          // Another device cannot finish a kundli this one is working out.
          status: computedKundli.status === "loading" ? "idle" : computedKundli.status,
          // Large, and nothing on the site reads it.
          result: computedKundli.result && { ...computedKundli.result, rawEngineResponse: null }
        }
      },
      template,
      headingLanguage,
      openingLine,
      currentStep,
      submittedAt
    },
    ...(input.withPhotos ? { photos: { items, primaryPhotoId } } : {})
  };

  try {
    const response = await api.put<{ draft: DraftVersion }>(path, body, {
      ...(input.withPhotos ? { timeout: PHOTO_UPLOAD_TIMEOUT_MS } : {})
    });
    return { kind: "saved", draft: response.data.draft };
  } catch (error) {
    const response = (error as { response?: { status?: number; data?: { draft?: DraftVersion | null } } }).response;
    if (response?.status === 409) return { kind: "conflict", draft: response.data?.draft ?? null };
    if (response?.status === 413) return { kind: "too_large" };
    throw error;
  }
}

/** Removes the draft, its photos and every share link. */
export async function deleteDraftApi() {
  await api.delete(path);
}
