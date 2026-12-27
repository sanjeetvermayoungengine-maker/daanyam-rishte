import { describe, expect, it } from "vitest";
import { getPdfContent } from "../pdf/pdfContent";
import { getSharePresetPermissions } from "../services/shareService";
import { bioDataReducer, defaultBioDataState, updatePersonalDetails, type BioDataState, type PersonalDetails } from "../store/bioDataSlice";
import type { ComputedKundliResult, ShareType } from "../store/bioDataSlice";
import { buildBiodataMessage } from "./biodataMessage";
import { getContentKey } from "./contentKey";
import { getIncome } from "./formHelpers";
import { describeWhatReceiverSees } from "./shareMessage";

/** Made up. */
const asha: BioDataState = {
  ...defaultBioDataState,
  personalDetails: {
    ...defaultBioDataState.personalDetails,
    fullName: "Asha Sharma", dob: "1999-03-12", phone: "9000000001", secondPhone: "9000000002", email: "asha@example.com",
    religion: "Hindu", caste: "Example community", height: "5'4\"", maritalStatus: "never_married", profession: "Accountant", education: "Bachelor's",
    degree: "B.Com, Example College, Jaipur", income: "Other", incomeDetails: "USD 60,000 a year",
    lookingFor: "A kind family\nin Jaipur", otherDetails: "Weight: 55 kg\n\n  <b>Likes</b> music  "
  },
  photos: { items: [{ id: "a", url: "whole", croppedUrl: "cropped", name: "", uploadedAt: "" }], primaryPhotoId: "a" },
  family: {
    ...defaultBioDataState.family,
    fatherName: "Ramesh Sharma", fatherOccupation: "Business", motherName: "Sunita Sharma", motherOccupation: "Homemaker",
    siblings: [
      { id: "1", name: "", occupation: "", relation: "brother", maritalStatus: "married" },
      { id: "2", name: "", occupation: "", relation: "brother", maritalStatus: "married" },
      { id: "3", name: "Meera", occupation: "Teacher", relation: "sister", maritalStatus: "not_married" },
      { id: "4", name: "", occupation: "", relation: "", maritalStatus: "" }
    ]
  },
  horoscope: { ...defaultBioDataState.horoscope, birthTime: "09:30", birthPlace: "Jaipur", gotra: "Kashyap", motherGotra: "Vatsa", dadiGotra: "Garg", naniGotra: "Kaushik" }
};
const withPerson = (change: Partial<PersonalDetails>, from = asha) => ({ ...from, personalDetails: { ...from.personalDetails, ...change } });
const write = (bioData = asha, amount: ShareType = "family", viewContact = false, link?: string) =>
  buildBiodataMessage(getPdfContent(bioData, { ...getSharePresetPermissions(amount), viewContact }), link);

