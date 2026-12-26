import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { DeleteBioData } from "../components/DeleteBioData";
import { HeroSection } from "../components/HeroSection";
import { LinksUpdatePrompt } from "../components/LinksUpdatePrompt";
import { getShareStatus, shareStatusLabels } from "../services/shareService";
import { listSharesApi, type ShareApiRecord } from "../services/shareApi";
import { useAppSelector } from "../store/hooks";
import { formatDisplayDate, getPublicShareUrl, hasStartedBioData } from "../utils/formHelpers";
import { useText } from "../i18n/useText";

export function Home() {
  const t = useText();
  const { user, isConfigured } = useAuth();
  const bioData = useAppSelector((state) => state.bioData);
  const [shares, setShares] = useState<ShareApiRecord[]>([]);
  const hasDraft = hasStartedBioData(bioData);
  const activeShares = shares.filter((share) => share.status === "active");

  useEffect(() => {
    if (isConfigured && !user) {
      setShares([]);
      return;
    }
    void listSharesApi()
      .then((loadedShares) => setShares(loadedShares))
      .catch(() => setShares([]));
  }, [isConfigured, user]);

  return (
    <section className="page-shell">
      <HeroSection hasDraft={hasDraft} hasPublished={Boolean(bioData.submittedAt)} />

      <LinksUpdatePrompt />

      <div className="dashboard-grid">
        <article className="summary-card">
          <span className="summary-card__label">{t("Biodata status")}</span>
          <strong>{bioData.submittedAt ? t("Ready") : hasDraft ? t("Not finished") : t("Not started")}</strong>
          <p>
            {bioData.submittedAt
              ? t("Created on {date}", { date: formatDisplayDate(bioData.submittedAt.slice(0, 10), t) })
              : t("Complete the guided form to generate a shareable biodata.")}
          </p>
          <Link className="text-button" to="/biodata/personal">
            {t("Open form")}
          </Link>
        </article>

        <article className="summary-card">
          <span className="summary-card__label">{t("Active shares")}</span>
          <strong>{isConfigured && !user ? "-" : activeShares.length}</strong>
          <p>
            {isConfigured && !user
              ? t("Sign in with your phone number to manage private share links.")
              : activeShares.length
              ? t("See who has a link, what they can see and how long it works.")
              : t("Create share links after reviewing your biodata.")}
          </p>
          <Link className="text-button" to="/shares">
            {t("Manage shares")}
          </Link>
        </article>

        <article className="summary-card summary-card--wide">
          <span className="summary-card__label">{t("Recent activity")}</span>
          {shares.length ? (
            <ul className="activity-list">
              {shares.slice(0, 3).map((share) => (
                <li key={share.id}>
                  <span>
                    {share.recipient} - {t(shareStatusLabels[getShareStatus(share)])}
                  </span>
                  <a href={getPublicShareUrl(share.token)}>{share.token}</a>
                </li>
              ))}
            </ul>
          ) : (
            <p>{t("No sharing activity yet.")}</p>
          )}
        </article>
      </div>

      <DeleteBioData onDeleted={() => setShares([])} />
    </section>
  );
}
