// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { saveGoogleReturn, takeGoogleReturn } from "./googleReturn";

const auth = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock("./AuthContext", () => ({ useAuth: () => auth.current }));

const choices = { language: "hindi", role: "parent", dharm: "jain" } as const;
const cancelled = "error=access_denied&error_description=User+denied";
const at = (url: string) => window.history.replaceState(null, "", url);

beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn());
  window.sessionStorage.clear();
  at("/onboarding");
  saveGoogleReturn(choices);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("takeGoogleReturn", () => {
  it("restores the choices and leaves the answer in the URL for Supabase", () => {
    at("/#access_token=abc&refresh_token=def");
    expect(takeGoogleReturn()).toEqual({ ...choices, result: "signing_in" });
    expect(window.location.pathname).toBe("/onboarding");
    expect(window.location.hash).toBe("#access_token=abc&refresh_token=def");
  });

  it.each([`/?${cancelled}`, `/#${cancelled}`])("restores the choices after a cancelled sign-in (%s)", (url) => {
    at(url);
    expect(takeGoogleReturn()).toEqual({ ...choices, result: "failed" });
    expect(window.location.href).toBe(`${window.location.origin}/onboarding`);
  });

  it("restores the choices when the person presses Back at Google", () => {
    expect(takeGoogleReturn()).toEqual({ ...choices, result: "back" });
  });

  it("is read once, and saves nothing beyond the three choices and a time", () => {
    const saved = JSON.parse(window.sessionStorage.getItem("rishte:google-return") ?? "{}");
    expect(Object.keys(saved).sort()).toEqual(["at", "dharm", "language", "role"]);
    takeGoogleReturn();
    expect(takeGoogleReturn()).toBeNull();
  });

  it("does not move someone who opens another page", () => {
    at("/about");
    expect(takeGoogleReturn()).toBeNull();
    expect(window.location.pathname).toBe("/about");
  });

  it("ignores old or unreadable data", () => {
    vi.useFakeTimers({ now: Date.now() + 31 * 60 * 1000 });
    at("/#access_token=abc");
    expect(takeGoogleReturn()).toBeNull();
    window.sessionStorage.setItem("rishte:google-return", "{broken");
    expect(takeGoogleReturn()).toBeNull();
  });
});

describe("the onboarding screen after Google", () => {
  async function show(result: "signing_in" | "failed", authState: Record<string, unknown>) {
    vi.resetModules();
    const { store } = await import("../store");
    const { resumeAfterGoogle } = await import("../store/onboardingSlice");
    const { Onboarding } = await import("../pages/Onboarding");
    auth.current = { isConfigured: true, isLoading: false, user: null, ...authState };
    store.dispatch(resumeAfterGoogle({ ...choices, result }));
    const ui = () => <Provider store={store}><MemoryRouter><Onboarding /></MemoryRouter></Provider>;
    const view = render(ui());
    return { store, update: (next: Record<string, unknown>) => act(async () => {
      auth.current = { ...auth.current, ...next };
      view.unmount();
      render(ui());
    }) };
  }

  it("waits for the session, then moves on to the form with the choices kept", async () => {
    const { store, update } = await show("signing_in", { isLoading: true });
    expect(screen.getByRole("status")).toBeTruthy();
    await update({ isLoading: false, user: { id: "test-user" } });
    expect(store.getState().onboarding).toMatchObject({ ...choices, currentStep: "form", isAuthenticated: true });
  });

  it("stays on sign-in and explains a cancelled sign-in in the family's language", async () => {
    const { store } = await show("failed", {});
    expect(screen.getByRole("alert").textContent).toContain("Google से साइन इन पूरा नहीं हुआ");
    expect(store.getState().onboarding).toMatchObject({ ...choices, currentStep: "auth" });
  });

  it("explains when Google answered but no session came back", async () => {
    await show("signing_in", { isLoading: false });
    expect(screen.getByRole("alert")).toBeTruthy();
  });
});
