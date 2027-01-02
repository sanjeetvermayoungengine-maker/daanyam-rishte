import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { TextLanguage } from "../i18n/text";

/** Daanyam's API refuses a design it does not know (daanyam-webapp, lib/rishte/types.ts): add it there first. */
export type TemplateId =
  | "traditional"
  | "modern"
  | "premium"
  | "split"
  | "toran"
  | "blockprint"
  | "photo"
  | "register"
  | "jaali"
  | "zari";
export type OpeningLineId = "ganesh" | "bismillah" | "ikonkar" | "jinendra";
export type MarsDosha = "" | "yes" | "no" | "unknown";
export type KundliComputationStatus = "idle" | "loading" | "ready" | "error";

export interface ResolvedBirthPlace {
  displayName: string;
  latitude: number;
  longitude: number;
  country: string;
  region: string | null;
  state: string | null;
  confidence: number | null;
}

export interface PersonalDetails {
  fullName: string;
  dob: string;
  phone: string;
  email: string;
  religion: string;
  caste: string;
  height: string;
  profession: string;
  education: string;
  income: string;
  /* Optional, and missing on biodatas shared before we asked for them. */
  /** Follows the same show or hide choice as `phone`. */
  secondPhone?: string;
  /** The home address. Follows the same show or hide choice as `phone`. */
  address?: string;
  /** Empty until the family picks one; we never assume it. */
  maritalStatus?: "" | "never_married" | "divorced" | "widowed";
  degree?: string;
  /** The family's own words, only when income is "Other". */
  incomeDetails?: string;
  lookingFor?: string;
  /** The family's own lines, such as "Weight: 55 kg". */
  otherDetails?: string;
}

export interface BioPhoto {
  id: string;
  url: string;
  name: string;
  uploadedAt: string;
  /** Where the 3:4 frame sits on the uncropped photo. Missing on drafts from before cropping. */
  crop?: PhotoCrop;
  /** What is inside the frame, for the biodata. `url` always stays the uncropped photo. */
  croppedUrl?: string;
}

/** Percentages of the uncropped photo, so they hold at any size. */
export interface PhotoCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PhotosState {
  items: BioPhoto[];
  primaryPhotoId: string | null;
  /** Only on a shared biodata: the family was told that everyone with the link sees all these photos. */
  gallery?: boolean;
}

/** Drafts from before the gallery may hold up to six. They keep them until the family chooses. */
export const MAX_PHOTOS = 4;

export interface Sibling {
  id: string;
  name: string;
  occupation: string;
  /** Empty or missing until the family picks one; we never assume either. */
  relation?: "" | "brother" | "sister";
  maritalStatus?: "" | "married" | "not_married";
}

export interface FamilyDetails {
  fatherName: string;
  motherName: string;
  fatherOccupation: string;
  motherOccupation: string;
  siblings: Sibling[];
  familyType: "" | "Joint" | "Nuclear";
  location: string;
}

export interface ComputedKundliResult {
  rashi: string;
  nakshatra: string;
  pada: number | null;
  lagna: string;
  dashaSummary: string | null;
  generatedAt: string;
  source: "astro_engine";
  engine: {
    apiVersion: string | null;
    engineSemanticVersion: string | null;
    schemaVersion: string | null;
    ayanamsa: string | null;
    houseSystem: string | null;
  };
  rawEngineResponse: unknown;
}

export interface HoroscopeDetails {
  dob: string;
  birthTime: string;
  birthPlace: string;
  selectedBirthPlaceLabel: string;
  birthLatitude: string;
  birthLongitude: string;
  birthTimezone: string;
  birthLocation: ResolvedBirthPlace | null;
  gotra: string;
  /**
   * By birth. Kept here and not in family, so they follow the horoscope setting
   * on a shared link. Missing on links shared before we asked for them.
   */
  motherGotra?: string;
  dadiGotra?: string;
  naniGotra?: string;
  marsDosha: MarsDosha;
  computedKundli: {
    status: KundliComputationStatus;
    error: string | null;
    result: ComputedKundliResult | null;
  };
}

