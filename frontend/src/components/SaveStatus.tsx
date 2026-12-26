import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useDraftSync } from "../store/draftSync";
import { useAppSelector } from "../store/hooks";
import { hasContent } from "../utils/contentKey";
import { useText } from "../i18n/useText";

/** "Saved" or "Not saved yet", on every screen where the biodata is made or shown. */
export function SaveStatus() {
  const t = useText();
  const { pathname } = useLocation();
  const { isConfigured, isLoading } = useAuth();
  const { status } = useDraftSync();
  const hasDraft = useAppSelector((state) => hasContent(state.bioData));

  const isShown = pathname.startsWith("/biodata") || pathname === "/preview" || pathname === "/dashboard";
  if (!isShown || !isConfigured || isLoading || !hasDraft) return null;

  return (
    <p className={status === "saved" ? "save-status save-status--saved" : "save-status"} role="status">
      <strong>{status === "saved" ? t("Saved") : t("Not saved yet")}</strong>
      {status === "signed_out" ? <Link to="/onboarding">{t("Sign in to save it")}</Link> : null}
      {status === "offline" ? <span>{t("It is on this device. We will try again.")}</span> : null}
      {status === "too_large" ? <Link to="/biodata/photos">{t("Your photos are too large. Remove one")}</Link> : null}
    </p>
  );
}
