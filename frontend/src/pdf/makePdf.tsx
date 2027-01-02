import { Font, pdf } from "@react-pdf/renderer";
import cormorant from "./fonts/cormorant-garamond-600.ttf?url";
import eczar400 from "./fonts/eczar-400.ttf?url";
import eczar700 from "./fonts/eczar-700.ttf?url";
import laila from "./fonts/laila-700.ttf?url";
import marcellus from "./fonts/marcellus-400.ttf?url";
import rozha from "./fonts/rozha-one-400.ttf?url";
import devanagari400 from "./fonts/noto-devanagari-400.ttf?url";
import devanagari700 from "./fonts/noto-devanagari-700.ttf?url";
import latin400 from "./fonts/noto-latin-400.ttf?url";
import latin700 from "./fonts/noto-latin-700.ttf?url";
import serif700 from "./fonts/noto-latin-serif-700.ttf?url";
import tamil400 from "./fonts/noto-tamil-400.ttf?url";
import tamil700 from "./fonts/noto-tamil-700.ttf?url";
import { BiodataPdf } from "./BiodataPdf";
import { drawArt } from "./pdfArt";
import type { PdfContent } from "./pdfContent";
import { breakWord } from "./pdfText";
import { drawPhoto } from "../utils/photoFile";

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
family("Laila", laila, laila);
family("Eczar", eczar400, eczar700);
family("CormorantGaramond", cormorant, cormorant);
family("Marcellus", marcellus, marcellus);
family("RozhaOne", rozha, rozha);
Font.registerHyphenationCallback(breakWord);

const SCALES = [1.2, 1.1, 1, 0.92, 0.84, 0.76, 0.68, 0.6];

/** One A4 page. Null when the biodata is too long to be readable on one. */
export async function makePdf(content: PdfContent): Promise<Blob | null> {
  const photo = content.photoUrl ? (await drawPhoto(content.photoUrl)).toDataURL("image/jpeg", 0.9) : null;
  // A biodata without its border is better than no PDF.
  const art = await drawArt(content.template).catch(() => null);
  for (const scale of SCALES) {
    let pages = 0;
    const blob = await pdf(
      <BiodataPdf content={content} photo={photo} art={art} scale={scale} onPageCount={(count) => (pages = count)} />
    ).toBlob();
    if (pages === 1) return blob;
  }
  return null;
}