export interface SharePermissions {
  viewBasic: boolean;
  viewPhotos: boolean;
  viewHoroscopeSummary: boolean;
  viewHoroscopeBirthDetails: boolean;
  viewHoroscopeDasha: boolean;
  viewDetailedKundli: boolean;
  viewContact: boolean;
  viewHoroscope?: boolean;
}

export type ShareType = "family" | "prospect" | "broker" | "private" | "horoscope_only";
export type ShareSource = "preview_page" | "share_dashboard" | "direct_flow";

export interface ShareRecord {
  id: string;
  token: string;
  recipient: string;
  shareType: ShareType;
  label: string | null;
  source: ShareSource;
  permissions: SharePermissions;
  expiryDate: string;
  createdAt: string;
  lastAccessed: string | null;
  openCount: number;
  firstOpenedAt: string | null;
  lastOpenedAt: string | null;
  status: "active" | "revoked";
  /** Which biodata is behind the link. Null on links from before we kept it. */
  contentKey?: string | null;
  /** Everyone with the link can see all its photos. */
  showsGallery?: boolean;
}

export interface BioDataState {
  personalDetails: PersonalDetails;
  photos: PhotosState;
  family: FamilyDetails;
  horoscope: HoroscopeDetails;
  template: TemplateId;
  /** The language of the biodata's own headings, whatever the form is in. Missing means English. */
  headingLanguage?: TextLanguage;
  /** Printed above the biodata. Missing means none: the family picks it, and we never guess it from religion. */
  openingLine?: OpeningLineId;
  currentStep: number;
  shares: ShareRecord[];
  submittedAt: string | null;
  isLoading: boolean;
  error: string | null;
}

const defaultPersonalDetails: PersonalDetails = {
  fullName: "",
  dob: "",
  phone: "",
  email: "",
  religion: "",
  caste: "",
  height: "",
  profession: "",
  education: "",
  income: "",
  secondPhone: "",
  address: "",
  maritalStatus: "",
  degree: "",
  incomeDetails: "",
  lookingFor: "",
  otherDetails: ""
};

const defaultFamily: FamilyDetails = {
  fatherName: "",
  motherName: "",
  fatherOccupation: "",
  motherOccupation: "",
  siblings: [{ id: "sibling-1", name: "", occupation: "" }],
  familyType: "",
  location: ""
};

const defaultHoroscope: HoroscopeDetails = {
  dob: "",
  birthTime: "",
  birthPlace: "",
  selectedBirthPlaceLabel: "",
  birthLatitude: "",
  birthLongitude: "",
  birthTimezone: "Asia/Kolkata",
  birthLocation: null,
  gotra: "",
  motherGotra: "",
  dadiGotra: "",
  naniGotra: "",
  marsDosha: "",
  computedKundli: {
    status: "idle",
    error: null,
    result: null
  }
};

export const defaultBioDataState: BioDataState = {
  personalDetails: defaultPersonalDetails,
  photos: {
    items: [],
    primaryPhotoId: null
  },
  family: defaultFamily,
  horoscope: defaultHoroscope,
  template: "traditional",
  currentStep: 1,
  shares: [],
  submittedAt: null,
  isLoading: false,
  error: null
};

const makeId = (prefix: string) => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
};

const horoscopeComputationInputKeys: Array<keyof HoroscopeDetails> = [
  "dob",
  "birthTime",
  "birthPlace",
  "selectedBirthPlaceLabel",
  "birthLatitude",
  "birthLongitude",
  "birthTimezone",
  "birthLocation"
];

