import type { TextKey } from "../i18n/text";
import { useText } from "../i18n/useText";
import { setOpeningLine, type OpeningLineId } from "../store/bioDataSlice";
import { useAppDispatch, useAppSelector } from "../store/hooks";

const lines: Array<{ id: OpeningLineId | undefined; name: TextKey }> = [
  { id: undefined, name: "None" },
  { id: "ganesh", name: "Shri Ganesh" },
  { id: "bismillah", name: "Bismillah" },
  { id: "ikonkar", name: "Ik Onkar" },
  { id: "jinendra", name: "Jai Jinendra" }
];

/** Always the family's own choice: nothing here follows from the religion they typed. */
export function OpeningLineField() {
  const t = useText();
  const dispatch = useAppDispatch();
  const chosen = useAppSelector((state) => state.bioData.openingLine);

  return (
    <fieldset className="segmented-field heading-language" aria-describedby="opening-line-help">
      <legend>{t("First line on the biodata")}</legend>
      {lines.map(({ id, name }) => (
        <button
          key={name}
          className={chosen === id ? "segment segment--active" : "segment"}
          type="button"
          aria-pressed={chosen === id}
          onClick={() => dispatch(setOpeningLine(id))}
        >
          {t(name)}
        </button>
      ))}
      <p className="field-helper" id="opening-line-help">
        {t("Some families begin with a blessing. Leave it on None if you don't.")}
      </p>
    </fieldset>
  );
}
