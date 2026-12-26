// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { store } from "../store";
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
    <Provider store={store}>
      <MemoryRouter initialEntries={["/share/test-token"]}>
        <Routes>
          <Route path="/share/:token" element={<PublicBioDataView />} />
        </Routes>
      </MemoryRouter>
    </Provider>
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

describe("the match check", () => {
  const birth = { dob: "1994-07-11", birthTime: "05:47", birthLatitude: "26.9", birthLongitude: "75.7" };

  it("is offered above the next steps when the horoscope is shared", async () => {
    shareWithoutKundli("family", "traditional", birth);
    renderShare();
    const form = await screen.findByRole("region", { name: "Kundli match" });
    const next = screen.getByRole("complementary", { name: "Next steps" });
    expect(form.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("button", { name: "Check the match" })).toBeTruthy();
  });

  it("says what is missing instead of showing the form, and keeps today's button", async () => {
    shareWithoutKundli("family", "traditional", { ...birth, birthTime: "" });
    renderShare();
    expect(await screen.findByText(/Test's biodata doesn't have the birth time yet/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Check the match" })).toBeNull();
    expect(screen.getByRole("link", { name: "Check the match on Daanyam" })).toBeTruthy();
  });

  it("keeps today's button when the horoscope is hidden", async () => {
    shareWithoutKundli("private", "traditional", birth);
    renderShare();
    expect(await screen.findByRole("link", { name: "Check the match on Daanyam" })).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Kundli match" })).toBeNull();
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

describe("the photos on a shared biodata", () => {
  const photo = (id: string) => ({ id, url: `data:image/jpeg;base64,${id}`, name: "Private file name", uploadedAt: "" });

  async function open(photos: object, permissions: object = {}) {
    fetchPublicShareByToken.mockResolvedValue({
      share: { shareType: "family", permissions: { ...getSharePresetPermissions("family"), ...permissions }, expiryDate: "2099-01-01" },
      bioData: {
        ...defaultBioDataState,
        personalDetails: { ...defaultBioDataState.personalDetails, fullName: "Test Person" },
        photos: { items: [photo("a"), photo("a-whole"), photo("b")], primaryPhotoId: "a", ...photos },
      },
    });
    renderShare();
    await screen.findByText("Access expires 01 Jan 2099.");
    return screen.queryAllByRole("button", { name: /^Open photo/ });
  }

  it("are all there on a new link, uncropped, the main one first", async () => {
    const buttons = await open({ gallery: true });
    expect(buttons.map((button) => button.querySelector("img")?.getAttribute("src"))).toEqual([
      photo("a-whole").url,
      photo("b").url,
    ]);
    expect(document.body.innerHTML).not.toContain("Private file name");
  });

  it.each([
    ["a link shared before the gallery", {}, {}],
    ["a link that hides photos", { gallery: true }, { viewPhotos: false }],
    ["a link with one photo", { gallery: true, items: [photo("a")] }, {}],
  ])("are not listed on %s", async (_name, photos, permissions) => {
    expect(await open(photos, permissions)).toEqual([]);
    expect(screen.queryByRole("heading", { name: "Photos" })).toBeNull();
  });
});

describe("contact details", () => {
  const openLink = async (viewContact: boolean, contact: { phone: string; email: string }) => {
    fetchPublicShareByToken.mockResolvedValue({
      share: {
        shareType: "family",
        permissions: { ...getSharePresetPermissions("family"), viewContact },
        expiryDate: "2099-01-01",
      },
      bioData: {
        ...defaultBioDataState,
        personalDetails: { ...defaultBioDataState.personalDetails, fullName: "Test Person", ...contact },
      },
    });
    renderShare();
    await screen.findAllByText("Test Person");
  };
  const href = (name: string) => screen.queryByRole("link", { name })?.getAttribute("href");

  it("offers a call when the family gave no email", async () => {
    await openLink(true, { phone: "9000000001", email: "" });
    expect(href("Call 9000000001")).toBe("tel:+919000000001");
    expect(href("Email")).toBeUndefined();
  });

  it("offers both when both were given", async () => {
    await openLink(true, { phone: "9000000001", email: "family@example.com" });
    expect(href("Call 9000000001")).toBe("tel:+919000000001");
    expect(href("Email")).toBe("mailto:family@example.com");
  });

  it("shows neither when the family kept them hidden", async () => {
    await openLink(false, { phone: "9000000001", email: "family@example.com" });
    expect(document.querySelector('a[href^="tel:"], a[href^="mailto:"]')).toBeNull();
  });
});
