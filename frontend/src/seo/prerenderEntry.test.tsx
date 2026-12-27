import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderContentRoute } from "./prerenderEntry";
import { SEO_ROUTES } from "./routes";

const pictures = (html: string) => html.match(/<img [^>]*class="illustration[^>]*>/g) ?? [];

describe("prerendered pictures", () => {
  it("loads the homepage top picture first and the next one lazily", () => {
    const [top, second, ...rest] = pictures(renderContentRoute("/"));
    expect(top).toContain("photo-960.webp 960w");
    expect(top).toContain("A mother holds a phone out of her daughter&#x27;s reach");
    expect(top).toMatch(/loading="eager".*fetchpriority="high"/);
    expect(top).toMatch(/width="960".*height="1200"/);
    expect(second).toContain("kerala-breakfast");
    expect(second).toContain('loading="lazy"');
    expect(rest).toEqual([]);
  });

  it.each([
    ["/kundli-milan", "kundli-milan"],
    ["/kundli-milan/manglik", "kundli-milan"],
    ["/biodata-format", "height"],
    ["/biodata-format/hindi", "height"],
    ["/biodata-format/muslim", "chairs"],
    ["/biodata-format/sikh", "chairs"],
    ["/wedding-checklist", "wedding-list"],
    ["/wedding-checklist/biodata", "wedding-list"],
  ])("%s has one %s picture with alt text", (path, name) => {
    const found = pictures(renderContentRoute(path));
    expect(found).toHaveLength(1);
    expect(found[0]).toContain(`/illustrations/${name}-480.webp`);
    expect(found[0]).toMatch(/ alt="[^"]{20,}"/);
  });

  it("only points at files that exist", () => {
    for (const { path } of SEO_ROUTES) {
      for (const [file] of renderContentRoute(path).matchAll(/\/illustrations\/[\w-]+\.webp/g)) {
        expect(existsSync(`public${file}`), file).toBe(true);
      }
    }
  });
});

describe("prerendered structured data", () => {
  const blocks = (html: string) =>
    [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(([, json]) => JSON.parse(json));

  it("is in the HTML itself, for crawlers that run no JavaScript", () => {
    const [faq] = blocks(renderContentRoute("/biodata-format"));
    expect(faq["@type"]).toBe("FAQPage");
    expect(faq.mainEntity.length).toBeGreaterThan(3);
    expect(blocks(renderContentRoute("/blog/horoscope-privacy"))[0]["@type"]).toBe("Article");
  });
});

it.each(["/about", "/contact", "/privacy"])("%s is prerendered with its text", (path) => {
  expect(renderContentRoute(path)).toMatch(/<h1[^>]*>[^<]+<\/h1>/);
});
