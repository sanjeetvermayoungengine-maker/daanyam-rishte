import { useAppSelector } from "../store/hooks";
import { getText } from "./text";

/** The language of the person using the site. Their own choice always wins over the biodata they are reading. */
export const useLanguage = () =>
  useAppSelector(({ onboarding }) => onboarding.language ?? onboarding.sharedPageLanguage);

/** Text in that language. A biodata's own headings have their own language. */
export const useText = () => getText(useLanguage());
