import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useDraftSync } from "../store/draftSync";
import { useAppSelector } from "../store/hooks";
import { hasContent } from "../utils/contentKey";

/** "Saved" or "Not saved yet", on every screen where the biodata is made or shown. */
export function SaveStatus() {
  const { pathname } = useLocation();
  const { isConfigured, isLoading } = useAuth();
  const { status } = useDraftSync();
  const hasDraft = useAppSelector((state) => hasContent(state.bioData));

  const isShown = pathname.startsWith("/biodata") || pathname === "/preview" || pathname === "/dashboard";
  if (!isShown || !isConfigured || isLoading || !hasDraft) return null;

  return (
    <p className={status === "saved" ? "save-status save-status--saved" : "save-status"} role="status">
      <strong>{status === "saved" ? "Saved" : "Not saved yet"}</strong>
      {status === "signed_out" ? <Link to="/onboarding">Sign in to save it</Link> : null}
      {status === "offline" ? <span>It is on this device. We will try again.</span> : null}
      {status === "too_large" ? <Link to="/biodata/photos">Your photos are too large. Remove one</Link> : null}
    </p>
  );
}
