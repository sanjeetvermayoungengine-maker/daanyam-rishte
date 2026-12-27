// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { LandingPage } from "./LandingPage";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("plays the launch video in English, or in Hindi when asked", () => {
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
  render(<MemoryRouter><LandingPage /></MemoryRouter>);
  const video = screen.getByLabelText(/English captions/);
  expect(video.getAttribute("src")).toBe("/video/rishte-launch-en.mp4");
  expect(video.getAttribute("preload")).toBe("none");

  fireEvent.click(screen.getByRole("button", { name: "हिंदी" }));
  expect(screen.getByLabelText(/Hindi captions/).getAttribute("src")).toBe("/video/rishte-launch-hi.mp4");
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
