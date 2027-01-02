const PHOTO_SIZE = 1200;

/** The main photo as a JPEG, which every phone and every PDF can hold. The family has already chosen its frame. */
export async function drawPhoto(url: string, maxSize = PHOTO_SIZE): Promise<HTMLCanvasElement> {
  const image = new Image();
  image.crossOrigin = "anonymous";
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error("photo"));
    image.src = url;
  });
  const scale = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  const context = canvas.getContext("2d");
  if (!context || !canvas.width || !canvas.height) throw new Error("photo");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** No name in the file name: a photo is often forwarded on its own. */
export async function makePhotoFile(url: string): Promise<File> {
  const canvas = await drawPhoto(url);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  if (!blob) throw new Error("photo");
  return new File([blob], "biodata-photo.jpg", { type: "image/jpeg" });
}
