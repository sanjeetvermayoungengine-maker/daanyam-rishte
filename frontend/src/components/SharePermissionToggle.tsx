import type { SharePermissions } from "../store/bioDataSlice";

type PermissionKey = keyof SharePermissions;

type SwitchRowProps = {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
};

export function SwitchRow({ label, description, checked, disabled = false, onChange }: SwitchRowProps) {
  return (
    <label className={disabled ? "permission-toggle permission-toggle--disabled" : "permission-toggle"}>
      <span className="permission-toggle__copy">
        <strong>{label}</strong>
        <small>{description}</small>
      </span>
      <span className="permission-toggle__control">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="permission-toggle__track" aria-hidden="true">
          <span className="permission-toggle__thumb" />
        </span>
      </span>
    </label>
  );
}

type SharePermissionToggleProps = Omit<SwitchRowProps, "onChange"> & {
  id: PermissionKey;
  onChange: (id: PermissionKey, checked: boolean) => void;
};

export function SharePermissionToggle({ id, onChange, ...row }: SharePermissionToggleProps) {
  return <SwitchRow {...row} onChange={(checked) => onChange(id, checked)} />;
}
