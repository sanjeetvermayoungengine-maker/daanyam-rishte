import type { Language } from "../../store/onboardingSlice";

/** Text added with the new look. Moves into strings.ts once the growth work on that file has merged. */
const DESIGN_STRINGS = {
  english: {
    success_eyebrow: "Saved",
    success_heading: (name: string) => `${name}'s basics are saved.`,
    success_sub: "Next, add photos, family and birth details. Then choose a design and share it.",
    dashboard: "Go to dashboard",
  },
  hindi: {
    success_eyebrow: "सहेजा गया",
    success_heading: (name: string) => `${name} की मुख्य जानकारी सहेज ली गई है।`,
    success_sub: "अब फ़ोटो, परिवार और जन्म की जानकारी जोड़ें। फिर डिज़ाइन चुनें और साझा करें।",
    dashboard: "डैशबोर्ड पर जाएँ",
  },
  tamil: {
    success_eyebrow: "சேமிக்கப்பட்டது",
    success_heading: (name: string) => `${name}: அடிப்படை விவரங்கள் சேமிக்கப்பட்டன.`,
    success_sub: "அடுத்து புகைப்படங்கள், குடும்பம், பிறப்பு விவரங்களைச் சேர்க்கவும். பிறகு வடிவமைப்பைத் தேர்ந்தெடுத்துப் பகிரவும்.",
    dashboard: "டாஷ்போர்டுக்குச் செல்லவும்",
  },
};

export function getDesignStrings(language: Language) {
  return DESIGN_STRINGS[language] || DESIGN_STRINGS.english;
}
