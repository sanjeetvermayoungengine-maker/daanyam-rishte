import { describe, expect, it } from "vitest";
import { createLocalPhoto, getStartingCrop, toPortraitCrop, dataUrlHasJpegExifMarker } from "./uploadService";

function buildJpegDataUrlWithExif(): string {
  const bytes = new Uint8Array([
    0xff, 0xd8, 0xff, 0xe1, 0x00, 0x10, 0x45, 0x58, 0x49, 0x46, 0x00, 0x00,
    0xff, 0xd9,
  ]);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return `data:image/jpeg;base64,${btoa(binary)}`;
}

describe("uploadService", () => {
  it("detects JPEG EXIF markers in a data URL", () => {
    expect(dataUrlHasJpegExifMarker(buildJpegDataUrlWithExif())).toBe(true);
    expect(dataUrlHasJpegExifMarker("data:image/jpeg;base64,/9j/4AAQ")).toBe(false);
  });

  it("stores re-encoded data URLs without EXIF markers", () => {
    const cleanDataUrl =
      "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBEQACEQADAP/EABQQAQAAAAAAAAAAAAAAAAAAACD/2gAIAQEAAQUCf//Z";
    const file = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "photo.jpg", {
      type: "image/jpeg",
    });

    const photo = createLocalPhoto(file, { url: cleanDataUrl });

    expect(dataUrlHasJpegExifMarker(photo.url)).toBe(false);
    expect(photo.name).toBe("photo.jpg");
  });
});

describe("getStartingCrop", () => {
  it("takes the full width of a tall photo, above its centre", () => {
    // 300 x 500: 100px to spare, 25 above the frame and 75 below.
    expect(getStartingCrop(300, 500)).toEqual({ x: 0, y: 5, width: 100, height: 80 });
  });

  it("takes the middle of a wide photo and of a square one, and all of a 3:4 one", () => {
    expect(getStartingCrop(400, 200)).toEqual({ x: 31.25, y: 0, width: 37.5, height: 100 });
    expect(getStartingCrop(500, 500)).toEqual({ x: 12.5, y: 0, width: 75, height: 100 });
    expect(getStartingCrop(300, 400)).toEqual({ x: 0, y: 0, width: 100, height: 100 });
  });
});

describe("toPortraitCrop", () => {
  it("takes the sides off a square saved before photos were portraits", () => {
    expect(toPortraitCrop({ x: 0, y: 6.25, width: 100, height: 75 }, 300, 400)).toEqual({ x: 12.5, y: 6.25, width: 75, height: 75 });
  });

  it("leaves a portrait where the family put it", () => {
    const crop = { x: 10, y: 5, width: 50, height: 50 };
    expect(toPortraitCrop(crop, 300, 400)).toBe(crop);
  });
});
