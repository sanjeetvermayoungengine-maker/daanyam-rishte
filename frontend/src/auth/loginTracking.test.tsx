// @vitest-environment jsdom
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Listener = (event: string, session: unknown) => void;
const fake = vi.hoisted(() => ({
  listeners: new Set<(event: string, session: unknown) => void>(),
  session: { user: { id: "test-user" } },
  capture: vi.fn(),
  verifyError: null as null | { message: string },
}));

vi.mock("posthog-js/dist/module.slim.no-external", () => ({ default: { init: vi.fn(), capture: fake.capture } }));
vi.mock("../services/api", () => ({
  api: { post: vi.fn(async () => ({ data: { success: true, token_hash: "hash", email: "" } })) },
}));
vi.mock("../services/supabase", () => ({
  isSupabaseConfigured: () => true,
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange: (listener: Listener) => {
        fake.listeners.add(listener);
        return { data: { subscription: { unsubscribe: () => fake.listeners.delete(listener) } } };
      },
      signInWithOAuth: async () => ({ error: null }),
      verifyOtp: async () => {
        if (!fake.verifyError) emitSignedIn();
        return { error: fake.verifyError };
      },
    },
  },
}));

function emitSignedIn() {
  fake.listeners.forEach((listener) => listener("SIGNED_IN", fake.session));
}
const logins = () => fake.capture.mock.calls.filter(([name]) => name === "rishte_login_completed");
const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 30)); });

beforeEach(() => {
  vi.stubEnv("VITE_POSTHOG_PROJECT_TOKEN", "phc_test");
  vi.stubGlobal("scrollTo", vi.fn());
  fake.capture.mockClear();
  fake.listeners.clear();
  fake.verifyError = null;
  window.sessionStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

async function renderAuth() {
  const { AuthProvider, useAuth } = await import("./AuthContext");
  const ref: { auth?: ReturnType<typeof useAuth> } = {};
  function Probe() {
    ref.auth = useAuth();
    return null;
  }
  render(<AuthProvider><Probe /></AuthProvider>);
  await settle();
  return ref as { auth: ReturnType<typeof useAuth> };
}

describe("rishte_login_completed", () => {
  it("is sent once for a phone login, even when SIGNED_IN repeats", async () => {
    const ref = await renderAuth();
    await act(async () => { await ref.auth.verifyOtp("9800000000", "123456", 1); });
    act(() => { emitSignedIn(); emitSignedIn(); });
    await settle();
    expect(logins().map(([, props]) => props.method)).toEqual(["phone_otp"]);
  });

  it("is sent once as phone when a Google attempt was abandoned first", async () => {
    const ref = await renderAuth();
    await act(async () => { await ref.auth.signInWithGoogle(); });
    await act(async () => { await ref.auth.verifyOtp("9800000000", "123456", 1); });
    await settle();
    expect(logins().map(([, props]) => props.method)).toEqual(["phone_otp"]);
  });

  it("is not sent when verification fails or a session is only restored", async () => {
    fake.verifyError = { message: "expired" };
    const ref = await renderAuth();
    await act(async () => { await ref.auth.verifyOtp("9800000000", "123456", 1); });
    act(() => emitSignedIn());
    await settle();
    expect(logins()).toHaveLength(0);
  });

  it("is sent once for Google in the real app, which has a single auth listener", async () => {
    document.body.innerHTML = '<div id="root"></div>';
    window.history.replaceState(null, "", "/privacy");
    const { markGoogleLoginPending } = await import("../analytics/googleLoginMarker");
    markGoogleLoginPending();
    await act(async () => { await import("../main"); });
    await waitFor(() => expect(fake.listeners.size).toBe(1));
    act(() => { emitSignedIn(); emitSignedIn(); emitSignedIn(); });
    await settle();
    expect(logins().map(([, props]) => props.method)).toEqual(["google"]);
  });
});
