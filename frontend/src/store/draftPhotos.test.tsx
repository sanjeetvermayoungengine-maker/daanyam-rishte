// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StorageFullNotice } from "../components/StorageFullNotice";
import { Step2Photos } from "../pages/BioDataForm/Step2_Photos";
import { shrinkPhotoDataUrlForShare, shrinkStoredPhotoDataUrl } from "../services/uploadService";
import { store } from "./index";
import { addPhoto, removePhoto, resetBioData, updatePersonalDetails, updatePhotos, type BioPhoto } from "./bioDataSlice";
import { draftStorageKey } from "./draftStorage";
import { shrinkDraftPhotos } from "./shrinkDraftPhotos";

// jsdom has no image decoding or canvas. These stand-ins keep the one thing that
// matters here: the bigger the picture, the longer its data URL. Like Chrome,
// jsdom's localStorage throws QuotaExceededError past 5 million characters.
let decodedSize = { width: 3000, height: 2250 };
const fillRect = vi.fn();

class FakeImage {
  onload: (() => void) | null = null;
  naturalWidth = decodedSize.width;
  naturalHeight = decodedSize.height;
  set src(_value: string) {
    queueMicrotask(() => this.onload?.());
  }
}

const fullMessage = /This phone.s storage is full\. Remove a photo to save your changes\./;
const savedDraft = () => JSON.parse(window.localStorage.getItem(draftStorageKey) ?? "{}");
const photo = (id: string, url: string): BioPhoto => ({ id, url, name: `${id}.jpg`, uploadedAt: "2026-12-24T00:00:00.000Z" });

function openPhotosStep() {
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={["/biodata/photos"]}>
        <StorageFullNotice />
        <Routes>
          <Route path="/biodata/photos" element={<Step2Photos />} />
          <Route path="/biodata/family" element={<h1>Family step</h1>} />
        </Routes>
      </MemoryRouter>
    </Provider>
  ).container;
}

beforeEach(() => {
  decodedSize = { width: 3000, height: 2250 };
  fillRect.mockClear();
  vi.stubGlobal("Image", FakeImage);
  URL.createObjectURL = () => "blob:photo";
  URL.revokeObjectURL = () => {};
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ fillRect, drawImage: () => {} } as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockImplementation(function (this: HTMLCanvasElement, type) {
    return `data:${type};base64,${"A".repeat(Math.round(this.width * this.height * 0.4))}`;
  });
  store.dispatch(resetBioData());
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("photos in the saved draft", () => {
  it("saves four large photos, no more, and moves on to the next step", async () => {
    const page = openPhotosStep();
    const files = Array.from({ length: 6 }, (_, i) => new File(["x"], `p${i}.jpg`, { type: "image/jpeg" }));
    fireEvent.change(page.querySelector('input[type="file"]')!, { target: { files } });

    await waitFor(() => expect(savedDraft().photos?.items).toHaveLength(4));
    fireEvent.click(await screen.findByRole("button", { name: "Close dialog" }));
    // Closing the crop screen still leaves every photo with its starting square.
    expect(savedDraft().photos.items.every((item: BioPhoto) => item.crop && item.croppedUrl)).toBe(true);
    expect(page.querySelector(".field-error")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Family step")).toBeTruthy();
    expect(savedDraft().currentStep).toBe(3);
  });

  it("keeps navigation working when storage is full, and saves again once a photo is removed", async () => {
    openPhotosStep();
    store.dispatch(addPhoto(photo("ok", "data:image/jpeg;base64,AAAA")));
    expect(() => store.dispatch(addPhoto(photo("huge", "A".repeat(5_100_000))))).not.toThrow();

    expect(await screen.findByText(fullMessage)).toBeTruthy();
    expect(savedDraft().photos.items).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Family step")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Go to photos" })).toBeTruthy();

    store.dispatch(updatePersonalDetails({ fullName: "Asha Testwala" }));
    store.dispatch(removePhoto("huge"));
    await waitFor(() => expect(screen.queryByText(fullMessage)).toBeNull());
    expect(savedDraft().personalDetails.fullName).toBe("Asha Testwala");
  });

  it("does not blame space when the browser blocks storage", () => {
    openPhotosStep();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    expect(() => store.dispatch(updatePersonalDetails({ fullName: "Asha" }))).not.toThrow();
    expect(screen.queryByText(fullMessage)).toBeNull();
  });
});

