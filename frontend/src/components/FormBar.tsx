import type { ReactNode } from "react";

type FormBarProps = {
  onBack: () => void;
  /** The main button, last. */
  children: ReactNode;
};

/** Back and the main button. On phones it stays at the bottom of the screen. */
export function FormBar({ onBack, children }: FormBarProps) {
  return (
    <div className="form-actions form-bar">
      <button className="button button--secondary" type="button" onClick={onBack}>
        Back
      </button>
      {children}
    </div>
  );
}
