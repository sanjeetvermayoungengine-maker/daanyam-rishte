// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TemplateViewModern } from "../components/TemplateView_Modern";
import { TemplateViewPremium } from "../components/TemplateView_Premium";
import { TemplateViewSplit } from "../components/TemplateView_Split";
import { TemplateViewTraditional } from "../components/TemplateView_Traditional";
import { getPdfContent } from "../pdf/pdfContent";
import { getContactName, getSharePresetPermissions } from "../services/shareService";
import { defaultBioDataState, type BioDataState } from "../store/bioDataSlice";
import { buildBiodataMessage } from "./biodataMessage";
import { getContentKey } from "./contentKey";
import { readBiodata } from "./readBiodata";

const address = "12 Example Road, Jaipur 302006";
const bioData: BioDataState = {
  ...defaultBioDataState,
  personalDetails: { ...defaultBioDataState.personalDetails, fullName: "Asha Example", phone: "9000000001", address }
};
const permissions = getSharePresetPermissions("family");

afterEach(cleanup);

describe("the home address", () => {
  it.each([TemplateViewTraditional, TemplateViewModern, TemplateViewPremium, TemplateViewSplit])(
    "is on a design only when contact details may be shown",
    (Design) => {
      const { rerender } = render(<Design bioData={bioData} />);
      expect(screen.queryByText(address)).toBeNull();
      rerender(<Design bioData={bioData} showContact />);
      expect(screen.getByText(address)).toBeTruthy();
    }
  );

  it("is in the PDF only with the phone number, and never on one with only the kundli", () => {
    expect(JSON.stringify(getPdfContent(bioData, permissions))).not.toContain(address);
    const shown = getPdfContent(bioData, { ...permissions, viewContact: true });
    expect(shown.contact?.fields.find(({ id }) => id === "address")?.value).toBe(address);
    expect(buildBiodataMessage(shown)).toContain(`Residential address: ${address}`);
  });

  it("is named on the switch that shows it", () => {
    expect(getContactName({ email: "", address })).toBe("phone and address");
    expect(getContactName({ email: "a@example.com", address })).toBe("phone, email and address");
    expect(getContactName({ email: "" })).toBe("phone number");
  });

  it("makes older links look out of date only once it is filled in", () => {
    const { address: _none, ...older } = defaultBioDataState.personalDetails;
    expect(getContentKey({ ...defaultBioDataState, personalDetails: older })).toBe(getContentKey(defaultBioDataState));
    expect(getContentKey(bioData)).not.toBe(getContentKey({ ...bioData, personalDetails: { ...bioData.personalDetails, address: "" } }));
  });

  it("is read from a pasted biodata when it has a number, and a city stays the city", () => {
    const read = (text: string) => Object.fromEntries(readBiodata(text).fields.map(({ key, options }) => [key, options[0]]));
    expect(read(`Name: Asha Example\nAddress: ${address}`)).toMatchObject({ address });
    expect(read("Name: Asha Example\nAddress: Jaipur")).toMatchObject({ location: "Jaipur" });
  });
});
