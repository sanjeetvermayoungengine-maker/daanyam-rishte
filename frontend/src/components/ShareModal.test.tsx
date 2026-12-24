// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { store } from "../store";
import { updateHoroscope } from "../store/bioDataSlice";
import { setLanguage } from "../store/onboardingSlice";
import { ShareModal } from "./ShareModal";

const createShareApi = vi.hoisted(() => vi.fn());
const track = vi.hoisted(() => vi.fn());
vi.mock("../services/shareApi", () => ({ createShareApi }));
vi.mock("../analytics/analytics", () => ({ track }));
vi.mock("../auth/AuthContext", () => ({ useAuth: () => ({ isConfigured: true, user: { id: "test-user" } }) }));

beforeEach(() => {
  track.mockClear();
  createShareApi.mockReset().mockImplementation(async (input) => ({ ...input, id: "s1", token: "test-token" }));
  render(<Provider store={store}><ShareModal isOpen onClose={() => undefined} /></Provider>);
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
  store.dispatch(setLanguage("hindi"));
  const link = await createLink();
  expect(createShareApi.mock.calls[0][0]).toMatchObject({ shareType: "family", recipient: "A family" });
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
