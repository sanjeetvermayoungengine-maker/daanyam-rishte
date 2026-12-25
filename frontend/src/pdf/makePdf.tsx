import { Font, pdf } from "@react-pdf/renderer";
import devanagari400 from "./fonts/noto-devanagari-400.ttf?url";
import devanagari700 from "./fonts/noto-devanagari-700.ttf?url";
import latin400 from "./fonts/noto-latin-400.ttf?url";
import latin700 from "./fonts/noto-latin-700.ttf?url";
import serif700 from "./fonts/noto-latin-serif-700.ttf?url";
import tamil400 from "./fonts/noto-tamil-400.ttf?url";
import tamil700 from "./fonts/noto-tamil-700.ttf?url";
import { BiodataPdf } from "./BiodataPdf";
import type { PdfContent } from "./pdfContent";
import { breakWord } from "./pdfText";

/*
 * Loaded only when a family asks for a PDF: the PDF maker is large. The PDF is
 * made in the browser, so the biodata is not sent anywhere for it.
 */

const family = (name: string, regular: string, bold: string) =>
  Font.register({ family: name, fonts: [{ src: regular }, { src: bold, fontWeight: 700 }] });

// A font is downloaded only when the biodata has letters for it.
family("Latin", latin400, latin700);
family("Devanagari", devanagari400, devanagari700);
family("Tamil", tamil400, tamil700);
family("LatinSerif", serif700, serif700);
Font.registerHyphenationCallback(breakWord);

const SCALES = [1.2, 1.1, 1, 0.92, 0.84, 0.76, 0.68, 0.6];
const PHOTO_SIZE = 900;

/** A square JPEG. PDFs cannot hold every kind of picture a browser can. */
async function preparePhoto(url: string): Promise<string> {
  const image = new Image();
  image.crossOrigin = "anonymous";
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error("photo"));
    image.src = url;
  });
  const side = Math.min(image.naturalWidth, image.naturalHeight);
  const size = Math.min(side, PHOTO_SIZE);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context || !size) throw new Error("photo");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, size, size);
  context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, size, size);
  return canvas.toDataURL("image/jpeg", 0.9);
}

/** One A4 page. Null when the biodata is too long to be readable on one. */
export async function makePdf(content: PdfContent): Promise<Blob | null> {
  const photo = content.photoUrl ? await preparePhoto(content.photoUrl) : null;
  for (const scale of SCALES) {
    let pages = 0;
    const blob = await pdf(
      <BiodataPdf content={content} photo={photo} scale={scale} onPageCount={(count) => (pages = count)} />
    ).toBlob();
    if (pages === 1) return blob;
  }
  return null;
}
