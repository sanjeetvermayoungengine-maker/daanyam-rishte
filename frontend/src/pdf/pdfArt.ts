import blockprint from "../components/designs/ornaments/blockprint-page.svg";
import jaali from "../components/designs/ornaments/jaali.svg";
import toran from "../components/designs/ornaments/toran.svg";
import zari from "../components/designs/ornaments/zari.svg";
import type { TemplateId } from "../store/bioDataSlice";

/** In CSS pixels: an A4 page is 794 by 1123. A tile is repeated until it fills the picture. `page` is the colour behind it. */
type Ornament = { url: string; page: string; width: number; height: number; tile?: { width: number; height: number } };

const ornaments: Partial<Record<TemplateId, Ornament>> = {
  toran: { url: toran, page: "#fffdf7", width: 794, height: 200 },
  blockprint: { url: blockprint, page: "#fffefb", width: 794, height: 1123 },
  jaali: { url: jaali, page: "#0f4f43", width: 794, height: 227, tile: { width: 794 / 14, height: 794 / 14 } },
  zari: { url: zari, page: "#fffdfa", width: 140, height: 1123, tile: { width: 140, height: 192 } }
};

const SHARPNESS = 2.5;

/** The PDF maker cannot place an SVG file, so the ornament is drawn as a picture first. */
export async function drawArt(template: TemplateId): Promise<string | null> {
  const ornament = ornaments[template];
  if (!ornament) return null;
  const { url, page, width, height, tile = { width, height } } = ornament;
  const image = new Image();
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error("ornament"));
    image.src = url;
  });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * SHARPNESS);
  canvas.height = Math.round(height * SHARPNESS);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("ornament");
  context.fillStyle = page;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.scale(SHARPNESS, SHARPNESS);
  for (let y = 0; y < height; y += tile.height) {
    for (let x = 0; x < width - 1; x += tile.width) context.drawImage(image, x, y, tile.width, tile.height);
  }
  // A JPEG goes into the PDF as it is. A PNG has to be unpacked, which takes seconds on a phone.
  return canvas.toDataURL("image/jpeg", 0.92);
}
