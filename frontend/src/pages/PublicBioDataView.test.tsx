// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultBioDataState, type BioDataState, type ShareType, type TemplateId } from "../store/bioDataSlice";
import { getSharePresetPermissions } from "../services/shareService";

const fetchPublicShareByToken = vi.hoisted(() => vi.fn());
vi.mock("../services/shareApi", () => ({ fetchPublicShareByToken }));

import { PublicBioDataView } from "./PublicBioDataView";

afterEach(cleanup);

function renderShare() {
  render(
    <MemoryRouter initialEntries={["/share/test-token"]}>
      <Routes>
        <Route path="/share/:token" element={<PublicBioDataView />} />
      </Routes>
    </MemoryRouter>
  );
}

function shareWithoutKundli(shareType: ShareType, template: TemplateId, horoscope: Partial<BioDataState["horoscope"]> = {}) {
  const permissions = getSharePresetPermissions(shareType);
  fetchPublicShareByToken.mockResolvedValue({
    share: { shareType, permissions, expiryDate: "2099-01-01" },
    bioData: {
      ...defaultBioDataState,
      template,
      personalDetails: { ...defaultBioDataState.personalDetails, fullName: "Test Person", dob: "1996-02-03" },
      horoscope: { ...defaultBioDataState.horoscope, ...horoscope },
    },
  });
}

describe("shared biodata with no kundli", () => {
  it.each(["traditional", "modern", "premium", "split"] as const)("opens in the %s template", async (template) => {
    shareWithoutKundli("family", template, { gotra: "Kashyap" });
    renderShare();
    expect((await screen.findAllByText("Test Person")).length).toBeGreaterThan(0);
    expect(screen.getByText("Kashyap")).toBeTruthy();
    expect(screen.queryByText(/detailed kundli/i)).toBeNull();
    expect(screen.getByRole("complementary", { name: "Next steps" })).toBeTruthy();
  });

  it("explains an empty horoscope-only link instead of showing a blank page", async () => {
    shareWithoutKundli("horoscope_only", "traditional");
    renderShare();
    expect(await screen.findByText("No horoscope details yet")).toBeTruthy();
  });

  it("does not call the details a detailed kundli on a horoscope-only link", async () => {
    shareWithoutKundli("horoscope_only", "traditional", { gotra: "Kashyap" });
    renderShare();
    expect(await screen.findByText(/has not added a kundli yet/)).toBeTruthy();
    expect(screen.queryByText(/detailed kundli/i)).toBeNull();
  });
});

describe("the sender's own notes about a link", () => {
  const notes = { recipient: "Private recipient note", label: "Private label note" };

  it.each([
    ["family", notes],
    ["horoscope_only", notes],
    ["family", {}],
    ["horoscope_only", {}],
  ] as const)("stay off a %s link when the server sends %o", async (shareType, sent) => {
    const permissions = getSharePresetPermissions(shareType);
    fetchPublicShareByToken.mockResolvedValue({
      share: { ...sent, shareType, permissions, expiryDate: "2099-01-01" },
      bioData: {
        ...defaultBioDataState,
        personalDetails: { ...defaultBioDataState.personalDetails, fullName: "Test Person", dob: "1996-02-03" },
      },
    });
    renderShare();
    expect(await screen.findByText("Access expires 01 Jan 2099.")).toBeTruthy();
    expect(document.documentElement.outerHTML).not.toMatch(/Private (recipient|label) note|Shared for|undefined/);
  });
});

describe("a link that no longer opens", () => {
  it.each([
    ["expired", "This link has expired"],
    ["revoked", "Share link unavailable"],
  ])("offers the next step when %s", async (code, title) => {
    fetchPublicShareByToken.mockRejectedValue({ status: 0, code });
    renderShare();
    expect(await screen.findByText(title)).toBeTruthy();
    expect(screen.getByRole("img", { name: /cane chairs/ })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Make your own biodata, free" }).getAttribute("href")).toMatch(/^\/onboarding/);
  });
});
