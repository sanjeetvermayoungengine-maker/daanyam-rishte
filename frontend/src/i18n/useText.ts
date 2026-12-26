import { useAppSelector } from "../store/hooks";
import { getText } from "./text";

/** Text in the language of the person using the site. A biodata's own headings have their own language. */
export const useText = () => getText(useAppSelector((state) => state.onboarding.language));
