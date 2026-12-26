import { useLocation } from "react-router-dom";
import { isTranslatedPath } from "../i18n/pageLanguage";
import { getText } from "../i18n/text";
import { setLanguage } from "../store/onboardingSlice";
import { useAppDispatch, useAppSelector } from "../store/hooks";

/** Beside Menu, not inside it: someone who cannot read "Menu" has to find it too. */
export function LanguageSwitch() {
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();
  const isHindi = getText(useAppSelector((state) => state.onboarding.language)).language === "hindi";
  if (!isTranslatedPath(pathname)) return null;

  // It names the other language, in that language.
  return (
    <button
      className="language-switch"
      type="button"
      lang={isHindi ? "en" : "hi"}
      onClick={() => dispatch(setLanguage(isHindi ? "english" : "hindi"))}
    >
      {isHindi ? "English" : "हिंदी"}
    </button>
  );
}
