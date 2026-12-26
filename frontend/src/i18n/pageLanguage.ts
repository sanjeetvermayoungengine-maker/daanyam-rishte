import type { Language } from "../store/onboardingSlice";

const translatedPaths = ["/dashboard", "/biodata", "/preview", "/shares", "/share"];

/** Pages in English and Hindi. The homepage, guides, About, Contact and Privacy are only in English. */
export const isTranslatedPath = (pathname: string) =>
  translatedPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));

/** For the page's lang attribute, which screen readers and the Hindi letter styles use. */
export function getPageLanguage(pathname: string, language: Language | null): "en" | "hi" | "ta" {
  const isSignUp = pathname === "/onboarding";
  if (language === "hindi" && (isSignUp || isTranslatedPath(pathname))) return "hi";
  return language === "tamil" && isSignUp ? "ta" : "en";
}
