// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { LandingPage } from "./LandingPage";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("offers one free plan and nothing that is not built", async () => {
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
  render(<MemoryRouter><LandingPage /></MemoryRouter>);
  const promises = /₹\s*[1-9]|\/mo\b|unlimited|priority support|\d+ (private )?share links|no account/i;
  expect(document.body.textContent).not.toMatch(promises);
  expect(screen.getByText(/PDF download, one A4 page/)).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "For Matchmakers" }));
  expect(await screen.findByText(/It is not ready yet/)).toBeTruthy();
  expect(document.body.textContent).not.toMatch(promises);
});