describe("when the browser cannot encode a photo", () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:,");
  });

  it("keeps the photos of an old draft as they are, saved and shared", async () => {
    const jpeg = "data:image/jpeg;base64,OLD";
    const png = "data:image/png;base64,OLD";
    store.dispatch(addPhoto(photo("a", jpeg)));
    store.dispatch(addPhoto(photo("b", png)));

    await shrinkDraftPhotos();

    expect(savedDraft().photos.items.map((item: BioPhoto) => item.url)).toEqual([jpeg, png]);
    expect(await shrinkPhotoDataUrlForShare(jpeg)).toBe(jpeg);
  });

  it("shows an error for a new upload and adds nothing", async () => {
    const page = openPhotosStep();
    const files = [new File(["x"], "p.jpg", { type: "image/jpeg" })];
    fireEvent.change(page.querySelector('input[type="file"]')!, { target: { files } });

    expect(await screen.findByText("Could not read this photo. Try a different file.")).toBeTruthy();
    expect(store.getState().bioData.photos.items).toHaveLength(0);
  });
});

describe("photos from an older draft", () => {
  it("shrinks a large photo to 1080px and leaves a small JPEG alone", async () => {
    const large = await shrinkStoredPhotoDataUrl("data:image/jpeg;base64,OLD");
    expect(large.length).toBeLessThan(1080 * 810 * 0.4 + 100);
    expect(large).not.toContain("OLD");

    decodedSize = { width: 1080, height: 810 };
    expect(await shrinkStoredPhotoDataUrl(large)).toBe(large);
  });

  it("sends a 900px copy with a link and keeps the saved photo as it was", async () => {
    decodedSize = { width: 810, height: 1080 };
    const toDataURL = vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockImplementation(function (
      this: HTMLCanvasElement
    ) {
      return `data:image/jpeg;base64,${this.width}x${this.height}`;
    });
    const saved = `data:image/jpeg;base64,${"A".repeat(400)}`;
    expect(await shrinkPhotoDataUrlForShare(saved)).toBe("data:image/jpeg;base64,675x900");
    expect(toDataURL).toHaveBeenCalledWith("image/jpeg", 0.7);
    expect(await shrinkStoredPhotoDataUrl(saved)).toBe(saved);
  });

  it("turns a PNG into a JPEG on white, even when it is small", async () => {
    decodedSize = { width: 400, height: 300 };
    expect(await shrinkStoredPhotoDataUrl("data:image/png;base64,OLD")).toMatch(/^data:image\/jpeg/);
    expect(fillRect).toHaveBeenCalledWith(0, 0, 400, 300);
  });

  it("does not bring back a photo removed while it was being shrunk", async () => {
    store.dispatch(addPhoto(photo("a", "old-a")));
    store.dispatch(addPhoto(photo("b", "old-b")));
    await shrinkDraftPhotos(async (url) => {
      if (url === "old-b") {
        store.dispatch(removePhoto("a"));
      }
      return url.replace("old", "small");
    });
    expect(savedDraft().photos.items.map((item: BioPhoto) => item.url)).toEqual(["small-b"]);
  });
});

describe("an older draft with six photos", () => {
  it("keeps them all and asks the family to choose, until four are left", () => {
    const items = Array.from({ length: 6 }, (_, i) => photo(`p${i}`, `data:image/jpeg;base64,${i}`));
    store.dispatch(updatePhotos({ items, primaryPhotoId: "p0" }));
    openPhotosStep();
    expect(screen.getByText("You have 6 photos. Choose the 4 to share and delete the rest.")).toBeTruthy();
    expect(savedDraft().photos.items).toHaveLength(6);

    fireEvent.click(screen.getAllByRole("button", { name: "Delete" })[5]);
    expect(screen.getByText(/You have 5 photos/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: "Delete" })[4]);
    expect(screen.queryByText(/Choose the 4 to share/)).toBeNull();
  });
});
