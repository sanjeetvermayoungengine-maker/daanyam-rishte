import { useEffect, useState } from "react";
import { track } from "../analytics/analytics";
import { PublicHoroscopeCard } from "../components/PublicHoroscopeCard";
import { Link, useParams } from "react-router-dom";
import { TemplateViewModern } from "../components/TemplateView_Modern";
import { TemplateViewPremium } from "../components/TemplateView_Premium";
import { TemplateViewSplit } from "../components/TemplateView_Split";
import { TemplateViewTraditional } from "../components/TemplateView_Traditional";
import { fetchPublicShareByToken, type PublicShareError, type PublicShareResponse } from "../services/shareApi";
import { getHoroscopeAccessLevel } from "../utils/sharePermissions";
import { formatDisplayDate } from "../utils/formHelpers";

const DAANYAM_MATCH_URL =
  "https://daanyam.in/kundli-matching?utm_source=rishte&utm_medium=shared_biodata&utm_campaign=check_match";
const CREATE_BIODATA_URL = "/onboarding?utm_source=rishte&utm_medium=shared_biodata&utm_campaign=create_own";

/**
 * The family who opens a shared biodata is deciding on a match. Offer the two
 * next steps: check the kundli match on Daanyam, and make their own biodata.
 */
function SharedBiodataNextSteps({ name }: { name: string }) {
  return (
    <aside className="shared-next-steps" aria-label="Next steps">
      <div>
        <p className="eyebrow">Considering this rishta?</p>
        <h2>Check the kundli match with your child</h2>
        <p className="muted-text">
          See the gun milan score out of 36, plus Manglik and Nadi dosha for {name || "this profile"} and your
          child. It's free on Daanyam and takes a minute.
        </p>
      </div>
      <div className="shared-next-steps__actions">
        <a
          className="button button--primary"
          href={DAANYAM_MATCH_URL}
          target="_blank"
          rel="noopener"
          onClick={() => track("rishte_match_clicked", { placement: "next_steps" })}
        >
          Check the match on Daanyam
        </a>
        <Link
          className="button button--secondary"
          to={CREATE_BIODATA_URL}
          onClick={() => track("rishte_create_own_clicked", { placement: "next_steps" })}
        >
          Make your child's biodata, free
        </Link>
      </div>
    </aside>
  );
}

export function PublicBioDataView() {
  const { token } = useParams();
  const [result, setResult] = useState<PublicShareResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorCode, setErrorCode] = useState<PublicShareError["code"] | null>(null);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setErrorCode("not_found");
      return;
    }

    setLoading(true);
    setErrorCode(null);
    void fetchPublicShareByToken(token)
      .then((data) => {
        setResult(data);
        track("rishte_shared_biodata_opened", { share_type: data.share.shareType });
      })
      .catch((error: PublicShareError) => {
        setErrorCode(error.code);
      })
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <section className="page-shell page-shell--narrow">
        <div className="empty-state">
          <p>Loading shared biodata...</p>
        </div>
      </section>
    );
  }

  if (!result || errorCode) {
    return (
      <section className="page-shell page-shell--narrow">
        <div className="empty-state">
          <p className="eyebrow">Shared biodata</p>
          <h1>{errorCode === "expired" ? "This link has expired" : "Share link unavailable"}</h1>
          <p>
            {errorCode === "revoked"
              ? "The sender has revoked this share link."
              : "Ask the sender for a fresh biodata link."}
          </p>
          <Link className="button button--secondary" to="/">
            Go Home
          </Link>
        </div>
      </section>
    );
  }

  const { share, bioData } = result;
  const horoscopeAccess = getHoroscopeAccessLevel(share.permissions);
  const canShowTemplate = share.permissions.viewBasic;

  function renderTemplate() {
    const props = {
      bioData,
      showPhotos: share.permissions.viewPhotos,
      horoscopeAccess,
      showContact: share.permissions.viewContact,
    };

    switch (bioData.template) {
      case "modern":
        return <TemplateViewModern {...props} />;
      case "premium":
        return <TemplateViewPremium {...props} />;
      case "split":
        return <TemplateViewSplit {...props} />;
      default:
        return <TemplateViewTraditional {...props} publicMode />;
    }
  }

  return (
    <section className="page-shell">
      <div className="page-toolbar">
        <div>
          <p className="eyebrow">Shared biodata</p>
          <h1>{bioData.personalDetails.fullName || "Biodata"}</h1>
          <p className="muted-text">
            Shared for {share.recipient}. Access expires {formatDisplayDate(share.expiryDate)}.
          </p>
        </div>
        {share.permissions.viewContact && bioData.personalDetails.email ? (
          <a className="button button--primary" href={`mailto:${bioData.personalDetails.email}`}>
            Contact
          </a>
        ) : null}
      </div>

      {canShowTemplate ? (
        <div className="preview-frame">
          {renderTemplate()}
        </div>
      ) : horoscopeAccess !== "none" ? (
        <PublicHoroscopeCard horoscope={bioData.horoscope} accessLevel={horoscopeAccess} />
      ) : (
        <div className="empty-state">
          <h2>Nothing is shared on this link</h2>
          <p>The sender has not granted access to biodata or horoscope details on this link.</p>
        </div>
      )}

      {canShowTemplate || horoscopeAccess !== "none" ? (
        <SharedBiodataNextSteps name={(bioData.personalDetails?.fullName ?? "").split(" ")[0] ?? ""} />
      ) : null}
    </section>
  );
}
