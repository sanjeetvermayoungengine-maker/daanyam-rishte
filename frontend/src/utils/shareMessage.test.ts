import { describe, expect, it } from "vitest";
import { getSharePresetPermissions } from "../services/shareService";
import type { HoroscopeDetails } from "../store/bioDataSlice";
import { buildShareMessage, describeWhatReceiverSees, getWhatsAppUrl } from "./shareMessage";

const link = "https://rishte.daanyam.in/share/abc";

describe("WhatsApp message", () => {
  it("is in Hindi for Hindi families and English otherwise, always with the link", () => {
    expect(buildShareMessage(link, "hindi")).toContain("नमस्ते");
    for (const language of ["english", "tamil", null] as const) {
      expect(buildShareMessage(link, language)).toContain("Namaste");
    }
    expect(buildShareMessage(link, "hindi")).toContain(link);
  });

  it("survives the trip through the WhatsApp URL", () => {
    const message = buildShareMessage(link, "hindi");
    const url = new URL(getWhatsAppUrl(message));
    expect(url.origin + url.pathname).toBe("https://wa.me/");
    expect(url.searchParams.get("text")).toBe(message);
  });
});

describe("describeWhatReceiverSees", () => {
  it("is honest about the Family preset", () => {
    const line = describeWhatReceiverSees(getSharePresetPermissions("family"));
    expect(line).toContain("date of birth");
    expect(line).toContain("full kundli with birth time and place");
    expect(line).toContain("Hidden: phone and email.");
  });

  it("lists what other presets hide, and skips photos when there are none", () => {
    expect(describeWhatReceiverSees(getSharePresetPermissions("private"))).toMatch(/Hidden: photos; horoscope; phone/);
    expect(describeWhatReceiverSees(getSharePresetPermissions("private"), false)).not.toContain("photos");
  });

  it("never promises a kundli, birth time or place that is not there", () => {
    const empty = { dob: "1996-02-03", birthTime: "", birthPlace: "", selectedBirthPlaceLabel: "", gotra: "", marsDosha: "", computedKundli: { status: "idle", error: null, result: null } } as unknown as HoroscopeDetails;
    const typed = { ...empty, birthPlace: "Nashik", gotra: "Kashyap" };
    const family = getSharePresetPermissions("family");

    expect(describeWhatReceiverSees(family, false, empty)).not.toMatch(/kundli|horoscope|birth time|place/);
    expect(describeWhatReceiverSees(family, false, typed)).toContain("; birth place; gotra.");
    expect(describeWhatReceiverSees({ viewHoroscopeSummary: true }, false, typed)).not.toContain("birth place");
    expect(describeWhatReceiverSees(getSharePresetPermissions("private"), false, typed)).toContain("Hidden: horoscope;");

    const made = { ...typed, computedKundli: { status: "ready", error: null, result: { rashi: "Kanya" } } } as unknown as HoroscopeDetails;
    expect(describeWhatReceiverSees(family, false, made)).toContain("full kundli with birth time and place");
  });
});
