import { describe, expect, it } from "vitest";
import { getSharePresetPermissions } from "../services/shareService";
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
});
