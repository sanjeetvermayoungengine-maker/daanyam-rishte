import { describe, expect, it } from "vitest";
import { createLocalPhoto, getStartingCrop, dataUrlHasJpegExifMarker } from "./uploadService";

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
    // 300 x 400: 100px to spare, 25 above the square and 75 below.
    expect(getStartingCrop(300, 400)).toEqual({ x: 0, y: 6.25, width: 100, height: 75 });
  });

  it("takes the middle of a wide photo and all of a square one", () => {
    expect(getStartingCrop(400, 200)).toEqual({ x: 25, y: 0, width: 50, height: 100 });
    expect(getStartingCrop(500, 500)).toEqual({ x: 0, y: 0, width: 100, height: 100 });
  });
});
