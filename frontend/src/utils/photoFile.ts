const PHOTO_SIZE = 900;

/** The main photo as a square JPEG, which every phone and every PDF can hold. */
export async function drawSquarePhoto(url: string, maxSize = PHOTO_SIZE): Promise<HTMLCanvasElement> {
  const image = new Image();
  image.crossOrigin = "anonymous";
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error("photo"));
    image.src = url;
  });
  const side = Math.min(image.naturalWidth, image.naturalHeight);
  const size = Math.min(side, maxSize);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context || !size) throw new Error("photo");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, size, size);
  context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, size, size);
  return canvas;
}

/** No name in the file name: a photo is often forwarded on its own. */
export async function makePhotoFile(url: string): Promise<File> {
  const canvas = await drawSquarePhoto(url, 1200);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  if (!blob) throw new Error("photo");
  return new File([blob], "biodata-photo.jpg", { type: "image/jpeg" });
}
