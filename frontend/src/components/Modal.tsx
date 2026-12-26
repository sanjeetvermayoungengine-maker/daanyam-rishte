import type { ReactNode } from "react";
import { useText } from "../i18n/useText";

type ModalProps = {
  title: string;
  children: ReactNode;
  isOpen: boolean;
  /** Left out when the person has to answer. */
  onClose?: () => void;
};

export function Modal({ title, children, isOpen, onClose }: ModalProps) {
  const t = useText();
  if (!isOpen) {
    return null;
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="modal-title">{title}</h2>
          {onClose ? (
            <button className="icon-button" type="button" aria-label={t("Close dialog")} onClick={onClose}>
              x
            </button>
          ) : null}
        </div>
        {children}
      </section>
    </div>
  );
}
