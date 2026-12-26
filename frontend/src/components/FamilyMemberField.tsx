import type { Sibling } from "../store/bioDataSlice";
import { FormField } from "./FormField";
import { useText } from "../i18n/useText";

type FamilyMemberFieldProps = {
  sibling: Sibling;
  index: number;
  canRemove: boolean;
  onChange: (id: string, updates: Partial<Omit<Sibling, "id">>) => void;
  onRemove: (id: string) => void;
};

type ChoiceProps<T extends string> = {
  legend: string;
  value: T | "" | undefined;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T | "") => void;
};

/** Optional, so tapping the chosen button again clears it. */
function OptionalChoice<T extends string>({ legend, value, options, onChange }: ChoiceProps<T>) {
  return (
    <fieldset className="segmented-field sibling-choice">
      <legend className="visually-hidden">{legend}</legend>
      {options.map((option) => {
        const isChosen = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isChosen}
            className={isChosen ? "segment segment--active" : "segment"}
            onClick={() => onChange(isChosen ? "" : option.value)}
          >
            {option.label}
          </button>
        );
      })}
    </fieldset>
  );
}

export function FamilyMemberField({
  sibling,
  index,
  canRemove,
  onChange,
  onRemove
}: FamilyMemberFieldProps) {
  const t = useText();
  return (
    <div className="sibling-row">
      <div className="sibling-row__header">
        <h3>{t("Sibling {number}", { number: index + 1 })}</h3>
        {canRemove ? (
          <button className="text-button" type="button" onClick={() => onRemove(sibling.id)}>
            {t("Remove")}
          </button>
        ) : null}
      </div>
      <div className="sibling-choices">
        <OptionalChoice
          legend={t("Sibling {number}: brother or sister", { number: index + 1 })}
          value={sibling.relation}
          options={[
            { value: "brother", label: t("Brother") },
            { value: "sister", label: t("Sister") }
          ]}
          onChange={(relation) => onChange(sibling.id, { relation })}
        />
        <OptionalChoice
          legend={t("Sibling {number}: married or not", { number: index + 1 })}
          value={sibling.maritalStatus}
          options={[
            { value: "married", label: t("Married") },
            { value: "not_married", label: t("Not married") }
          ]}
          onChange={(maritalStatus) => onChange(sibling.id, { maritalStatus })}
        />
      </div>
      <div className="form-grid form-grid--two">
        <FormField
          label={t("Name")}
          name={`sibling-${sibling.id}-name`}
          value={sibling.name}
          placeholder={t("Sibling name")}
          onChange={(value) => onChange(sibling.id, { name: value })}
        />
        <FormField
          label={t("Occupation")}
          name={`sibling-${sibling.id}-occupation`}
          value={sibling.occupation}
          placeholder={t("Occupation or education")}
          onChange={(value) => onChange(sibling.id, { occupation: value })}
        />
      </div>
    </div>
  );
}