describe("the WhatsApp message", () => {
  it("has one detail per line, in the order families use", () => {
    expect(write()).toBe(
      [
        "BIODATA", "Name: Asha Sharma", "Date of birth: 12 March 1999", "Birth place: Jaipur", "Height: 5'4\"",
        "Marital status: Never married", "Caste: Example community", "Education: B.Com, Example College, Jaipur", "Work: Accountant",
        "Income: USD 60,000 a year", "Father: Ramesh Sharma (Business)", "Mother: Sunita Sharma (Homemaker)",
        "Brother: 2, married", "Sister: Meera (Teacher), not married",
        "Gotra", "Self: Kashyap", "Mother: Vatsa", "Dadi: Garg", "Nani: Kaushik",
        "Looking for: A kind family in Jaipur", "Weight: 55 kg", "<b>Likes</b> music", "",
        "Made free on Rishte: rishte.daanyam.in"
      ].join("\n")
    );
  });

  it("has Hindi headings when the family chose them", () => {
    const text = write({ ...asha, headingLanguage: "hindi" });
    expect(text).toMatch(/^बायोडाटा\nनाम: Asha Sharma\nजन्म तिथि: 12 मार्च 1999\n/);
    expect(text).toContain("वैवाहिक स्थिति: अविवाहित\nजाति: Example community\nशिक्षा: ");
    expect(text).toContain("गोत्र\nस्वयं: Kashyap\nमाता: Vatsa\nदादी: Garg\nनानी: Kaushik");
    expect(text).toMatch(/Rishte पर मुफ़्त बनाया गया: rishte\.daanyam\.in$/);
  });

  it("leaves both phone numbers out until they are added, and never has the email", () => {
    expect(write()).not.toMatch(/9000000001|9000000002/);
    expect(write(asha, "family", true)).toContain("Phone: 9000000001\nSecond phone number: 9000000002\n");
    expect(write(asha, "family", true)).not.toContain("asha@example.com");
  });

  it("hides what the PDF hides", () => {
    expect(write(asha, "broker")).not.toContain("Jaipur\nHeight");
    expect(write(asha, "broker")).toContain("Self: Kashyap");
    const kundli = write(asha, "horoscope_only");
    expect(kundli).toMatch(/^KUNDLI\n/);
    expect(kundli).toContain("Birth time: 09:30");
    expect(kundli).not.toMatch(/Asha|Ramesh|USD|Weight|kind family|Never married|B\.Com|community/);
  });

  it("never has the religion or rashi, and the caste only when it is filled in", () => {
    const { computedKundli } = asha.horoscope;
    const result = { rashi: "vrischika", nakshatra: "hasta", pada: 2, lagna: "tula", dashaSummary: null } as ComputedKundliResult;
    const withKundli = { ...asha, horoscope: { ...asha.horoscope, computedKundli: { ...computedKundli, status: "ready" as const, result } } };
    expect(write(withKundli)).not.toMatch(/religion|hindu|rashi|vrischika/i);
    expect(write(withKundli, "horoscope_only")).toContain("Rashi: Vrischika");
    expect(write(withPerson({ caste: " " }))).not.toContain("Caste");
  });

  it("adds the link only when it is given", () => {
    expect(write()).not.toContain("/share/");
    expect(write(asha, "family", false, "https://rishte.daanyam.in/share/t")).toContain("\n\nPrivate link: https://rishte.daanyam.in/share/t\n\nMade free");
  });

  it("leaves out empty details, and is not made when nothing is left", () => {
    const only = withPerson({ fullName: "Asha", education: "Bachelor's" }, defaultBioDataState);
    expect(write(only)).toBe("BIODATA\nName: Asha\nEducation: Bachelor's\n\nMade free on Rishte: rishte.daanyam.in");
    expect(write({ ...only, horoscope: { ...only.horoscope, gotra: "Garg" } })).toContain("\nGotra: Garg\n");
    expect(write(defaultBioDataState)).toBeNull();
  });
});

describe("income", () => {
  it("is not in the message or its description when the family would rather not say", () => {
    const quiet = withPerson({ income: "Prefer not to say", incomeDetails: "" });
    expect(write(quiet)).not.toMatch(/income|not to say/i);
    expect(getIncome(quiet.personalDetails)).toBeNull();
    const family = getSharePresetPermissions("family");
    const described = describeWhatReceiverSees(family, 1, undefined, undefined, undefined, undefined, false);
    expect(described).toContain("with date of birth;");
    expect(described).not.toContain("income");
    expect(describeWhatReceiverSees(family)).toContain("date of birth and income");
  });

  it("forgets the family's own words when they pick something else, so a link never carries them", () => {
    const next = bioDataReducer(asha, updatePersonalDetails({ income: "Prefer not to say" }));
    expect(next.personalDetails.incomeDetails).toBe("");
    expect(bioDataReducer(asha, updatePersonalDetails({ caste: "x" })).personalDetails.incomeDetails).toBe("USD 60,000 a year");
  });
});

describe("links made before these details", () => {
  const { secondPhone: _a, maritalStatus: _b, degree: _c, incomeDetails: _d, lookingFor: _e, otherDetails: _f, ...older } = defaultBioDataState.personalDetails;
  const before = { ...defaultBioDataState, personalDetails: { ...older, fullName: "Asha Example", income: "5-10 LPA" } };

  it("do not look out of date until one is filled in", () => {
    // The key the site gave this biodata before the details existed.
    expect(getContentKey(before)).toBe("1xlva9jp8m4");
    expect(getContentKey(withPerson({}, { ...before, personalDetails: { ...defaultBioDataState.personalDetails, ...before.personalDetails } }))).toBe("1xlva9jp8m4");
    for (const change of [{ secondPhone: "9000000002" }, { maritalStatus: "divorced" as const }, { otherDetails: "x" }]) {
      expect(getContentKey(withPerson(change, before))).not.toBe("1xlva9jp8m4");
    }
    expect(getContentKey(withPerson({ degree: "x" }, before))).not.toBe(getContentKey(withPerson({ lookingFor: "x" }, before)));
  });

  it("can still be written as a message", () => {
    expect(write(before)).toContain("Name: Asha Example\nIncome: 5-10 LPA");
  });
});
