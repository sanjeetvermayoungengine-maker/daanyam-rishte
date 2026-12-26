import type { TextLanguage } from "../i18n/text";
import { useText } from "../i18n/useText";
import { setHeadingLanguage } from "../store/bioDataSlice";
import { useAppDispatch, useAppSelector } from "../store/hooks";

const languages: Array<{ id: TextLanguage; name: string; lang: string }> = [
  { id: "english", name: "English", lang: "en" },
  { id: "hindi", name: "हिंदी", lang: "hi" }
];

/** The biodata's own headings. A family can fill in the form in Hindi and give out an English biodata. */
export function HeadingLanguageField() {
  const t = useText();
  const dispatch = useAppDispatch();
  const chosen = useAppSelector((state) => state.bioData.headingLanguage) ?? "english";

  return (
    <fieldset className="segmented-field heading-language" aria-describedby="heading-language-help">
      <legend>{t("Headings on the biodata")}</legend>
      {languages.map(({ id, name, lang }) => (
        <button
          key={id}
          className={chosen === id ? "segment segment--active" : "segment"}
          type="button"
          lang={lang}
          aria-pressed={chosen === id}
          onClick={() => dispatch(setHeadingLanguage(id))}
        >
          {name}
        </button>
      ))}
      <p className="field-helper" id="heading-language-help">
        {t("This changes only the biodata, not the form. Names and other words you typed stay as you wrote them.")}
      </p>
    </fieldset>
  );
}
