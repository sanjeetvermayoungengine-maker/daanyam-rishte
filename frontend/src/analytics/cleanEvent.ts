import type { CaptureResult } from "posthog-js/dist/module.slim.no-external";
import { SEO_ROUTES } from "../seo/routes";

/**
 * The privacy gate for analytics. Everything PostHog is about to send passes
 * through cleanEvent. It works from allowlists: an event, property or path that
 * is not listed here is dropped, so a new field cannot leak by accident.
 */

const APP_PATHS = [
  "/", "/onboarding", "/about", "/privacy", "/contact", "/dashboard", "/verify", "/biodata",
  "/biodata/paste", "/biodata/personal", "/biodata/photos", "/biodata/family", "/biodata/horoscope",
  "/biodata/template", "/biodata/review", "/preview", "/shares",
];
const KNOWN_PATHS = new Set([...APP_PATHS, ...SEO_ROUTES.map((route) => route.path)]);

/** Custom string properties: short lower-case slugs only. */
const SLUG_PROPERTIES = [
  "source", "method", "template", "share_type", "channel", "placement",
  "utm_source", "utm_medium", "utm_campaign",
];
const BOOLEAN_PROPERTIES = ["has_photo", "has_kundli"];
/** Set by posthog-js; none of them holds page content or a URL. */
const SDK_PROPERTIES = [
  "token", "distinct_id", "$device_id", "$session_id", "$window_id", "$insert_id", "$time",
  "$lib", "$lib_version", "$browser", "$browser_version", "$os", "$os_version", "$device_type",
  "$is_identified", "$process_person_profile",
];

const ALLOWED_EVENTS = new Set([
  "$pageview", "rishte_onboarding_started", "rishte_login_completed", "rishte_biodata_completed",
  "rishte_share_created", "rishte_share_sent", "rishte_pdf_downloaded", "rishte_text_shared", "rishte_shared_biodata_opened",
  "rishte_match_clicked", "rishte_create_own_clicked", "rishte_video_played",
  "rishte_match_submitted", "rishte_match_result_viewed",
]);

export function cleanPath(pathname: string): string {
  // A share token is a private key to a biodata.
  if (/^\/+share(\/|$)/i.test(pathname)) return "/share/:token";
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") || "/" : pathname;
  return KNOWN_PATHS.has(path) ? path : "/other";
}

/** Own pages keep a cleaned path; other sites keep only their origin. Query and hash always go. */
export function cleanUrl(value: string, ownHost: string): string | undefined {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    return url.host === ownHost ? `${url.origin}${cleanPath(url.pathname)}` : `${url.origin}/`;
  } catch {
    return undefined;
  }
}

/** Rejects anything that could be a name, email, phone number or token. */
export function safeSlug(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const slug = value.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9_.-]{0,47}$/.test(slug)) return undefined;
  if (/[0-9a-f]{16,}/.test(slug) || slug.replace(/\D/g, "").length >= 7) return undefined;
  return slug;
}

export function cleanEvent(event: CaptureResult | null, ownHost: string): CaptureResult | null {
  if (!event || !ALLOWED_EVENTS.has(event.event)) return null;

  const raw = event.properties ?? {};
  const properties: Record<string, unknown> = { $geoip_disable: true, $host: ownHost };
  for (const key of SDK_PROPERTIES) {
    if (raw[key] !== undefined) properties[key] = raw[key];
  }
  for (const key of SLUG_PROPERTIES) {
    const slug = safeSlug(raw[key]);
    if (slug) properties[key] = slug;
  }
  for (const key of BOOLEAN_PROPERTIES) {
    if (typeof raw[key] === "boolean") properties[key] = raw[key];
  }
  if (typeof raw.$current_url === "string") {
    const url = cleanUrl(raw.$current_url, ownHost);
    if (url) {
      properties.$current_url = url;
      properties.$pathname = cleanPath(new URL(raw.$current_url).pathname);
    }
  }
  if (raw.$referrer === "$direct") {
    properties.$referrer = "$direct";
    properties.$referring_domain = "$direct";
  } else if (typeof raw.$referrer === "string") {
    const referrer = cleanUrl(raw.$referrer, ownHost);
    if (referrer) {
      properties.$referrer = referrer;
      properties.$referring_domain = new URL(referrer).host;
    }
  }

  // Rebuilt rather than spread: $set / $set_once would carry the raw first URL.
  return { uuid: event.uuid, event: event.event, properties, timestamp: event.timestamp };
}
