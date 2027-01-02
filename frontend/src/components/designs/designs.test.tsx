// @vitest-environment jsdom
import path from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { openSync, type Font as FontFile } from "fontkit";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Step5ChooseTemplate } from "../../pages/BioDataForm/Step5_ChooseTemplate";
import { getPdfContent } from "../../pdf/pdfContent";
import { inEveryFont } from "../../pdf/pdfParts";
import { getSharePresetPermissions } from "../../services/shareService";
import { store } from "../../store";
import { defaultBioDataState, resetBioData, type BioDataState, type OpeningLineId } from "../../store/bioDataSlice";
import { getContentKey } from "../../utils/contentKey";
import { BiodataView, biodataViews } from "./BiodataView";
import { openingLines } from "./openingLines";
import { getInitials, getLongestWordWidth } from "./viewContent";

beforeEach(() => void store.dispatch(resetBioData()));
afterEach(cleanup);

const bioData: BioDataState = {
  ...defaultBioDataState,
  personalDetails: {
    ...defaultBioDataState.personalDetails,
    fullName: "Asha Testwala", dob: "1998-08-15", phone: "9000000001", email: "asha@example.com", height: "5'4\"", religion: "Hindu",
    profession: "Accountant", lookingFor: "A kind family"
  },
  photos: { items: [{ id: "a", url: "data:image/jpeg;base64,AAAA", name: "", uploadedAt: "" }], primaryPhotoId: "a" },
  family: { ...defaultBioDataState.family, fatherName: "Ramesh Testwala", location: "Jaipur" },
  horoscope: { ...defaultBioDataState.horoscope, gotra: "Kashyap" }
};
const designs = Object.keys(biodataViews) as Array<BioDataState["template"]>;

describe.each(designs)("the %s design", (template) => {
  it("shows the family's details, and never the phone or email", () => {
    const { container } = render(<BiodataView bioData={{ ...bioData, template }} showContact />);
    for (const text of ["Asha Testwala", "Accountant", "5'4\"", "Ramesh Testwala", "Jaipur", "Kashyap", "A kind family"]) {
      expect(container.textContent).toContain(text);
    }
    expect(container.textContent).not.toMatch(/9000000001|asha@example/);
    expect(container.querySelector("img")?.getAttribute("src")).toContain("AAAA");
  });

  it("hides the photo and the horoscope when the link does", () => {
    const { container } = render(<BiodataView bioData={{ ...bioData, template }} showPhotos={false} horoscopeAccess="none" />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).not.toContain("Kashyap");
  });

  it("starts with the line the family chose, and with none otherwise", () => {
    const { rerender } = render(<BiodataView bioData={{ ...bioData, template }} />);
    expect(screen.queryByRole("img", { name: openingLines.ganesh.text })).toBeNull();
    rerender(<BiodataView bioData={{ ...bioData, template, openingLine: "ganesh" }} />);
    expect(screen.getByRole("img", { name: openingLines.ganesh.text })).toBeTruthy();
  });
});

it("still opens a link in a design it does not know", () => {
  render(<BiodataView bioData={{ ...bioData, template: "later" as never }} />);
  expect(screen.getByText("Asha Testwala")).toBeTruthy();
});

it("lets a family pick a design and a first line, and take the line away again", () => {
  render(
    <Provider store={store}>
      <MemoryRouter>
        <Step5ChooseTemplate />
      </MemoryRouter>
    </Provider>
  );
  expect(document.querySelectorAll(".template-card")).toHaveLength(designs.length);
  fireEvent.click(screen.getByRole("button", { name: /^Toran/ }));
  fireEvent.click(screen.getByRole("button", { name: "Bismillah" }));
  expect(store.getState().bioData).toMatchObject({ template: "toran", openingLine: "bismillah" });
  fireEvent.click(screen.getByRole("button", { name: "None" }));
  expect(store.getState().bioData.openingLine).toBeUndefined();
});

it("knows a link is out of date when the line changes, but not when there never was one", () => {
  const key = getContentKey(bioData);
  expect(getContentKey({ ...bioData, openingLine: undefined })).toBe(key);
  expect(getContentKey({ ...bioData, openingLine: "ikonkar" as OpeningLineId })).not.toBe(key);
});

it("leaves the line out of a kundli-only PDF, because it tells the family's faith", () => {
  const withLine = { ...bioData, openingLine: "jinendra" as const };
  expect(getPdfContent(withLine, getSharePresetPermissions("family")).openingLine).toBe("jinendra");
  expect(getPdfContent(withLine, getSharePresetPermissions("horoscope_only"))).toMatchObject({ openingLine: null, facts: [] });
});

it("makes initials and measures names in Hindi without cutting a joined letter", () => {
  expect(getInitials("asha devi testwala")).toBe("AT");
  expect(getInitials("ज्ञानेश्वरी शर्मा")).toBe("ज्ञाश");
  expect(getInitials("")).toBe("");
  expect(getLongestWordWidth("Asha Lakshminarayanan")).toBeGreaterThan(getLongestWordWidth("Asha Rao"));
  expect(getLongestWordWidth("")).toBe(1);
});

it("prints only letters the designs' own fonts have", () => {
  const letters = Array.from({ length: 0x2100 }, (_, code) => String.fromCodePoint(code)).filter((letter) => inEveryFont.test(letter));
  for (const name of ["laila-700", "eczar-400", "eczar-700", "cormorant-garamond-600", "marcellus-400", "rozha-one-400"]) {
    const font = openSync(path.join(process.cwd(), "src/pdf/fonts", `${name}.ttf`)) as FontFile;
    expect([name, letters.filter((letter) => !font.hasGlyphForCodePoint(letter.codePointAt(0)!))]).toEqual([name, []]);
  }
});
