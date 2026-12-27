import { describe, expect, it } from "vitest";
import { cleanEvent, cleanPath, cleanUrl, safeSlug } from "./cleanEvent";

const TOKEN = "0123456789abcdef0123456789abcdef";
const HOST = "rishte.daanyam.in";
const ORIGIN = `https://${HOST}`;
const event = (properties: Record<string, unknown>, name = "$pageview") =>
  ({ uuid: "u1", event: name, properties, $set_once: { $initial_current_url: `${ORIGIN}/share/${TOKEN}` } }) as never;

describe("share tokens", () => {
  it("never get through in any URL, path, referrer, unknown or person property", () => {
    const share = `${ORIGIN}/share/${TOKEN}`;
    const out = cleanEvent(event({
      token: "phc_test",
      $current_url: `${share}?utm_source=x#frag`,
      $pathname: `/share/${TOKEN}`,
      $referrer: share,
      $session_entry_url: share,
      $session_entry_pathname: `/share/${TOKEN}`,
      $prev_pageview_pathname: `/share/${TOKEN}`,
      $initial_person_info: { u: share, r: share },
      title: TOKEN,
      utm_campaign: TOKEN,
      source: TOKEN,
      $set: { url: share },
    }), HOST);
    expect(JSON.stringify(out)).not.toContain(TOKEN);
    expect(out?.properties).toMatchObject({
      token: "phc_test",
      $current_url: `${ORIGIN}/share/:token`,
      $pathname: "/share/:token",
      $referrer: `${ORIGIN}/share/:token`,
    });
  });

  it.each([`/share/${TOKEN}/`, `/Share/${TOKEN}`, `//share/${TOKEN}`, `/share/${TOKEN}/og`, `/x/share/${TOKEN}`, `/api/rishte/shares/${TOKEN}`])(
    "are removed from %s",
    (path) => expect(cleanPath(path)).not.toContain(TOKEN),
  );
});

describe("cleanEvent", () => {
  it("drops login keys from the hash and everything in the query", () => {
    expect(cleanUrl(`${ORIGIN}/?code=abc&email=a@b.co#access_token=secret`, HOST)).toBe(`${ORIGIN}/`);
  });

  it("keeps only the origin of other sites", () => {
    expect(cleanUrl("https://www.google.com/search?q=asha+sharma", HOST)).toBe("https://www.google.com/");
  });

  it("drops biodata fields and unknown properties", () => {
    const out = cleanEvent(event({
      fullName: "Asha Example", phone: "9800000000", recipient: "Example family", label: "Aunt",
      template: "modern", has_photo: true, has_kundli: "Asha",
    }, "rishte_biodata_completed"), HOST);
    expect(out?.properties).toEqual({ $geoip_disable: true, $host: HOST, template: "modern", has_photo: true });
  });

  it("strips birth details and results from the match events", () => {
    for (const name of ["rishte_match_submitted", "rishte_match_result_viewed"]) {
      const out = cleanEvent(event({
        placement: "shared_biodata", date: "1996-02-23", time: "18:52", latitude: 24.75, birth: { place: "Example" },
        total: 26.5, nadiDosha: true, manglik: "one", verdict: "A good match", $current_url: `${ORIGIN}/share/${TOKEN}`,
      }, name), HOST);
      expect(out?.properties).toEqual({
        $geoip_disable: true, $host: HOST, placement: "shared_biodata",
        $current_url: `${ORIGIN}/share/:token`, $pathname: "/share/:token",
      });
    }
  });

  it("drops events that are not on the list", () => {
    for (const name of ["$autocapture", "$exception", "$snapshot", "$identify", "$pageleave", "$web_vitals"]) {
      expect(cleanEvent(event({}, name), HOST)).toBeNull();
    }
  });

  it("keeps known routes and hides unknown ones", () => {
    expect(cleanPath("/kundli-milan/manglik")).toBe("/kundli-milan/manglik");
    expect(cleanPath("/onboarding/")).toBe("/onboarding");
    expect(cleanPath("/asha-example")).toBe("/other");
  });

  it("rejects slugs that could be personal", () => {
    for (const bad of ["Asha Example", "a@b.co", "+919800000000", "9800000000", TOKEN, "", null]) {
      expect(safeSlug(bad)).toBeUndefined();
    }
    expect(safeSlug("create_own")).toBe("create_own");
  });
});

it("counts how a message was sent and nothing of what it says", () => {
  const sent = (method: string) => cleanEvent(event({ method, text: "Asha Example" }, "rishte_text_shared"), HOST);
  expect(sent("photo_and_text")?.properties.method).toBe("photo_and_text");
  expect(JSON.stringify(sent("Name: Asha Example"))).not.toContain("Asha");
});
