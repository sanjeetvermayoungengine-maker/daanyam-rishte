// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PublicHoroscopeCard } from "../../components/PublicHoroscopeCard";
import { TemplateViewModern } from "../../components/TemplateView_Modern";
import { TemplateViewPremium } from "../../components/TemplateView_Premium";
import { TemplateViewSplit } from "../../components/TemplateView_Split";
import { TemplateViewTraditional } from "../../components/TemplateView_Traditional";
import { getSharePresetPermissions } from "../../services/shareService";
import { store } from "../../store";
import { defaultBioDataState, resetBioData, type BioDataState, type Sibling } from "../../store/bioDataSlice";
import { resetOnboarding, setRole } from "../../store/onboardingSlice";
import { describeSiblings } from "../../utils/formHelpers";
import { describeWhatReceiverSees } from "../../utils/shareMessage";
import { getHoroscopeFieldsForAccess } from "../../utils/sharePermissions";
import { Step3Family } from "./Step3_Family";

beforeEach(() => {
  store.dispatch(resetBioData());
  store.dispatch(resetOnboarding());
});
afterEach(cleanup);

const templates = [
  ["traditional", TemplateViewTraditional],
  ["modern", TemplateViewModern],
  ["premium", TemplateViewPremium],
  ["split", TemplateViewSplit]
] as const;

const gotras = { gotra: "Kashyap", motherGotra: "Bharadwaj", dadiGotra: "Vashishtha", naniGotra: "Kaushik" };
const kundli = { status: "ready", error: null, result: { rashi: "Kanya" } } as never;
const sibling = (fields: Partial<Sibling>): Sibling => ({ id: "s", name: "", occupation: "", ...fields });

function biodata(horoscope: object, siblings: Sibling[] = []): BioDataState {
  return {
    ...defaultBioDataState,
    family: { ...defaultBioDataState.family, siblings },
    horoscope: { ...defaultBioDataState.horoscope, ...horoscope }
  };
}

function openFamilyStep() {
  render(
    <Provider store={store}>
      <MemoryRouter>
        <Step3Family />
      </MemoryRouter>
    </Provider>
  );
}

describe("gotras on the Family step", () => {
  it("saves all four beside the horoscope, not with the family details", () => {
    store.dispatch(setRole("self"));
    openFamilyStep();
    const type = (label: RegExp, value: string) =>
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    type(/^Your gotra/, "Kashyap");
    type(/^Mother's gotra/, "Bharadwaj");
    type(/^Dadi's gotra/, "Vashishtha");
    type(/^Nani's gotra/, "Kaushik");

    const { horoscope, family } = store.getState().bioData;
    expect(horoscope).toMatchObject(gotras);
    expect(JSON.stringify(family)).not.toMatch(/gotra/i);
  });

  it("says the relatives are the child's when a parent fills it in", () => {
    store.dispatch(setRole("parent"));
    openFamilyStep();
    expect(screen.getByLabelText(/^Your child's gotra/)).toBeTruthy();
    expect(screen.getByText(/your child's relatives, not yours/)).toBeTruthy();
    expect(screen.getByText("Your child's mother's mother, by birth")).toBeTruthy();
  });

  it("does not guess whose gotra it is when that is not known", () => {
    openFamilyStep();
    expect(screen.queryByText(/\byour\b.*(gotra|birth)/i)).toBeNull();
    expect(screen.getByText("Mother's mother, by birth")).toBeTruthy();
  });

  it("remembers who the biodata is for after a reload", async () => {
    store.dispatch(setRole("self"));
    store.dispatch(setRole("parent"));
    vi.resetModules();
    const { store: reloaded } = await import("../../store");
    expect(reloaded.getState().onboarding.role).toBe("parent");
  });
});

describe("gotras on the biodata", () => {
  it.each(["summary", "detailed"] as const)("sit together at %s access, without the empty ones", (access) => {
    const labels = getHoroscopeFieldsForAccess(biodata({ ...gotras, dadiGotra: "" }).horoscope, access).map((f) => f.label);
    expect(labels).toEqual(["Gotra", "Mother's Gotra", "Nani's Gotra"]);
    expect(getHoroscopeFieldsForAccess(biodata(gotras).horoscope, "none")).toEqual([]);
  });

  it.each(templates)("show on the %s template, and are absent when not filled in", (_name, Template) => {
    const { container, rerender } = render(<Template bioData={biodata(gotras)} />);
    Object.values(gotras).forEach((value) => expect(container.textContent).toContain(value));
    rerender(<Template bioData={biodata({ gotra: "Kashyap", motherGotra: undefined, dadiGotra: undefined, naniGotra: undefined })} />);
    expect(container.textContent).not.toMatch(/Mother's Gotra|Dadi|Nani/);
  });

  it("show on a horoscope-only link", () => {
    render(
      <Provider store={store}>
        <PublicHoroscopeCard horoscope={biodata(gotras).horoscope} accessLevel="detailed" />
      </Provider>
    );
    expect(screen.getByText("Nani's Gotra")).toBeTruthy();
  });

  it("are named in the line that says what the other family will see", () => {
    const line = (shareType: "family" | "broker" | "prospect", horoscope: object) =>
      describeWhatReceiverSees(getSharePresetPermissions(shareType), 0, biodata(horoscope).horoscope);
    expect(line("family", gotras)).toContain("; family gotras.");
    expect(line("family", { ...gotras, computedKundli: kundli })).toContain("birth time and place; family gotras.");
    expect(line("broker", { ...gotras, computedKundli: kundli })).toContain("horoscope summary; family gotras.");
    expect(line("family", { gotra: "Kashyap", computedKundli: kundli })).toContain("; gotra.");
    expect(line("prospect", { ...gotras, computedKundli: kundli })).not.toContain("gotra");
  });
});

describe("siblings", () => {
  it("start with nothing chosen, and a second tap clears a choice", () => {
    openFamilyStep();
    const button = (name: string) => screen.getByRole("button", { name });
    ["Brother", "Sister", "Married", "Not married"].forEach((name) =>
      expect(button(name).getAttribute("aria-pressed")).toBe("false")
    );

    fireEvent.click(button("Sister"));
    fireEvent.click(button("Married"));
    expect(store.getState().bioData.family.siblings[0]).toMatchObject({ relation: "sister", maritalStatus: "married" });
    expect(within(screen.getByRole("group", { name: /brother or sister/ })).getAllByRole("button")).toHaveLength(2);

    fireEvent.click(button("Married"));
    expect(store.getState().bioData.family.siblings[0]).toMatchObject({ relation: "sister", maritalStatus: "" });
  });

  it("read naturally, with or without a name, and never state what was not said", () => {
    expect(
      describeSiblings([
        sibling({ name: "Aman", relation: "brother", occupation: "consultant", maritalStatus: "married" }),
        sibling({ relation: "sister", maritalStatus: "married" }),
        sibling({ maritalStatus: "not_married" }),
        sibling({}),
        sibling({ name: "Ravi", occupation: "Doctor" })
      ])
    ).toBe("Aman, brother, consultant, married · Sister, married · Not married · Ravi, Doctor");
    expect(describeSiblings([sibling({})])).toBe("");
  });

  it.each(templates)("show on the %s template without a name", (_name, Template) => {
    const { container, rerender } = render(
      <Template bioData={biodata({}, [sibling({ relation: "sister", maritalStatus: "married" })])} />
    );
    expect(container.textContent).toContain("Sister, married");
    rerender(<Template bioData={biodata({}, [sibling({})])} />);
    expect(container.textContent).not.toContain("Siblings");
  });
});
