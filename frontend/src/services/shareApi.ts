import type { BioDataState, SharePermissions, ShareRecord, ShareSource, ShareType } from "../store/bioDataSlice";
import { api, PHOTO_UPLOAD_TIMEOUT_MS } from "./api";
import { getContentKey } from "../utils/contentKey";
import { getPrimaryPhoto, getWholePhotoId } from "../utils/formHelpers";
import { normalizeShareRecord } from "../utils/sharePermissions";
import { shrinkPhotoDataUrlForShare } from "./uploadService";

export type ShareApiRecord = ShareRecord;

/** What a family opening the link gets. The sender's own notes are not for them. */
export type PublicShareRecord = Omit<ShareApiRecord, "recipient" | "label">;

export type PublicShareResponse = {
  share: PublicShareRecord;
  bioData: BioDataState;
};

export type PublicShareError = {
  status: number;
  code: "not_found" | "revoked" | "expired" | "unknown";
};

export type ShareAnalyticsSummary = {
  totals: {
    shares: number;
    active: number;
    revoked: number;
    expired: number;
    opens: number;
    uniqueVisitors: number;
    openedShares: number;
  };
  opensWindow: {
    last7Days: number;
    last30Days: number;
  };
  byType: Array<{
    shareType: ShareType;
    count: number;
    opens: number;
  }>;
  bySource: Array<{
    source: ShareSource;
    count: number;
    opens: number;
  }>;
  recentActivity: Array<{
    shareId: string;
    label: string;
    eventType: "share_created" | "share_opened" | "share_revoked" | "permissions_updated";
    occurredAt: string;
  }>;
  topShares: Array<{
    shareId: string;
    label: string;
    recipient: string;
    shareType: ShareType;
    openCount: number;
    lastOpenedAt: string | null;
    status: "active" | "revoked" | "expired";
  }>;
};

/**
 * Returns a copy of the biodata with its photos ready to share: the main photo
 * is the part the family chose, with its uncropped copy next to it for the gallery.
 * Whole photos are shrunk. The chosen part is small already, and is sent as it is.
 */
export async function prepareBioDataForShare(
  bioData: BioDataState,
  shrinkPhoto: (dataUrl: string) => Promise<string> = shrinkPhotoDataUrlForShare
): Promise<BioDataState> {
  const main = getPrimaryPhoto(bioData);
  const hasGallery = bioData.photos.items.length > 1;
  const items = await Promise.all(
    bioData.photos.items.flatMap(({ crop: _crop, croppedUrl, ...photo }) => {
      const shrink = async (id: string, url: string) => ({ ...photo, id, url: await shrinkPhoto(url) });
      if (photo.id !== main?.id || !croppedUrl) return [shrink(photo.id, photo.url)];
      const cropped = { ...photo, url: croppedUrl };
      return hasGallery ? [cropped, shrink(getWholePhotoId(photo.id), photo.url)] : [cropped];
    })
  );
  const { primaryPhotoId } = bioData.photos;

  return { ...bioData, photos: { items, primaryPhotoId, ...(hasGallery ? { gallery: true } : {}) } };
}

export async function createShareApi(input: {
  recipient: string;
  shareType: ShareType;
  label?: string;
  source?: ShareSource;
  expiryDate: string;
  permissions?: Partial<SharePermissions>;
  bioData: BioDataState;
}) {
  const bioData = await prepareBioDataForShare(input.bioData);
  const response = await api.post<{ share: ShareApiRecord }>("/api/rishte/shares", {
    ...input,
    contentKey: getContentKey(input.bioData),
    bioData,
  });
  return normalizeShareRecord(response.data.share);
}

/** Puts the biodata as it is now behind links already shared. Returns the ids that changed. */
export async function updateSharedBioDataApi(input: {
  shareIds: string[];
  /** Links that showed one photo, and that the family now lets show all of them. */
  allPhotosShareIds: string[];
  bioData: BioDataState;
}) {
  const bioData = await prepareBioDataForShare(input.bioData);
  const response = await api.post<{ updatedShareIds: string[] }>(
    "/api/rishte/shares/biodata",
    { ...input, contentKey: getContentKey(input.bioData), bioData },
    { timeout: PHOTO_UPLOAD_TIMEOUT_MS }
  );
  return response.data.updatedShareIds;
}

export async function listSharesApi() {
  const response = await api.get<{ shares: ShareApiRecord[] }>("/api/rishte/shares");
  return response.data.shares.map(normalizeShareRecord);
}

export async function listSharePresetsApi() {
  const response = await api.get<{ presets: Array<{ shareType: ShareType; permissions: SharePermissions }> }>("/api/rishte/shares/presets");
  return response.data.presets;
}

export async function fetchShareAnalyticsSummaryApi() {
  const response = await api.get<{ summary: ShareAnalyticsSummary }>("/api/rishte/shares/analytics/summary");
  return response.data.summary;
}

export async function updateSharePermissionsApi(shareId: string, permissions: SharePermissions) {
  const response = await api.patch<{ share: ShareApiRecord }>(`/api/rishte/shares/${shareId}/permissions`, {
    permissions,
  });
  return normalizeShareRecord(response.data.share);
}

export async function revokeShareApi(shareId: string) {
  const response = await api.patch<{ share: ShareApiRecord }>(`/api/rishte/shares/${shareId}/revoke`);
  return normalizeShareRecord(response.data.share);
}

export async function fetchPublicShareByToken(token: string): Promise<PublicShareResponse> {
  try {
    const response = await api.get<PublicShareResponse>(`/api/rishte/shares/${token}`);
    return {
      ...response.data,
      share: normalizeShareRecord(response.data.share),
    };
  } catch (error) {
    const status = typeof error === "object" && error && "response" in error
      ? Number((error as { response?: { status?: number } }).response?.status ?? 0)
      : 0;
    const code: PublicShareError["code"] =
      status === 404 ? "not_found" : status === 403 ? "revoked" : status === 410 ? "expired" : "unknown";
    throw { status, code } satisfies PublicShareError;
  }
}
