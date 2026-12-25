import { describe, expect, it, vi } from "vitest";
import { defaultBioDataState, type BioDataState } from "../store/bioDataSlice";
import { prepareBioDataForShare } from "./shareApi";
import { getGalleryPhotos } from "../utils/formHelpers";

describe("prepareBioDataForShare", () => {
  it("shrinks every photo in the snapshot and leaves the draft untouched", async () => {
    const bioData: BioDataState = {
      ...defaultBioDataState,
      photos: {
        primaryPhotoId: "photo-1",
        items: [
          { id: "photo-1", url: "data:image/png;base64,AAAA", name: "a.png", uploadedAt: "2026-12-24T00:00:00.000Z" },
          { id: "photo-2", url: "data:image/jpeg;base64,BBBB", name: "b.jpg", uploadedAt: "2026-12-24T00:00:00.000Z" }
        ]
      }
    };
    const shrink = vi.fn(async (url: string) => `small:${url.slice(-4)}`);

    const prepared = await prepareBioDataForShare(bioData, shrink);

    expect(shrink).toHaveBeenCalledTimes(2);
    expect(prepared.photos.items.map((photo) => photo.url)).toEqual(["small:AAAA", "small:BBBB"]);
    expect(prepared.photos.primaryPhotoId).toBe("photo-1");
    expect(bioData.photos.items[0].url).toBe("data:image/png;base64,AAAA");
  });

  it("sends the family's square as the main photo, with every photo whole for the gallery", async () => {
    const crop = { x: 0, y: 10, width: 100, height: 75 };
    const item = (id: string) => ({ id, url: `whole-${id}`, name: id, uploadedAt: "", crop, croppedUrl: `square-${id}` });
    const prepared = await prepareBioDataForShare(
      { ...defaultBioDataState, photos: { primaryPhotoId: "b", items: [item("a"), item("b")] } },
      async (url) => `small-${url}`
    );

    expect(prepared.photos.items).toEqual([
      { id: "a", url: "small-whole-a", name: "a", uploadedAt: "" },
      { id: "b", url: "square-b", name: "b", uploadedAt: "" },
      { id: "b-whole", url: "small-whole-b", name: "b", uploadedAt: "" }
    ]);
    expect(prepared.photos.gallery).toBe(true);
    expect(getGalleryPhotos(prepared.photos).map((photo) => photo.url)).toEqual(["small-whole-b", "small-whole-a"]);
  });

  it("sends one photo once, with no gallery", async () => {
    const photo = { id: "a", url: "whole-a", name: "a", uploadedAt: "", croppedUrl: "square-a" };
    const { photos } = await prepareBioDataForShare(
      { ...defaultBioDataState, photos: { primaryPhotoId: "a", items: [photo] } },
      async (url) => url
    );
    expect(photos).toEqual({ primaryPhotoId: "a", items: [{ id: "a", url: "square-a", name: "a", uploadedAt: "" }] });
    expect(getGalleryPhotos(photos)).toEqual([]);
  });
});