const bioDataSlice = createSlice({
  name: "bioData",
  initialState: defaultBioDataState,
  reducers: {
    updatePersonalDetails(state, action: PayloadAction<Partial<PersonalDetails>>) {
      const previousDob = state.personalDetails.dob;

      state.personalDetails = {
        ...state.personalDetails,
        ...action.payload
      };
      // Words that are no longer shown must not travel along inside a link.
      if (action.payload.income !== undefined && action.payload.income !== "Other") {
        state.personalDetails.incomeDetails = "";
      }

      // Keep the kundli birth date in step with the personal date of birth
      // until the user sets a different one on the horoscope step. A native
      // date input fires onChange while the year is half typed ("0002-09-24"),
      // so copying only once froze that partial year into the kundli.
      const nextDob = action.payload.dob;
      if (
        nextDob !== undefined &&
        nextDob !== state.horoscope.dob &&
        (!state.horoscope.dob || state.horoscope.dob === previousDob)
      ) {
        state.horoscope.dob = nextDob;
        state.horoscope.computedKundli = {
          status: "idle",
          error: null,
          result: null
        };
      }
    },
    updatePhotos(state, action: PayloadAction<PhotosState>) {
      state.photos = action.payload;
    },
    addPhoto(state, action: PayloadAction<BioPhoto>) {
      if (state.photos.items.length >= MAX_PHOTOS) {
        return;
      }
      state.photos.items.push(action.payload);
      state.photos.primaryPhotoId = state.photos.primaryPhotoId ?? action.payload.id;
    },
    removePhoto(state, action: PayloadAction<string>) {
      state.photos.items = state.photos.items.filter((photo) => photo.id !== action.payload);

      if (state.photos.primaryPhotoId === action.payload) {
        state.photos.primaryPhotoId = state.photos.items[0]?.id ?? null;
      }
    },
    setPrimaryPhoto(state, action: PayloadAction<string>) {
      if (state.photos.items.some((photo) => photo.id === action.payload)) {
        state.photos.primaryPhotoId = action.payload;
      }
    },
    setPhotoCrop(state, action: PayloadAction<{ id: string; crop: PhotoCrop; croppedUrl: string }>) {
      const { id, crop, croppedUrl } = action.payload;
      const photo = state.photos.items.find((item) => item.id === id);
      if (photo) {
        photo.crop = crop;
        photo.croppedUrl = croppedUrl;
      }
    },
    /** Swaps in smaller copies. A photo removed in the meantime stays removed. */
    replacePhotoUrls(state, action: PayloadAction<Array<Pick<BioPhoto, "id" | "url">>>) {
      action.payload.forEach(({ id, url }) => {
        const photo = state.photos.items.find((item) => item.id === id);
        if (photo) {
          photo.url = url;
        }
      });
    },
    updateFamily(state, action: PayloadAction<Partial<Omit<FamilyDetails, "siblings">>>) {
      state.family = {
        ...state.family,
        ...action.payload
      };
    },
    addSibling: {
      reducer(state, action: PayloadAction<Sibling>) {
        state.family.siblings.push(action.payload);
      },
      prepare() {
        return {
          payload: {
            id: makeId("sibling"),
            name: "",
            occupation: ""
          }
        };
      }
    },
    updateSibling(state, action: PayloadAction<{ id: string; updates: Partial<Omit<Sibling, "id">> }>) {
      const sibling = state.family.siblings.find((item) => item.id === action.payload.id);

      if (sibling) {
        Object.assign(sibling, action.payload.updates);
      }
    },
    /** Brothers and sisters read from a pasted biodata, in place of the ones here. */
    setSiblings: {
      reducer(state, action: PayloadAction<Sibling[]>) {
        state.family.siblings = action.payload;
      },
      prepare(siblings: Array<Omit<Sibling, "id">>) {
        return { payload: siblings.map((sibling) => ({ ...sibling, id: makeId("sibling") })) };
      }
    },
    removeSibling(state, action: PayloadAction<string>) {
      state.family.siblings = state.family.siblings.filter((sibling) => sibling.id !== action.payload);

      if (state.family.siblings.length === 0) {
        state.family.siblings.push({ id: makeId("sibling"), name: "", occupation: "" });
      }
    },
    updateHoroscope(state, action: PayloadAction<Partial<HoroscopeDetails>>) {
      const shouldResetComputed = horoscopeComputationInputKeys.some((key) => {
        if (!(key in action.payload)) {
          return false;
        }

        return action.payload[key] !== state.horoscope[key];
      });

      state.horoscope = {
        ...state.horoscope,
        ...action.payload
      };

      if (shouldResetComputed) {
        state.horoscope.computedKundli = {
          status: "idle",
          error: null,
          result: null
        };
      }
    },
    setHoroscopeComputationLoading(state) {
      state.horoscope.computedKundli = {
        status: "loading",
        error: null,
        result: state.horoscope.computedKundli.result
      };
    },
    setHoroscopeComputationSuccess(state, action: PayloadAction<ComputedKundliResult>) {
      state.horoscope.computedKundli = {
        status: "ready",
        error: null,
        result: action.payload
      };
    },
    setHoroscopeComputationError(state, action: PayloadAction<string>) {
      state.horoscope.computedKundli = {
        status: "error",
        error: action.payload,
        result: null
      };
    },
    setTemplate(state, action: PayloadAction<TemplateId>) {
      state.template = action.payload;
    },
    setHeadingLanguage(state, action: PayloadAction<TextLanguage>) {
      state.headingLanguage = action.payload;
    },
    setOpeningLine(state, action: PayloadAction<OpeningLineId | undefined>) {
      state.openingLine = action.payload;
    },
    setCurrentStep(state, action: PayloadAction<number>) {
      state.currentStep = action.payload;
    },
    submitBioData(state, action: PayloadAction<string>) {
      state.submittedAt = action.payload;
      state.currentStep = 6;
      state.error = null;
    },
    setLoading(state, action: PayloadAction<boolean>) {
      state.isLoading = action.payload;
    },
    setError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
    },
    createShare: {
      reducer(state, action: PayloadAction<ShareRecord>) {
        state.shares.unshift(action.payload);
      },
      prepare(input: Omit<ShareRecord, "id" | "token" | "createdAt" | "lastAccessed" | "status">) {
        const id = makeId("share");

        return {
          payload: {
            ...input,
            id,
            token: "",
            createdAt: new Date().toISOString(),
            lastAccessed: null,
            openCount: 0,
            firstOpenedAt: null,
            lastOpenedAt: null,
            status: "active" as const
          }
        };
      }
    },
    updateSharePermissions(state, action: PayloadAction<{ id: string; permissions: SharePermissions }>) {
      const share = state.shares.find((item) => item.id === action.payload.id);

      if (share) {
        share.permissions = action.payload.permissions;
      }
    },
    revokeShare(state, action: PayloadAction<string>) {
      const share = state.shares.find((item) => item.id === action.payload);

      if (share) {
        share.status = "revoked";
      }
    },
    markShareAccessed(state, action: PayloadAction<string>) {
      const share = state.shares.find((item) => item.token === action.payload);

      if (share) {
        share.lastAccessed = new Date().toISOString();
      }
    },
    replaceBioData(_state, action: PayloadAction<BioDataState>) {
      return action.payload;
    },
    resetForm() {
      return defaultBioDataState;
    },
    resetBioData() {
      return defaultBioDataState;
    }
  }
});

export const {
  addPhoto,
  addSibling,
  createShare,
  markShareAccessed,
  removePhoto,
  removeSibling,
  replaceBioData,
  replacePhotoUrls,
  resetBioData,
  resetForm,
  revokeShare,
  setHeadingLanguage,
  setOpeningLine,
  setCurrentStep,
  setError,
  setHoroscopeComputationError,
  setHoroscopeComputationLoading,
  setHoroscopeComputationSuccess,
  setLoading,
  setPhotoCrop,
  setPrimaryPhoto,
  setSiblings,
  setTemplate,
  submitBioData,
  updateFamily,
  updateHoroscope,
  updatePersonalDetails,
  updatePhotos,
  updateSharePermissions,
  updateSibling
} = bioDataSlice.actions;

export const bioDataReducer = bioDataSlice.reducer;
