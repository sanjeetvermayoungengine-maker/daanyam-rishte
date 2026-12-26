import { useLocation } from "react-router-dom";
import { isTranslatedPath } from "../i18n/pageLanguage";
import { useText } from "../i18n/useText";
import { setLanguage } from "../store/onboardingSlice";
import { useAppDispatch } from "../store/hooks";

/** Beside Menu, not inside it: someone who cannot read "Menu" has to find it too. */
export function LanguageSwitch() {
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();
  const isHindi = useText().language === "hindi";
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
