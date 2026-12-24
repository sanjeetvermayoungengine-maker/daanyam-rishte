import { isAnalyticsEnabled } from "./analytics";

/**
 * Google sign-in leaves the site and comes back, so a short-lived sessionStorage
 * marker says "this tab started a Google sign-in". It is consumed once.
 */
const KEY = "rishte:google-login-pending";
const MAX_AGE_MS = 10 * 60 * 1000;

export function markGoogleLoginPending() {
  if (!isAnalyticsEnabled()) return;
  try {
    window.sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Storage blocked: this login is simply not counted.
  }
}

export function clearGoogleLoginPending() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}

/** True at most once per marker, and only within ten minutes of setting it. */
export function consumeGoogleLoginPending(): boolean {
  try {
    const startedAt = Number(window.sessionStorage.getItem(KEY));
    window.sessionStorage.removeItem(KEY);
    return startedAt > 0 && Date.now() - startedAt < MAX_AGE_MS;
  } catch {
    return false;
  }
}
