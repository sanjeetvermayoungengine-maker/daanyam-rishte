import type { HoroscopeDetails, SharePermissions } from "../store/bioDataSlice";
import type { ContactName } from "../services/shareService";
import type { Language } from "../store/onboardingSlice";
import { getBirthPlaceLabel, getComputedKundli } from "./horoscope";
import { normalizeSharePermissions } from "./sharePermissions";
import { english, joinNames, type TextKey, type Translate } from "../i18n/text";

/** Holds only the link: no name, birth details, caste, income or contact details. */
export function buildShareMessage(link: string, language: Language | null): string {
  if (language === "hindi") {
    return `नमस्ते,\n\nहम आपके परिवार के साथ विवाह के लिए एक बायोडाटा साझा कर रहे हैं। आप इसे यहाँ देख सकते हैं:\n${link}\n\nयह एक निजी लिंक है। आपके उत्तर की प्रतीक्षा रहेगी।`;
  }
  return `Namaste,\n\nWe are sharing a marriage biodata with your family. You can see it here:\n${link}\n\nThis is a private link. We look forward to hearing from you.`;
}

/** Opens WhatsApp with the message ready; the sender then picks the chat. */
export function getWhatsAppUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

function describeGotras(horoscope: HoroscopeDetails): "family gotras" | "gotra" | "" {
  if (horoscope.motherGotra || horoscope.dadiGotra || horoscope.naniGotra) return "family gotras";
  return horoscope.gotra ? "gotra" : "";
}

/** What there is to share when no kundli was made: only what the family typed. */
function listTypedHoroscope(horoscope: HoroscopeDetails, withBirthDetails: boolean): TextKey[] {
  const typed: Array<TextKey | ""> = [
    withBirthDetails && horoscope.birthTime ? "birth time" : "",
    withBirthDetails && getBirthPlaceLabel(horoscope) ? "birth place" : "",
    describeGotras(horoscope),
    horoscope.marsDosha ? "Mars dosha" : "",
  ];
  return typed.filter((name): name is TextKey => name !== "");
}

/** One line saying what the receiver will see. Pass photoCount and horoscope when they are known. */
export function describeWhatReceiverSees(
  input: Partial<SharePermissions>,
  photoCount = 1,
  horoscope?: HoroscopeDetails,
  contactName: ContactName = "phone and email",
  photosName: TextKey = photoCount > 1 ? "all {count} photos" : "photos",
  t: Translate = english,
  /** False when the biodata itself leaves income out. */
  showsIncome = true
): string {
  const permissions = normalizeSharePermissions(input);
  const shown: string[] = [];
  const hidden: string[] = [];

  (permissions.viewBasic ? shown : hidden).push(
    t(
      showsIncome
        ? "personal and family details, with date of birth and income"
        : "personal and family details, with date of birth"
    )
  );
  if (photoCount) (permissions.viewPhotos ? shown : hidden).push(t(photosName, { count: photoCount }));

  if (horoscope && !getComputedKundli(horoscope)) {
    if (permissions.viewHoroscopeSummary) {
      shown.push(...listTypedHoroscope(horoscope, permissions.viewHoroscopeBirthDetails).map((name) => t(name)));
    } else if (listTypedHoroscope(horoscope, true).length) {
      hidden.push(t("horoscope"));
    }
  } else if (permissions.viewDetailedKundli) {
    shown.push(t("full kundli with birth time and place"));
  } else if (permissions.viewHoroscopeSummary) {
    const extras = [
      permissions.viewHoroscopeBirthDetails ? t("birth time and place") : "",
      permissions.viewHoroscopeDasha ? t("dasha") : "",
    ].filter(Boolean);
    shown.push(
      extras.length
        ? t("horoscope summary with {extras}", { extras: joinNames(extras, t) })
        : t("horoscope summary")
    );
  } else {
    hidden.push(t("horoscope"));
  }

  // The list above already names the gotras when there is no kundli.
  if (horoscope && getComputedKundli(horoscope) && permissions.viewHoroscopeSummary) {
    const gotras = describeGotras(horoscope);
    if (gotras) shown.push(t(gotras));
  }
  (permissions.viewContact ? shown : hidden).push(t(contactName));

  const seen = t("They will see: {list}.", { list: shown.length ? shown.join("; ") : t("nothing yet") });
  return hidden.length ? `${seen} ${t("Hidden: {list}.", { list: hidden.join("; ") })}` : seen;
}
