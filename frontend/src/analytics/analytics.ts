import type { PostHog, PostHogConfig } from "posthog-js/dist/module.slim.no-external";
import { cleanEvent, safeSlug } from "./cleanEvent";

/**
 * Cookieless PostHog for Rishte. Does nothing without a browser window or
 * VITE_POSTHOG_PROJECT_TOKEN. All payloads go through cleanEvent.
 */

type EventProperties = {
  $pageview: Record<string, never>;
  rishte_onboarding_started: { source: string };
  rishte_login_completed: { method: "phone_otp" | "google" };
  rishte_biodata_completed: { template: string; has_photo: boolean; has_kundli: boolean };
  rishte_share_created: { share_type: string };
  rishte_share_sent: { channel: "whatsapp" | "native" | "copy" };
  rishte_pdf_downloaded: { template: string };
  // The method only: never a word of the message.
  rishte_text_shared: { method: "photo_and_text" | "text" | "copy" };
  rishte_shared_biodata_opened: { share_type: string };
  rishte_video_played: { placement: string };
  rishte_match_clicked: { placement: string };
  rishte_create_own_clicked: { placement: string };
  // Never add the score, a dosha or a birth detail to these two.
  rishte_match_submitted: { placement: string };
  rishte_match_result_viewed: { placement: string };
};

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign"] as const;
type Utm = Partial<Record<(typeof UTM_KEYS)[number], string>>;
const FIRST_UTM_KEY = "rishte:first-utm";

let client: Promise<PostHog | null> | null = null;

function projectToken(): string {
  return (import.meta.env.VITE_POSTHOG_PROJECT_TOKEN ?? "").trim();
}

export function isAnalyticsEnabled(): boolean {
  return typeof window !== "undefined" && projectToken() !== "";
}

export function analyticsConfig(ownHost: string): Partial<PostHogConfig> {
  return {
    api_host: "https://eu.i.posthog.com",
    ui_host: "https://eu.posthog.com",
    persistence: "memory",
    person_profiles: "never",
    // The project has several of these switched on for daanyam.in, so each is
    // turned off here instead of relying on project settings.
    autocapture: false,
    rageclick: false,
    capture_dead_clicks: false,
    capture_heatmaps: false,
    capture_exceptions: false,
    capture_performance: false,
    capture_pageview: false,
    capture_pageleave: false,
    disable_session_recording: true,
    disable_surveys: true,
    disable_external_dependency_loading: true,
    advanced_disable_flags: true,
    save_campaign_params: false,
    before_send: (event) => cleanEvent(event, ownHost),
  };
}

/** Loads the SDK in its own chunk, so it never holds up the page. */
export function startAnalytics(): void {
  if (client || !isAnalyticsEnabled()) return;
  client = import("posthog-js/dist/module.slim.no-external")
    .then(({ default: posthog }) => {
      posthog.init(projectToken(), analyticsConfig(window.location.host));
      return posthog;
    })
    .catch(() => null); // Blocked or offline: the app carries on without analytics.
}

function utmFromUrl(): Utm {
  const params = new URLSearchParams(window.location.search);
  const utm: Utm = {};
  for (const key of UTM_KEYS) {
    const value = safeSlug(params.get(key));
    if (value) utm[key] = value;
  }
  return utm;
}

/** The first campaign seen in this tab. Kept in sessionStorage so it survives Google sign-in. */
function firstUtm(): Utm {
  const current = utmFromUrl();
  try {
    const stored = window.sessionStorage.getItem(FIRST_UTM_KEY);
    if (stored) return JSON.parse(stored) as Utm;
    if (Object.keys(current).length > 0) {
      window.sessionStorage.setItem(FIRST_UTM_KEY, JSON.stringify(current));
    }
  } catch {
    // Storage blocked: fall back to this page's own tags.
  }
  return current;
}

export function getOnboardingSource(): string {
  if (!isAnalyticsEnabled()) return "direct";
  return utmFromUrl().utm_campaign ?? firstUtm().utm_campaign ?? "direct";
}

export function track<E extends keyof EventProperties>(event: E, properties: EventProperties[E]): void {
  if (!isAnalyticsEnabled()) return;
  startAnalytics();
  // Read now: the route may change before the SDK has loaded.
  const payload = { ...firstUtm(), ...properties, $current_url: window.location.href };
  const timestamp = new Date();
  void client?.then((posthog) => posthog?.capture(event, payload, { timestamp })).catch(() => undefined);
}

export function trackPageview(): void {
  track("$pageview", {});
}
