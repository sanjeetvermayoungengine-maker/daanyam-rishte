// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getPresetExpiryDate, getSharePresetPermissions } from "../services/shareService";
import { store } from "../store";
import { resetBioData, updateHoroscope, updatePersonalDetails, updatePhotos } from "../store/bioDataSlice";
import { setLanguage } from "../store/onboardingSlice";
import { MemoryRouter } from "react-router-dom";
import { ShareModal } from "./ShareModal";

const createShareApi = vi.hoisted(() => vi.fn());
const track = vi.hoisted(() => vi.fn());
vi.mock("../services/shareApi", () => ({ createShareApi }));
vi.mock("../analytics/analytics", () => ({ track }));
vi.mock("../auth/AuthContext", () => ({ useAuth: () => ({ isConfigured: true, user: { id: "test-user" } }) }));

beforeEach(() => {
  store.dispatch(setLanguage("english"));
  track.mockClear();
  createShareApi.mockReset().mockImplementation(async (input) => ({ ...input, id: "s1", token: "test-token" }));
  render(
    <Provider store={store}>
      <MemoryRouter><ShareModal isOpen onClose={() => undefined} /></MemoryRouter>
    </Provider>
  );
});
afterEach(cleanup);

const createLink = async () => {
  fireEvent.click(screen.getByRole("button", { name: "Create link" }));
  return screen.findByRole("link", { name: "Share on WhatsApp" });
};

it("tells the sender about the match check only when the link allows it", () => {
  const note = () => screen.queryByText(/They can also check the kundli match/);
  expect(note()).toBeNull();
  act(() => {
    store.dispatch(updateHoroscope({ dob: "1994-07-11", birthTime: "05:47", birthLatitude: "26.9", birthLongitude: "75.7" }));
  });
  expect(note()).toBeTruthy();
  fireEvent.click(screen.getByLabelText(/Horoscope summary/));
  expect(note()).toBeNull();
  act(() => {
    store.dispatch(updateHoroscope({ dob: "", birthTime: "", birthLatitude: "", birthLongitude: "" }));
  });
});

it("reaches WhatsApp in two taps, with the Family preset and contact details hidden", async () => {
  act(() => void store.dispatch(setLanguage("hindi")));
  fireEvent.click(screen.getByRole("button", { name: "लिंक बनाएँ" }));
  const link = await screen.findByRole("link", { name: "WhatsApp पर भेजें" });
  expect(createShareApi.mock.calls[0][0]).toMatchObject({ shareType: "family", recipient: "एक परिवार" });
  expect(createShareApi.mock.calls[0][0].permissions.viewContact).toBe(false);
  const text = new URL(link.getAttribute("href") ?? "").searchParams.get("text");
  expect(text).toContain("/share/test-token");
  expect(text).toContain("नमस्ते");
  link.addEventListener("click", (event) => event.preventDefault());
  fireEvent.click(link);
  expect(track).toHaveBeenCalledWith("rishte_share_sent", { channel: "whatsapp" });
});

it("uses a typed name instead of the quick choice", async () => {
  fireEvent.change(screen.getByLabelText("Or type a name"), { target: { value: " Example family " } });
  await createLink();
  expect(createShareApi.mock.calls[0][0].recipient).toBe("Example family");
});

it("shows the picture only once the link is ready, and promises no kundli when there is none", async () => {
  expect(document.querySelector(".illustration")).toBeNull();
  expect(screen.getByText(/They will see/).textContent).not.toMatch(/kundli/i);
  await createLink();
  expect(screen.getByAltText(/father dances/)).toBeTruthy();
  expect(screen.getByText(/They will see/).textContent).not.toMatch(/kundli/i);
});

describe("How much should they see?", () => {
  const sent = async () => {
    await createLink();
    return createShareApi.mock.calls[0][0];
  };
  const choose = (name: string) => fireEvent.click(screen.getByRole("radio", { name }));
  const contact = () => screen.getByRole("checkbox", { name: /Show my phone and email/ });
  beforeEach(() => act(() => void store.dispatch(updatePersonalDetails({ email: "family@example.com" }))));
  afterEach(() => void store.dispatch(resetBioData()));

  it("does not speak of an email the family never gave", () => {
    act(() => void store.dispatch(updatePersonalDetails({ email: "" })));
    fireEvent.click(screen.getByRole("checkbox", { name: /Show my phone number/ }));
    expect(screen.getByRole("radio", { name: "Everything, with phone number" })).toBeTruthy();
    expect(screen.getByText(/They will see: .*phone number/)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/email/i);
  });

  it("asks one question in plain words", () => {
    expect(screen.getAllByRole("radio").map((radio) => radio.closest("label")?.textContent)).toEqual([
      "Everything except phone and email",
      "Biodata, with only a short horoscope",
      "Only the kundli"
    ]);
    expect(document.body.textContent).not.toMatch(/preset|prospect|broker|high-trust|permission|internal label/i);
  });

  it.each([
    ["Biodata, with only a short horoscope", "broker"],
    ["Only the kundli", "horoscope_only"]
  ] as const)("saves %s as the same share type as before", async (name, shareType) => {
    choose(name);
    const input = await sent();
    expect(input.shareType).toBe(shareType);
    expect(input.permissions).toEqual(getSharePresetPermissions(shareType));
    expect(input.expiryDate).toBe(getPresetExpiryDate(shareType));
  });

  it("keeps the phone and email switch when the amount changes, and never claims they are hidden", async () => {
    fireEvent.click(contact());
    expect(screen.getByRole("radio", { name: "Everything, with phone and email" })).toBeTruthy();
    choose("Biodata, with only a short horoscope");
    expect((await sent()).permissions.viewContact).toBe(true);
  });

  it("selects no answer once the exact switches differ from all three", async () => {
    fireEvent.click(screen.getByRole("checkbox", { name: /^Photos/ }));
    expect(screen.queryByRole("radio", { checked: true })).toBeNull();
    expect(screen.getByText("Now: your own choice, set below.")).toBeTruthy();
    expect((await sent()).permissions.viewPhotos).toBe(false);
  });
});

describe("photos", () => {
  const usePhotos = (count: number) =>
    act(() => {
      const items = Array.from({ length: count }, (_, i) => ({ id: `p${i}`, url: "", name: "", uploadedAt: "" }));
      store.dispatch(updatePhotos({ items, primaryPhotoId: "p0" }));
    });
  afterEach(() => void store.dispatch(resetBioData()));

  it("says that families see all of them", () => {
    usePhotos(4);
    expect(screen.getByText(/They will see: .*all 4 photos/)).toBeTruthy();
  });

  it("asks for four before a link can be made, and removes nothing itself", () => {
    usePhotos(6);
    expect(screen.queryByRole("button", { name: "Create link" })).toBeNull();
    expect(screen.getByRole("link", { name: "Choose photos" }).getAttribute("href")).toBe("/biodata/photos");
    expect(store.getState().bioData.photos.items).toHaveLength(6);
  });
});
