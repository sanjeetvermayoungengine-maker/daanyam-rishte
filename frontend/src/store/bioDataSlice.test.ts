import { describe, expect, it } from "vitest";
import {
  addPhoto,
  bioDataReducer,
  defaultBioDataState,
  resetBioData,
  updateHoroscope,
  updatePersonalDetails,
  type BioPhoto,
} from "./bioDataSlice";

describe("bioDataSlice horoscope birthplace state", () => {
  it("stores the selected normalized birthplace and resets computed kundli", () => {
    const initialState = {
      ...defaultBioDataState,
      horoscope: {
        ...defaultBioDataState.horoscope,
        birthPlace: "Delhi",
        computedKundli: {
          status: "ready" as const,
          error: null,
          result: {
            rashi: "Mithun",
            nakshatra: "Rohini",
            pada: 1,
            lagna: "Kark",
            dashaSummary: "Maha: mercury",
            generatedAt: "2026-01-01T00:00:00.000Z",
            source: "astro_engine" as const,
            engine: {
              apiVersion: "0.1.0",
              engineSemanticVersion: "0.17.0",
              schemaVersion: "chart_sidereal_v1",
              ayanamsa: "lahiri",
              houseSystem: "whole_sign"
            },
            rawEngineResponse: {}
          }
        }
      }
    };

    const nextState = bioDataReducer(initialState, updateHoroscope({
      selectedBirthPlaceLabel: "Delhi, India",
      birthLatitude: "28.6139",
      birthLongitude: "77.209",
      birthLocation: {
        displayName: "Delhi, India",
        latitude: 28.6139,
        longitude: 77.209,
        country: "India",
        region: "Central Delhi",
        state: "Delhi",
        confidence: 0.92
      }
    }));

    expect(nextState.horoscope.selectedBirthPlaceLabel).toBe("Delhi, India");
    expect(nextState.horoscope.birthLatitude).toBe("28.6139");
    expect(nextState.horoscope.birthLongitude).toBe("77.209");
    expect(nextState.horoscope.birthLocation?.country).toBe("India");
    expect(nextState.horoscope.computedKundli).toEqual({
      status: "idle",
      error: null,
      result: null
    });
  });
});

describe("bioDataSlice resetBioData", () => {
  it("restores the default biodata draft", () => {
    const dirtyState = {
      ...defaultBioDataState,
      personalDetails: {
        ...defaultBioDataState.personalDetails,
        fullName: "Someone Else",
      },
    };

    expect(bioDataReducer(dirtyState, resetBioData())).toEqual(defaultBioDataState);
  });
});

describe("bioDataSlice photo cap", () => {
  const samplePhoto = (id: string): BioPhoto => ({
    id,
    url: `data:image/jpeg;base64,${id}`,
    name: `${id}.jpg`,
    uploadedAt: "2026-01-01T00:00:00.000Z",
  });

  it("does not add more than six photos", () => {
    const initialState = {
      ...defaultBioDataState,
      photos: {
        items: Array.from({ length: 6 }, (_, index) => samplePhoto(`photo-${index}`)),
        primaryPhotoId: "photo-0",
      },
    };

    const nextState = bioDataReducer(initialState, addPhoto(samplePhoto("photo-6")));
    expect(nextState.photos.items).toHaveLength(6);
  });
});

describe("bioDataSlice date of birth sync", () => {
  it("keeps the kundli birth date in step while the year is typed digit by digit", () => {
    let state = defaultBioDataState;
    for (const dob of ["0002-09-24", "0020-09-24", "0200-09-24", "2000-09-24"]) {
      state = bioDataReducer(state, updatePersonalDetails({ dob }));
    }

    expect(state.personalDetails.dob).toBe("2000-09-24");
    expect(state.horoscope.dob).toBe("2000-09-24");
  });

  it("does not overwrite a birth date set on the horoscope step", () => {
    let state = bioDataReducer(defaultBioDataState, updatePersonalDetails({ dob: "2000-09-24" }));
    state = bioDataReducer(state, updateHoroscope({ dob: "2000-09-25" }));
    state = bioDataReducer(state, updatePersonalDetails({ dob: "2000-09-23" }));

    expect(state.horoscope.dob).toBe("2000-09-25");
  });
});
