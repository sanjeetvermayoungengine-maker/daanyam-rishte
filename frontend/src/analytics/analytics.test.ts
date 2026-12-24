// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sdk = vi.hoisted(() => ({ init: vi.fn(), capture: vi.fn() }));
vi.mock("posthog-js/dist/module.slim.no-external", () => ({ default: sdk }));

const flush = () => new Promise((resolve) => setTimeout(resolve, 20));

beforeEach(() => {
  vi.resetModules();
  sdk.init.mockClear();
  sdk.capture.mockClear();
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.stubEnv("VITE_POSTHOG_PROJECT_TOKEN", "phc_test");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("analytics", () => {
  it("sends and stores nothing without a token", async () => {
    vi.stubEnv("VITE_POSTHOG_PROJECT_TOKEN", "");
    window.history.replaceState(null, "", "/?utm_source=rishte");
    const { startAnalytics, trackPageview } = await import("./analytics");
    const { markGoogleLoginPending } = await import("./googleLoginMarker");
    startAnalytics();
    trackPageview();
    markGoogleLoginPending();
    await flush();
    expect(sdk.init).not.toHaveBeenCalled();
    expect(sdk.capture).not.toHaveBeenCalled();
    expect(window.sessionStorage.length).toBe(0);
  });

  it("does nothing without a window (prerender)", async () => {
    const { startAnalytics, trackPageview } = await import("./analytics");
    vi.stubGlobal("window", undefined);
    startAnalytics();
    trackPageview();
    vi.unstubAllGlobals();
    await flush();
    expect(sdk.init).not.toHaveBeenCalled();
  });

  it("keeps the first UTM tags and attaches them to later events", async () => {
    window.history.replaceState(null, "", "/?utm_source=whatsapp&utm_medium=share&utm_campaign=first");
    const { trackPageview, track, getOnboardingSource } = await import("./analytics");
    trackPageview();
    window.history.replaceState(null, "", "/onboarding?utm_source=rishte&utm_campaign=create_own");
    expect(getOnboardingSource()).toBe("create_own");
    track("rishte_share_sent", { channel: "copy" });
    await flush();
    expect(sdk.init).toHaveBeenCalledTimes(1);
    expect(sdk.capture.mock.calls[1][1]).toMatchObject({
      channel: "copy", utm_source: "whatsapp", utm_medium: "share", utm_campaign: "first",
    });
  });

  it("starts cookieless with every automatic capture off", async () => {
    const { analyticsConfig } = await import("./analytics");
    expect(analyticsConfig("rishte.daanyam.in")).toMatchObject({
      persistence: "memory", autocapture: false, capture_heatmaps: false, capture_exceptions: false,
      capture_performance: false, disable_session_recording: true, disable_surveys: true,
      advanced_disable_flags: true, disable_external_dependency_loading: true,
    });
  });
});
