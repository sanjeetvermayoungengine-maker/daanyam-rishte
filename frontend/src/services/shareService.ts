import type { PersonalDetails, SharePermissions, ShareRecord, ShareSource, ShareType } from "../store/bioDataSlice";
import { normalizeSharePermissions } from "../utils/sharePermissions";
import { english, type TextKey, type Translate } from "../i18n/text";

const sharePresetMap: Record<ShareType, SharePermissions> = {
  family: {
    viewBasic: true,
    viewPhotos: true,
    viewHoroscopeSummary: true,
    viewHoroscopeBirthDetails: true,
    viewHoroscopeDasha: true,
    viewDetailedKundli: true,
    viewContact: false
  },
  prospect: {
    viewBasic: true,
    viewPhotos: true,
    viewHoroscopeSummary: false,
    viewHoroscopeBirthDetails: false,
    viewHoroscopeDasha: false,
    viewDetailedKundli: false,
    viewContact: false
  },
  broker: {
    viewBasic: true,
    viewPhotos: true,
    viewHoroscopeSummary: true,
    viewHoroscopeBirthDetails: false,
    viewHoroscopeDasha: false,
    viewDetailedKundli: false,
    viewContact: false
  },
  private: {
    viewBasic: true,
    viewPhotos: false,
    viewHoroscopeSummary: false,
    viewHoroscopeBirthDetails: false,
    viewHoroscopeDasha: false,
    viewDetailedKundli: false,
    viewContact: false
  },
  horoscope_only: {
    viewBasic: false,
    viewPhotos: false,
    viewHoroscopeSummary: true,
    viewHoroscopeBirthDetails: true,
    viewHoroscopeDasha: true,
    viewDetailedKundli: true,
    viewContact: false
  }
};

const defaultExpiryDays: Record<ShareType, number> = {
  family: 45,
  prospect: 30,
  broker: 21,
  private: 14,
  horoscope_only: 10
};

/** What a family sees for each saved share type. The first three can be chosen for a new link. */
const shareAmountLabels: Record<ShareType, TextKey> = {
  family: "Everything except phone and email",
  broker: "Biodata, with only a short horoscope",
  horoscope_only: "Only the kundli",
  prospect: "Biodata, without the horoscope",
  private: "Biodata, without photos or horoscope"
};

export const shareAmountOptions = (["family", "broker", "horoscope_only"] as const).map((shareType) => ({
  shareType,
  label: shareAmountLabels[shareType],
  days: defaultExpiryDays[shareType]
}));

export type ShareAmount = ShareType | "custom";

/**
 * How much a link really shows. The saved type is only where it started: the
 * switches may have been changed since. Phone and email are a separate choice.
 */
export function getShareAmount(permissions: SharePermissions): ShareAmount {
  const actual = normalizeSharePermissions(permissions);
  const match = (Object.keys(sharePresetMap) as ShareType[]).find((shareType) => {
    const preset = getSharePresetPermissions(shareType);
    return (Object.keys(preset) as Array<keyof SharePermissions>).every(
      (key) => key === "viewContact" || preset[key] === actual[key]
    );
  });
  return match ?? "custom";
}

/** What the contact switch covers. Email and address are optional, so do not name them when there is none. */
export type ContactName = "phone and email" | "phone number" | "phone, email and address" | "phone and address";

export function getContactName({ email, address = "" }: Pick<PersonalDetails, "email" | "address">): ContactName {
  if (address.trim()) return email.trim() ? "phone, email and address" : "phone and address";
  return email.trim() ? "phone and email" : "phone number";
}

export function describeShareAmount(
  amount: ShareAmount,
  viewContact = false,
  contactName: ContactName = "phone and email",
  t: Translate = english
) {
  if (amount === "custom") return t("Your own choice");
  if (amount !== "family") return t(shareAmountLabels[amount]);
  return t(viewContact ? "Everything, with {contact}" : "Everything except {contact}", { contact: t(contactName) });
}

export const defaultShareType: ShareType = "family";

export const defaultSharePermissions: SharePermissions = normalizeSharePermissions(sharePresetMap[defaultShareType]);

export function getSharePresetPermissions(shareType: ShareType): SharePermissions {
  return normalizeSharePermissions(sharePresetMap[shareType]);
}

export function getPresetExpiryDate(shareType: ShareType, baseDate = new Date()) {
  const nextDate = new Date(baseDate);
  nextDate.setDate(nextDate.getDate() + defaultExpiryDays[shareType]);
  return nextDate.toISOString().slice(0, 10);
}

/**
 * An active link that shows an older biodata. Links from before we kept a key
 * count once the family has changed something after making them.
 */
export function isShareOutdated(
  share: ShareRecord,
  contentKey: string,
  changedAt: string | null,
  currentDate = new Date()
) {
  if (getShareStatus(share, currentDate) !== "active") return false;
  if (share.contentKey) return share.contentKey !== contentKey;
  return changedAt !== null && Date.parse(changedAt) > Date.parse(share.createdAt);
}

export type ShareStatusFilter = "all" | "active" | "revoked" | "expired";
export type ShareAmountFilter = "all" | ShareAmount;

export const shareStatusLabels = {
  active: "Active",
  revoked: "Revoked",
  expired: "Expired"
} satisfies Record<string, TextKey>;

export function getShareStatus(share: Pick<ShareRecord, "status" | "expiryDate">, currentDate = new Date()): "active" | "revoked" | "expired" {
  if (share.status === "revoked") {
    return "revoked";
  }

  const today = currentDate.toISOString().slice(0, 10);
  if (share.expiryDate < today) {
    return "expired";
  }

  return "active";
}

export function filterShares(
  shares: ShareRecord[],
  statusFilter: ShareStatusFilter,
  amountFilter: ShareAmountFilter,
  currentDate = new Date()
) {
  return shares.filter((share) => {
    if (statusFilter !== "all" && getShareStatus(share, currentDate) !== statusFilter) {
      return false;
    }

    if (amountFilter !== "all" && getShareAmount(share.permissions) !== amountFilter) {
      return false;
    }

    return true;
  });
}

export type ShareDraftPrefill = {
  recipient: string;
  shareType: ShareType;
  label: string;
  expiryDate: string;
  permissions: SharePermissions;
};

export function createShareDraftFromRecord(share: ShareRecord): ShareDraftPrefill {
  return {
    recipient: share.recipient,
    shareType: share.shareType,
    label: share.label ?? "",
    expiryDate: share.expiryDate,
    permissions: normalizeSharePermissions(share.permissions),
  };
}

export function summarizeShareSource(source: ShareSource): TextKey {
  if (source === "preview_page") {
    return "Preview";
  }
  if (source === "share_dashboard") {
    return "Dashboard";
  }
  return "Direct";
}
