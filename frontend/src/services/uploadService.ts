import type { BioPhoto, PhotoCrop } from "../store/bioDataSlice";

/**
 * Long edge and JPEG quality for every photo in the saved draft. The draft lives in localStorage, which holds about 5 million
 * characters, so six photos must fit in that together.
 */
export const STORED_PHOTO_MAX_DIMENSION = 1080;
export const STORED_PHOTO_JPEG_QUALITY = 0.8;

/** Smaller in a share, so that a page with four photos stays under 1 MB. */
export const SHARE_PHOTO_MAX_DIMENSION = 900;
export const SHARE_PHOTO_JPEG_QUALITY = 0.7;

/** Width over height of the photo on every design: a portrait, as on a printed biodata. */
export const PHOTO_ASPECT = 3 / 4;

/** Width of the cropped photo. The designs show it at about 200px, so this stays sharp on a phone and in print. */
export const CROPPED_PHOTO_WIDTH = 600;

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
 * Draws part of a decoded photo as a JPEG. Null when it fails, so callers never
 * swap a real photo for an empty one.
 */
function drawAsJpeg(
  image: HTMLImageElement,
  source: { x: number; y: number; width: number; height: number },
  { width, height }: { width: number; height: number },
  quality = STORED_PHOTO_JPEG_QUALITY
): string | null {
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
  context.drawImage(image, source.x, source.y, source.width, source.height, 0, 0, width, height);

  // Short of memory, a browser returns "data:," here instead of throwing.
  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  return dataUrl.startsWith("data:image/jpeg") ? dataUrl : null;
}

/** The whole photo, at the size we store unless told otherwise. */
function encodePhotoAsJpeg(
  image: HTMLImageElement,
  maxDimension = STORED_PHOTO_MAX_DIMENSION,
  quality = STORED_PHOTO_JPEG_QUALITY
): string | null {
  const { naturalWidth: width, naturalHeight: height } = image;
  return drawAsJpeg(image, { x: 0, y: 0, width, height }, scaleDimensions(width, height, maxDimension), quality);
}

function encodeCrop(image: HTMLImageElement, crop: PhotoCrop): string | null {
  const source = {
    x: (crop.x / 100) * image.naturalWidth,
    y: (crop.y / 100) * image.naturalHeight,
    width: (crop.width / 100) * image.naturalWidth,
    height: (crop.height / 100) * image.naturalHeight
  };
  const width = Math.max(1, Math.round(Math.min(CROPPED_PHOTO_WIDTH, source.width)));
  return drawAsJpeg(image, source, { width, height: Math.max(1, Math.round((width * source.height) / source.width)) });
}

/** The largest 3:4 portrait, above the centre of a tall photo, because that is where the face usually is. */
export function getStartingCrop(width: number, height: number): PhotoCrop {
  const cropWidth = Math.min(width, height * PHOTO_ASPECT);
  const cropHeight = cropWidth / PHOTO_ASPECT;
  return {
    x: ((width - cropWidth) / 2 / width) * 100,
    y: ((height - cropHeight) / 4 / height) * 100,
    width: (cropWidth / width) * 100,
    height: (cropHeight / height) * 100
  };
}

/** A square from before the photo became a portrait loses its sides, which is also how the designs show it. */
export function toPortraitCrop(crop: PhotoCrop, width: number, height: number): PhotoCrop {
  const aspect = (crop.width * width) / (crop.height * height);
  if (aspect < PHOTO_ASPECT * 1.02) return crop;
  const cropWidth = (crop.width * PHOTO_ASPECT) / aspect;
  return { ...crop, x: crop.x + (crop.width - cropWidth) / 2, width: cropWidth };
}

function loadPhotoFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      resolve(image);
      URL.revokeObjectURL(objectUrl);
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read this photo. Try a different file."));
    };

    image.src = objectUrl;
  });
}

type EncodedPhoto = Pick<BioPhoto, "url" | "crop" | "croppedUrl">;

/** The uncropped photo, and a starting portrait cut from the original file. */
export async function encodePhotoFile(file: File): Promise<EncodedPhoto> {
  const image = await loadPhotoFile(file);
  const url = encodePhotoAsJpeg(image);
  if (!url) {
    throw new Error("Could not process this photo.");
  }

  const crop = getStartingCrop(image.naturalWidth, image.naturalHeight);
  const croppedUrl = encodeCrop(image, crop);
  // Without it the biodata shows the middle of the whole photo, as it did before cropping.
  return croppedUrl ? { url, crop, croppedUrl } : { url };
}

/** Cuts the portrait from the original file while we have it, else from the saved photo. Null when it fails. */
export async function cropPhoto(photo: BioPhoto, crop: PhotoCrop, original?: File): Promise<string | null> {
  const image = original ? await loadPhotoFile(original).catch(() => null) : null;
  const fromOriginal = image && encodeCrop(image, crop);
  if (fromOriginal) {
    return fromOriginal;
  }

  const saved = await loadPhotoDataUrl(photo.url);
  return saved && encodeCrop(saved, crop);
}

export function createLocalPhoto(file: File, encoded: EncodedPhoto): BioPhoto {
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? `photo-${crypto.randomUUID()}`
      : `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    id,
    ...encoded,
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
  const shrunk = image ? encodePhotoAsJpeg(image, SHARE_PHOTO_MAX_DIMENSION, SHARE_PHOTO_JPEG_QUALITY) : null;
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

  const isStoredSize = Math.max(image.naturalWidth, image.naturalHeight) <= STORED_PHOTO_MAX_DIMENSION;
  if (isStoredSize && dataUrl.startsWith("data:image/jpeg")) {
    return dataUrl;
  }

  return encodePhotoAsJpeg(image) ?? dataUrl;
}
