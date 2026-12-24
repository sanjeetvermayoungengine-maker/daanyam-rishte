import type { BioPhoto } from "../store/bioDataSlice";

/**
 * Long edge and JPEG quality for every photo, in the saved draft and in a
 * share. The draft lives in localStorage, which holds about 5 million
 * characters, so six photos must fit in that together.
 */
export const SHARE_PHOTO_MAX_DIMENSION = 1080;
export const SHARE_PHOTO_JPEG_QUALITY = 0.8;

export function dataUrlHasJpegExifMarker(dataUrl: string): boolean {
  const base64 = dataUrl.split(",")[1] ?? "";
  if (!base64) {
    return false;
  }

  let binary: string;
  try {
    binary = atob(base64);
  } catch {
    return false;
  }

  if (!binary.startsWith("\xff\xd8\xff")) {
    return false;
  }

  return binary.slice(0, 65536).includes("\xff\xe1");
}

function scaleDimensions(width: number, height: number, maxDimension: number) {
  const longEdge = Math.max(width, height);
  if (longEdge <= maxDimension) {
    return { width, height };
  }

  const scale = maxDimension / longEdge;
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
}

/**
 * Draws a decoded photo as a JPEG at the size we store and share. Null when it
 * fails, so callers never swap a real photo for an empty one.
 */
function encodePhotoAsJpeg(image: HTMLImageElement): string | null {
  const { width, height } = scaleDimensions(image.naturalWidth, image.naturalHeight, SHARE_PHOTO_MAX_DIMENSION);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) {
    return null;
  }

  // JPEG has no alpha channel; paint white behind transparent PNGs.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);

  // Short of memory, a browser returns "data:," here instead of throwing.
  const dataUrl = canvas.toDataURL("image/jpeg", SHARE_PHOTO_JPEG_QUALITY);
  return dataUrl.startsWith("data:image/jpeg") ? dataUrl : null;
}

export function reencodePhotoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      const dataUrl = encodePhotoAsJpeg(image);
      URL.revokeObjectURL(objectUrl);

      if (!dataUrl) {
        reject(new Error("Could not process this photo."));
        return;
      }

      resolve(dataUrl);
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read this photo. Try a different file."));
    };

    image.src = objectUrl;
  });
}

export function createLocalPhoto(file: File, dataUrl: string): BioPhoto {
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? `photo-${crypto.randomUUID()}`
      : `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    id,
    url: dataUrl,
    name: file.name,
    uploadedAt: new Date().toISOString(),
  };
}

/** Loads a photo data URL, or null when there is no browser or it cannot be decoded. */
function loadPhotoDataUrl(dataUrl: string): Promise<HTMLImageElement | null> {
  if (typeof document === "undefined" || !dataUrl.startsWith("data:image/")) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = dataUrl;
  });
}

/**
 * Re-encodes a photo data URL as a smaller JPEG for a share snapshot. Share
 * snapshots carry photos inline, so a 2048px photo made every shared biodata
 * download about half a megabyte. Returns the original when it is already
 * smaller or when the browser cannot decode it.
 */
export async function shrinkPhotoDataUrlForShare(dataUrl: string): Promise<string> {
  const image = await loadPhotoDataUrl(dataUrl);
  const shrunk = image ? encodePhotoAsJpeg(image) : null;
  return shrunk && shrunk.length < dataUrl.length ? shrunk : dataUrl;
}

/**
 * Brings a photo from an older draft (up to 2048px, sometimes PNG) down to the
 * size we store now. A photo that is already a small enough JPEG comes back
 * untouched, so opening the app again never compresses it a second time.
 */
export async function shrinkStoredPhotoDataUrl(dataUrl: string): Promise<string> {
  const image = await loadPhotoDataUrl(dataUrl);
  if (!image) {
    return dataUrl;
  }

  const isStoredSize = Math.max(image.naturalWidth, image.naturalHeight) <= SHARE_PHOTO_MAX_DIMENSION;
  if (isStoredSize && dataUrl.startsWith("data:image/jpeg")) {
    return dataUrl;
  }

  return encodePhotoAsJpeg(image) ?? dataUrl;
}
