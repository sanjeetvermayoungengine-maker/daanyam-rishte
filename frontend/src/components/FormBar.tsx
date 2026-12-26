import type { ReactNode } from "react";
import { useText } from "../i18n/useText";

type FormBarProps = {
  onBack: () => void;
  /** The main button, last. */
  children: ReactNode;
};

/** Back and the main button. On phones it stays at the bottom of the screen. */
export function FormBar({ onBack, children }: FormBarProps) {
  const t = useText();
  return (
    <div className="form-actions form-bar">
      <button className="button button--secondary" type="button" onClick={onBack}>
        {t("Back")}
      </button>
      {children}
    </div>
  );
}
