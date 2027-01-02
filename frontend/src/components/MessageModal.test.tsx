// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getSharePresetPermissions } from "../services/shareService";
import { store } from "../store";
import { defaultBioDataState, replaceBioData } from "../store/bioDataSlice";
import { canSendTogether, CAPTION_MAX_CHARS, isIos } from "../utils/saveFile";
import { MessageModal } from "./MessageModal";

const { makePhotoFile, track } = vi.hoisted(() => ({ makePhotoFile: vi.fn(), track: vi.fn() }));
vi.mock("../utils/photoFile", () => ({ makePhotoFile }));
vi.mock("../analytics/analytics", () => ({ track }));

const android = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";
const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const photo = new File(["x"], "biodata-photo.jpg", { type: "image/jpeg" });
const share = vi.fn();
const writeText = vi.fn();

const visit = (userAgent: string, canShare = true) =>
  vi.stubGlobal("navigator", { userAgent, maxTouchPoints: 5, clipboard: { writeText }, ...(canShare ? { share, canShare: () => true } : {}) });
const open = (link?: string) =>
  render(
    <Provider store={store}>
      <MessageModal onClose={() => undefined} share={link ? { url: link, permissions: getSharePresetPermissions("family") } : undefined} />
    </Provider>
  );
const tap = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const text = () => document.querySelector(".message-text")?.textContent ?? "";

beforeEach(() => {
  share.mockResolvedValue(undefined);
  writeText.mockResolvedValue(undefined);
  makePhotoFile.mockResolvedValue(photo);
  URL.createObjectURL = vi.fn(() => "blob:photo");
  URL.revokeObjectURL = vi.fn();
  store.dispatch(
    replaceBioData({
      ...defaultBioDataState,
      personalDetails: { ...defaultBioDataState.personalDetails, fullName: "Asha Example", phone: "9000000001", otherDetails: "<img src=x>" },
      photos: { items: [{ id: "a", url: "whole", croppedUrl: "cropped", name: "", uploadedAt: "" }], primaryPhotoId: "a" }
    })
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("on Android sends the cropped photo and the text together", async () => {
  visit(android);
  open();
  await screen.findByRole("button", { name: "Send photo and text" });
  expect(makePhotoFile).toHaveBeenCalledWith("cropped");
  tap("Send photo and text");
  expect(share).toHaveBeenCalledWith({ files: [photo], text: text() });
  await waitFor(() => expect(track.mock.calls).toEqual([["rishte_text_shared", { method: "photo_and_text" }]]));
});

it("on iPhone sends them in two steps", async () => {
  visit(iphone);
  open();
  await screen.findByRole("button", { name: "1. Send the photo" });
  tap("1. Send the photo");
  tap("2. Send the text");
  expect(share.mock.calls).toEqual([[{ files: [photo] }], [{ text: text() }]]);
  await waitFor(() => expect(track.mock.calls).toEqual([["rishte_text_shared", { method: "text" }]]));
});

it("starts without phone and link each time, and shows exactly what is sent", async () => {
  visit(android);
  const link = "https://rishte.daanyam.in/share/t";
  const { unmount } = open(link);
  await screen.findByRole("button", { name: "Send photo and text" });
  expect(screen.getAllByText("A message can be forwarded and can’t be taken back. A link can.")).toHaveLength(1);
  expect(text()).not.toMatch(/9000000001|\/share\//);
  expect(text()).toContain("<img src=x>");
  expect(document.querySelector(".message-text img")).toBeNull();
  fireEvent.click(screen.getByRole("checkbox", { name: /Add phone number/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: /Add my private link/ }));
  expect(text()).toContain("Phone: 9000000001");
  expect(text()).toContain(link);
  tap("Copy text");
  expect(writeText).toHaveBeenCalledWith(text());
  await screen.findByText("Text copied. Paste it in WhatsApp.");
  unmount();
  open(link);
  expect(text()).not.toMatch(/9000000001|\/share\//);
  await screen.findByRole("button", { name: "Send photo and text" });
});

it("asks for the home address on its own, and leaves it out until then", async () => {
  visit(android);
  const { personalDetails } = store.getState().bioData;
  store.dispatch(replaceBioData({ ...store.getState().bioData, personalDetails: { ...personalDetails, address: "12 Example Road" } }));
  open();
  await screen.findByRole("button", { name: "Send photo and text" });
  fireEvent.click(screen.getByRole("checkbox", { name: /Add phone number/ }));
  expect(text()).toContain("9000000001");
  expect(text()).not.toContain("12 Example Road");
  fireEvent.click(screen.getByRole("checkbox", { name: /Add phone number/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: /Add residential address/ }));
  expect(text()).toContain("Residential address: 12 Example Road");
  expect(text()).not.toContain("9000000001");
});

it("offers copy and save where a browser cannot share, and counts nothing for a closed share sheet", async () => {
  visit(android, false);
  const { unmount } = open();
  await screen.findByRole("button", { name: "Save photo" });
  expect(screen.queryByRole("button", { name: /^Send|Send the/ })).toBeNull();
  unmount();
  share.mockRejectedValue(new DOMException("", "AbortError"));
  visit(android);
  open();
  fireEvent.click(await screen.findByRole("button", { name: "Send photo and text" }));
  await Promise.resolve();
  expect(track).not.toHaveBeenCalled();
});

it("offers the biodata or only the kundli, whatever else is switched on", async () => {
  visit(android);
  open();
  await screen.findByRole("button", { name: "Send photo and text" });
  const choices = () => screen.getAllByRole("radio").map((radio) => [radio.closest("label")?.textContent, (radio as HTMLInputElement).checked]);
  expect(choices()).toEqual([["Biodata", true], ["Only the kundli", false]]);
  fireEvent.click(screen.getByRole("checkbox", { name: /Add phone number/ }));
  expect(choices()).toEqual([["Biodata", true], ["Only the kundli", false]]);
});

it("sends no photo when only the kundli is shared", async () => {
  visit(android);
  store.dispatch(replaceBioData({ ...store.getState().bioData, horoscope: { ...defaultBioDataState.horoscope, gotra: "Garg" } }));
  open();
  await screen.findByRole("button", { name: "Send photo and text" });
  fireEvent.click(screen.getByRole("radio", { name: "Only the kundli" }));
  await screen.findByRole("button", { name: "Send the text" });
  expect(screen.queryByRole("img")).toBeNull();
  expect(text()).toMatch(/^KUNDLI\nGotra: Garg\n/);
});

it("still sends the text when the photo cannot be read", async () => {
  visit(android);
  makePhotoFile.mockRejectedValue(new Error("photo"));
  open();
  await screen.findByText("The photo could not be made ready. You can still send the text.");
  expect(screen.getByRole("button", { name: "Send the text" })).toBeTruthy();
});

it("sends together only on Android, and only what fits under a photo", () => {
  visit(android);
  expect(canSendTogether(photo, "x".repeat(CAPTION_MAX_CHARS))).toBe(true);
  expect(canSendTogether(photo, "x".repeat(CAPTION_MAX_CHARS + 1))).toBe(false);
  expect(canSendTogether(photo, "x", iphone)).toBe(false);
  const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.5 Safari/605.1.15";
  expect([isIos(iphone), isIos(mac, 5), isIos(mac, 0), isIos(android)]).toEqual([true, true, false, false]);
});
