import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { saveDraftNow } from "../store/draftSync";
import { hasStartedBioData } from "../utils/formHelpers";
import { useAppSelector } from "../store/hooks";
import { Modal } from "./Modal";
import type { TextKey } from "../i18n/text";
import { LanguageSwitch } from "./LanguageSwitch";
import { useText } from "../i18n/useText";

const navItems: Array<{ label: TextKey; to: string }> = [
  { label: "Home", to: "/dashboard" },
  { label: "Biodata", to: "/biodata/personal" },
  { label: "Preview", to: "/preview" },
  { label: "Shares", to: "/shares" },
];

export function Header() {
  const t = useText();
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const { user, isConfigured, signOut } = useAuth();
  const [signOutStep, setSignOutStep] = useState<"saving" | "not_saved" | null>(null);
  const bioData = useAppSelector((state) => state.bioData);

  const saveAndSignOut = async () => {
    if (signOutStep === "saving") return;
    setSignOutStep("saving");
    if (await saveDraftNow()) {
      await signOut();
      setSignOutStep(null);
    } else {
      setSignOutStep("not_saved");
    }
  };

  const statusLabel = bioData.submittedAt
    ? t("Ready")
    : hasStartedBioData(bioData)
      ? t("Not finished")
      : t("New");

  return (
    <>
      {/* The dialog stays outside the header, whose blur would trap it inside. */}
    <header className="site-header">
      <NavLink className="brand" to="/" onClick={() => setIsOpen(false)}>
        <span className="brand-mark" aria-hidden="true">
          र
        </span>
        <span>
          <strong>Rishte</strong>
          <small>{statusLabel}</small>
        </span>
      </NavLink>

      <LanguageSwitch />

      <button
        className="menu-button"
        type="button"
        aria-expanded={isOpen}
        aria-controls="primary-nav"
        onClick={() => setIsOpen((current) => !current)}
      >
        {t("Menu")}
      </button>

      <nav className={isOpen ? "primary-nav primary-nav--open" : "primary-nav"} id="primary-nav">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => (isActive ? "nav-link nav-link--active" : "nav-link")}
            onClick={() => setIsOpen(false)}
          >
            {t(item.label)}
          </NavLink>
        ))}
        {isConfigured ? (
          user ? (
            <button
              className="text-button"
              type="button"
              disabled={signOutStep === "saving"}
              onClick={() => void saveAndSignOut()}
            >
              {signOutStep === "saving" ? t("Saving...") : t("Sign out")}
            </button>
          ) : (
            <button
              className="text-button"
              type="button"
              onClick={() => {
                navigate("/onboarding");
                setIsOpen(false);
              }}
            >
              {t("Sign in")}
            </button>
          )
        ) : null}
      </nav>
    </header>

      <Modal
        title={t("Your latest changes are not saved")}
        isOpen={signOutStep === "not_saved"}
        onClose={() => setSignOutStep(null)}
      >
        <div className="modal-body">
          <p>
            {t(
              "We could not save them to your account. If you sign out now, they will be lost. Check your internet and try again."
            )}
          </p>
        </div>
        <div className="modal-actions">
          <button
            className="button button--secondary"
            type="button"
            onClick={() => {
              setSignOutStep(null);
              void signOut();
            }}
          >
            {t("Sign out anyway")}
          </button>
          <button className="button button--primary" type="button" onClick={() => setSignOutStep(null)}>
            {t("Stay signed in")}
          </button>
        </div>
      </Modal>
    </>
  );
}
