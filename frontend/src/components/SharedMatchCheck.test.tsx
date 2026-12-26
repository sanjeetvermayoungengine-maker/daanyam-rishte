// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { store } from "../store";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ShareMatch } from "../services/matchApi";
import { SharedMatchCheck } from "./SharedMatchCheck";

const post = vi.hoisted(() => vi.fn());
const search = vi.hoisted(() => vi.fn());
const track = vi.hoisted(() => vi.fn());
vi.mock("../services/api", () => ({ api: { post } }));
vi.mock("../services/geocodingApi", () => ({ searchBirthPlacesApi: search }));
vi.mock("../analytics/analytics", () => ({ track }));

const town = (state: string, latitude: number) => ({
  displayName: "Aurangabad", latitude, longitude: 75.3, country: "India", region: null, state,
  confidence: 1, timezone: "Asia/Kolkata",
});
const result = (over: Partial<ShareMatch> = {}) => ({
  data: { match: { total: 26.5, max: 36, nadiDosha: false, manglik: "neither", verdict: "A strong match on gun milan.", ...over } },
});
const refuse = (data: object) => post.mockRejectedValue({ response: { data } });

beforeEach(() => {
  track.mockReset();
  post.mockReset().mockResolvedValue(result());
  search.mockReset().mockResolvedValue([town("Maharashtra", 19.87), town("Bihar", 24.75)]);
  render(
    <Provider store={store}>
      <MemoryRouter><SharedMatchCheck token="test-token" name="Asha" missing={[]} /></MemoryRouter>
    </Provider>
  );
});
afterEach(cleanup);

const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = () => fireEvent.click(screen.getByRole("button", { name: "Check the match" }));

async function fill() {
  fireEvent.click(screen.getByRole("button", { name: "Groom" }));
  type(/birth date/, "1996-02-23");
  type(/Birth time/, "18:52");
  type(/Birth place/, "Aurangabad");
  fireEvent.click(await screen.findByRole("button", { name: /Bihar/ }));
}

it("sends the details in the body, then shows the result and the two next steps", async () => {
  await fill();
  expect(screen.getByText("Asha is the bride.")).toBeTruthy();
  submit();
  expect((await screen.findByRole("heading", { name: "26.5 out of 36" })).ownerDocument.activeElement?.tagName).toBe("H2");
  expect(post).toHaveBeenCalledWith("/api/rishte/shares/test-token/match", {
    childIs: "groom",
    birth: { date: "1996-02-23", time: "18:52", latitude: 24.75, longitude: 75.3, timezone: "Asia/Kolkata" },
  });
  const patrika = new URL(screen.getByRole("link", { name: /Match Patrika, ₹299/ }).getAttribute("href") ?? "");
  expect(Object.fromEntries(patrika.searchParams)).toEqual({
    utm_source: "rishte", utm_medium: "shared_biodata", utm_campaign: "match_patrika",
  });
  expect(screen.getByRole("link", { name: "Make your child's biodata, free" })).toBeTruthy();
});

it("tells analytics only that a match was checked", async () => {
  await fill();
  submit();
  await screen.findByText("Not present");
  expect(track.mock.calls).toEqual([
    ["rishte_match_submitted", { placement: "shared_biodata" }],
    ["rishte_match_result_viewed", { placement: "shared_biodata" }],
  ]);
});

it("asks for every missing detail, and never picks between two towns", async () => {
  type(/Birth place/, "Aurangabad");
  await screen.findByRole("button", { name: /Bihar/ });
  submit();
  for (const text of [/Choose one/, /Add the birth date/, /Add the birth time/, /tap it in the list/]) {
    expect(screen.getByText(text)).toBeTruthy();
  }
  expect(post).not.toHaveBeenCalled();
  expect(track).not.toHaveBeenCalled();
});

it("keeps the details when the family goes back to change them", async () => {
  await fill();
  submit();
  fireEvent.click(await screen.findByRole("button", { name: "Change the birth details" }));
  expect((screen.getByLabelText(/Birth time/) as HTMLInputElement).value).toBe("18:52");
  expect((screen.getByLabelText(/Birth place/) as HTMLInputElement).value).toBe("Aurangabad");
});

it.each([
  ["both", /reads as balanced/],
  ["one", /in one chart\. Worth a closer look/],
  ["unknown", /couldn't read this/],
] as const)("words Manglik calmly when %s", async (manglik, text) => {
  post.mockResolvedValue(result({ manglik }));
  await fill();
  submit();
  expect(await screen.findByText(text)).toBeTruthy();
});

it("names what the shared biodata is missing and falls back to Daanyam", async () => {
  refuse({ code: "shared_details_missing", missing: ["time", "place"] });
  await fill();
  submit();
  expect(await screen.findByText(/Asha's biodata doesn't have the birth time and birth place yet/)).toBeTruthy();
  expect(screen.getByRole("link", { name: "Check the match on Daanyam" })).toBeTruthy();
});

it.each([
  [{ code: "rate_limited" }, /many checks in the last hour/],
  [{ code: "revoked" }, /changed or ended this link/],
  [{ code: "unavailable" }, /couldn't check the match just now/],
  ["<html>404</html>", /couldn't check the match just now/],
])("explains a refusal of %o", async (data, text) => {
  refuse(data as object);
  await fill();
  submit();
  expect(await screen.findByText(text)).toBeTruthy();
  expect(track).toHaveBeenCalledTimes(1);
});
