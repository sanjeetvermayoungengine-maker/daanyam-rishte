// @vitest-environment jsdom
import { configureStore } from "@reduxjs/toolkit";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { bioDataReducer, defaultBioDataState } from "../store/bioDataSlice";
import { onboardingReducer } from "../store/onboardingSlice";
import { PdfModal } from "./PdfModal";

const { makePdf, track } = vi.hoisted(() => ({ makePdf: vi.fn(), track: vi.fn() }));
vi.mock("../pdf/makePdf", () => ({ makePdf }));
vi.mock("../analytics/analytics", () => ({ track }));

const open = (fatherName = "Ramesh") => {
  const bioData = {
    ...defaultBioDataState,
    template: "modern" as const,
    personalDetails: { ...defaultBioDataState.personalDetails, fullName: "Asha Example", phone: "9000000001", email: "a@example.com" },
    family: { ...defaultBioDataState.family, fatherName }
  };
  const store = configureStore({ reducer: { bioData: bioDataReducer, onboarding: onboardingReducer }, preloadedState: { bioData } });
  render(<Provider store={store}><PdfModal onClose={() => undefined} /></Provider>);
};
const download = () => fireEvent.click(screen.getByRole("button", { name: "Download PDF" }));

beforeEach(() => {
  makePdf.mockResolvedValue(new Blob(["%PDF"]));
  URL.createObjectURL = vi.fn(() => "blob:pdf");
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  makePdf.mockReset();
  track.mockReset();
});

it("warns once, keeps phone and email off, and counts the design only", async () => {
  open();
  expect(screen.getAllByText("A PDF can be forwarded and can’t be taken back. A link can.")).toHaveLength(1);
  download();
  await screen.findByText("Asha Example - Biodata.pdf");
  expect(JSON.stringify(makePdf.mock.calls[0])).not.toMatch(/9000000001|a@example/);
  fireEvent.click(screen.getByRole("button", { name: "Save again" }));
  expect(track.mock.calls).toEqual([["rishte_pdf_downloaded", { template: "modern" }]]);
});

it("prints phone and email when the family turns them on", async () => {
  open();
  fireEvent.click(screen.getByRole("checkbox"));
  download();
  await screen.findByText("Asha Example - Biodata.pdf");
  expect(JSON.stringify(makePdf.mock.calls[0])).toMatch(/9000000001.*a@example/);
});

it("says so, and counts nothing, when no PDF can be made", async () => {
  open("আশা");
  download();
  expect(screen.getByRole("alert").textContent).toMatch(/cannot print these letters/);
  expect(makePdf).not.toHaveBeenCalled();
  cleanup();

  open();
  makePdf.mockResolvedValueOnce(null);
  download();
  expect((await screen.findByRole("alert")).textContent).toMatch(/too long for one page/);
  expect(track).not.toHaveBeenCalled();
});

it("offers the phone's own browser inside an app that cannot save files", () => {
  vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Version/4.0 Chrome/126.0 Mobile Safari/537.36" });
  open();
  expect(screen.getByRole("link", { name: "Open in browser" }).getAttribute("href")).toMatch(/^intent:/);
  expect(screen.queryByRole("button", { name: "Download PDF" })).toBeNull();
});
