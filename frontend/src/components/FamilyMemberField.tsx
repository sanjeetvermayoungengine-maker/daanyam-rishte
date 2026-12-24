import type { Sibling } from "../store/bioDataSlice";
import { FormField } from "./FormField";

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
  return (
    <div className="sibling-row">
      <div className="sibling-row__header">
        <h3>Sibling {index + 1}</h3>
        {canRemove ? (
          <button className="text-button" type="button" onClick={() => onRemove(sibling.id)}>
            Remove
          </button>
        ) : null}
      </div>
      <div className="sibling-choices">
        <OptionalChoice
          legend={`Sibling ${index + 1}: brother or sister`}
          value={sibling.relation}
          options={[
            { value: "brother", label: "Brother" },
            { value: "sister", label: "Sister" }
          ]}
          onChange={(relation) => onChange(sibling.id, { relation })}
        />
        <OptionalChoice
          legend={`Sibling ${index + 1}: married or not`}
          value={sibling.maritalStatus}
          options={[
            { value: "married", label: "Married" },
            { value: "not_married", label: "Not married" }
          ]}
          onChange={(maritalStatus) => onChange(sibling.id, { maritalStatus })}
        />
      </div>
      <div className="form-grid form-grid--two">
        <FormField
          label="Name"
          name={`sibling-${sibling.id}-name`}
          value={sibling.name}
          placeholder="Sibling name"
          onChange={(value) => onChange(sibling.id, { name: value })}
        />
        <FormField
          label="Occupation"
          name={`sibling-${sibling.id}-occupation`}
          value={sibling.occupation}
          placeholder="Occupation or education"
          onChange={(value) => onChange(sibling.id, { occupation: value })}
        />
      </div>
    </div>
  );
}
