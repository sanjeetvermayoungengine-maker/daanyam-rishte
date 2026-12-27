import { expect, it } from "vitest";
import { isAvoidedForWeddings } from "./avoidedWeddingDates";
import { renderContentRoute } from "./prerenderEntry";

it.each([
  ["2026-01-14", true], ["2026-01-15", false],
  ["2026-05-16", false], ["2026-05-17", true], ["2026-06-15", true], ["2026-06-16", false],
  ["2026-11-20", true], ["2026-11-21", false],
  ["2026-12-15", false], ["2026-12-16", true],
])("%s avoided: %s", (date, avoided) => expect(isAvoidedForWeddings(date)).toBe(avoided));

it("the 2026 page lists no date it tells families to avoid", () => {
  const html = renderContentRoute("/vivah-muhurat/2026");
  const dates = [...html.matchAll(/<td>\w{3},? (\d+ \w{3,4})<\/td>/g)].map(([, date]) => date);
  expect(dates.length).toBeGreaterThan(50);
  expect(dates).not.toContain("25 Dec");
  expect(dates).not.toContain("20 May");
  expect(dates).not.toContain("10 Nov");
  expect(dates).toContain("24 Nov");
});
