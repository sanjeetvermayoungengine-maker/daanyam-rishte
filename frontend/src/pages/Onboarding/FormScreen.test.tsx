// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { store } from "../../store";
import {
  resetBioData,
  updateFamily,
  updateHoroscope,
  updatePersonalDetails,
} from "../../store/bioDataSlice";
import { FormScreen } from "./FormScreen";

beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn());
  store.dispatch(resetBioData());
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const renderForm = () =>
  render(
    <Provider store={store}>
      <FormScreen />
    </Provider>
  );
const openTab = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const input = (placeholder: string) => screen.getByPlaceholderText(placeholder) as HTMLInputElement;
const type = (placeholder: string, value: string) =>
  fireEvent.change(input(placeholder), { target: { value } });

const NAME = "e.g. Priya Sharma";
const CITY = "e.g. Mumbai, Maharashtra";
const FATHER = "e.g. Rakesh Sharma";
const MOTHER = "e.g. Sunita Sharma";
const COMMUNITY = "e.g. Brahmin (Saraswat)";
const GOTRA = "e.g. Kashyap";

describe("Onboarding form", () => {
  it("keeps values across tabs and saves all three tabs to the store", () => {
    const { container } = renderForm();
    type(NAME, "Test Person");
    fireEvent.change(container.querySelector('input[type="date"]')!, { target: { value: "1996-02-03" } });
    type(CITY, "Nashik");
    openTab("Family");
    type(FATHER, "Test Father");
    type(MOTHER, "Test Mother");
    openTab("Lineage");
    type(COMMUNITY, "Test Community");
    type(GOTRA, "Bharadwaj");

    openTab("Personal");
    expect(input(CITY).value).toBe("Nashik");
    openTab("Family");
    expect(input(FATHER).value).toBe("Test Father");
    expect(input(MOTHER).value).toBe("Test Mother");
    openTab("Lineage");
    expect(input(COMMUNITY).value).toBe("Test Community");
    expect(input(GOTRA).value).toBe("Bharadwaj");

    fireEvent.click(screen.getByRole("button", { name: "Save Biodata" }));

    const { bioData, onboarding } = store.getState();
    expect(bioData.personalDetails).toMatchObject({
      fullName: "Test Person",
      dob: "1996-02-03",
      caste: "Test Community",
    });
    expect(bioData.family).toMatchObject({
      location: "Nashik",
      fatherName: "Test Father",
      motherName: "Test Mother",
    });
    expect(bioData.horoscope).toMatchObject({ gotra: "Bharadwaj", dob: "1996-02-03" });
    expect(onboarding.currentStep).toBe("done");
  });

  it("starts from saved values and does not wipe them, or other fields, on save", () => {
    store.dispatch(updatePersonalDetails({ fullName: "Test Person", dob: "1996-02-03", caste: "Saved Community", religion: "Jain" }));
    store.dispatch(updateFamily({ location: "Pune", fatherName: "Saved Father", motherName: "Saved Mother", familyType: "Joint" }));
    store.dispatch(updateHoroscope({ gotra: "Kashyap", birthPlace: "Nagpur" }));
    const before = store.getState().bioData;

    renderForm();
    expect(input(CITY).value).toBe("Pune");
    openTab("Family");
    expect(input(FATHER).value).toBe("Saved Father");
    expect(input(MOTHER).value).toBe("Saved Mother");
    openTab("Lineage");
    expect(input(COMMUNITY).value).toBe("Saved Community");
    expect(input(GOTRA).value).toBe("Kashyap");

    fireEvent.click(screen.getByRole("button", { name: "Save Biodata" }));
    expect(store.getState().bioData).toEqual(before);
  });
});
