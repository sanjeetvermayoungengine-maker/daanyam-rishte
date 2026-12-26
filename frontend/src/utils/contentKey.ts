import { defaultBioDataState, type BioDataState } from "../store/bioDataSlice";

/** cyrb53: a short, fast hash. It only tells two biodatas apart; it protects nothing. */
function hash(text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

/**
 * Changes when something a family can see on the biodata changes. The page they
 * are on, a photo saved smaller and a kundli being worked out do not count.
 */
export function getContentKey({ personalDetails, photos, family, horoscope, template, headingLanguage }: BioDataState): string {
  const { computedKundli, ...birth } = horoscope;
  const { rawEngineResponse: _raw, ...kundli } = computedKundli.result ?? { rawEngineResponse: null };
  return hash(
    JSON.stringify([
      personalDetails,
      family,
      birth,
      kundli,
      template,
      photos.primaryPhotoId,
      photos.items.map(({ id, crop }) => [id, crop]),
      // Only when it is not English, or every link made before this would look out of date.
      ...(headingLanguage === "hindi" ? [headingLanguage] : [])
    ])
  );
}

const emptyKey = getContentKey(defaultBioDataState);

export const hasContent = (bioData: BioDataState) => getContentKey(bioData) !== emptyKey;
