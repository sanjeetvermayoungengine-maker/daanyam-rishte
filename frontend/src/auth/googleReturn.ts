import type { Dharm, Language, Role } from "../store/onboardingSlice";

/**
 * Google sign-in leaves the site, which wipes the in-memory onboarding state.
 * The choices made so far wait in sessionStorage and are read once on return.
 *
 * Google still returns to the site root, the address already in use, so
 * Supabase's redirect list needs no new entry. We move to /onboarding here.
 */
const KEY = "rishte:google-return";
const MAX_AGE_MS = 30 * 60 * 1000;

export type OnboardingChoices = { language: Language | null; role: Role | null; dharm: Dharm | null };
/** "back": the person pressed Back at Google, so there is no answer in the URL. */
export type GoogleReturn = OnboardingChoices & { result: "signing_in" | "failed" | "back" };

const oneOf = <T extends string>(value: unknown, allowed: readonly T[]): T | null =>
  allowed.includes(value as T) ? (value as T) : null;

export function saveGoogleReturn({ language, role, dharm }: OnboardingChoices) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ language, role, dharm, at: Date.now() }));
  } catch {
    // Storage blocked: sign-in still works, but the choices are asked again.
  }
}

export function clearGoogleReturn() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}

function resultFromUrl(): "signing_in" | "failed" | null {
  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const has = (name: string) => query.has(name) || hash.has(name);
  if (has("error") || has("error_code") || has("error_description")) return "failed";
  return has("access_token") || has("code") ? "signing_in" : null;
}

/** Call once, before the first render. Returns null when this is not a return from Google. */
export function takeGoogleReturn(): GoogleReturn | null {
  let saved: Record<string, unknown> | null = null;
  try {
    saved = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null") as Record<string, unknown> | null;
  } catch {
    // Unreadable: treat as absent.
  }
  if (!saved) return null;

  const { pathname, search, hash } = window.location;
  const result = resultFromUrl();
  if (!result && pathname !== "/onboarding") return null;

  clearGoogleReturn();
  if (typeof saved.at !== "number" || Date.now() - saved.at > MAX_AGE_MS) return null;

  // Supabase still has to read a successful answer from the URL; an error is ours to tidy away.
  const rest = result === "signing_in" ? `${search}${hash}` : "";
  window.history.replaceState(null, "", `/onboarding${rest}`);

  return {
    language: oneOf(saved.language, ["english", "hindi", "tamil"] as const),
    role: oneOf(saved.role, ["self", "parent"] as const),
    dharm: oneOf(saved.dharm, ["hindu", "jain", "sikh"] as const),
    result: result ?? "back",
  };
}
