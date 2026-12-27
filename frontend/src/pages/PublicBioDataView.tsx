import { useEffect, useLayoutEffect, useState } from "react";
import { track } from "../analytics/analytics";
import { Illustration } from "../components/Illustration";
import { PhotoGallery } from "../components/PhotoGallery";
import { PublicHoroscopeCard } from "../components/PublicHoroscopeCard";
import { CREATE_BIODATA_URL, SharedBiodataNextSteps } from "../components/SharedBiodataNextSteps";
import { SharedMatchCheck } from "../components/SharedMatchCheck";
import { Link, useParams } from "react-router-dom";
import { TemplateViewModern } from "../components/TemplateView_Modern";
import { TemplateViewPremium } from "../components/TemplateView_Premium";
import { TemplateViewSplit } from "../components/TemplateView_Split";
import { TemplateViewTraditional } from "../components/TemplateView_Traditional";
import { fetchPublicShareByToken, type PublicShareError, type PublicShareResponse } from "../services/shareApi";
import { getMissingBirthDetails } from "../utils/matchCheck";
import { getHoroscopeAccessLevel } from "../utils/sharePermissions";
import { formatDisplayDate, getGalleryPhotos } from "../utils/formHelpers";
import { useText } from "../i18n/useText";
import { useAppDispatch } from "../store/hooks";
import { setSharedPageLanguage } from "../store/onboardingSlice";

export function PublicBioDataView() {
  const t = useText();
  const dispatch = useAppDispatch();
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

  // Before the page is painted, so it does not flash in English first.
  const headingLanguage = result?.bioData.headingLanguage ?? null;
  useLayoutEffect(() => {
    dispatch(setSharedPageLanguage(headingLanguage));
    return () => void dispatch(setSharedPageLanguage(null));
  }, [dispatch, headingLanguage]);

  if (loading) {
    return (
      <section className="page-shell page-shell--narrow">
        <div className="empty-state">
          <p>{t("Loading shared biodata...")}</p>
        </div>
      </section>
    );
  }

  if (!result || errorCode) {
    return (
      <section className="page-shell page-shell--narrow">
        <div className="empty-state link-ended">
          <Illustration
            name="chairs"
            alt={t("Two empty cane chairs and two glasses of tea on a verandah")}
            sizes="(max-width: 480px) 80vw, 420px"
          />
          <h1>{errorCode === "expired" ? t("This link has expired") : t("Share link unavailable")}</h1>
          <p>
            {errorCode === "revoked"
              ? t("The sender has ended this link.")
              : t("Ask the sender for a fresh biodata link.")}
          </p>
          <Link className="button button--primary" to={CREATE_BIODATA_URL}>
            {t("Make your own biodata, free")}
          </Link>
        </div>
      </section>
    );
  }

  const { share, bioData } = result;
  const horoscopeAccess = getHoroscopeAccessLevel(share.permissions);
  const canShowTemplate = share.permissions.viewBasic;
  const firstName = (bioData.personalDetails?.fullName ?? "").split(" ")[0] ?? "";
  // Email is optional, so the phone number is often the only way to reach the family.
  const showsContact = share.permissions.viewContact;
  const phone = showsContact ? (bioData.personalDetails?.phone ?? "").trim() : "";
  const secondPhone = showsContact ? (bioData.personalDetails?.secondPhone ?? "").trim() : "";
  const email = showsContact ? (bioData.personalDetails?.email ?? "").trim() : "";
  // A summary-only link hides these details, so there only the server can tell.
  const showsBirthDetails = horoscopeAccess === "detailed" && share.permissions.viewHoroscopeBirthDetails;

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
          <p className="eyebrow">{t("Shared biodata")}</p>
          <h1>{bioData.personalDetails.fullName || t("Biodata")}</h1>
          <p className="muted-text">
            {t("Access expires {date}.", { date: formatDisplayDate(share.expiryDate, t) })}
          </p>
        </div>
        {phone || secondPhone || email ? (
          <div className="toolbar-actions">
            {phone ? (
              <a className="button button--primary" href={`tel:+91${phone}`}>
                {t("Call {phone}", { phone })}
              </a>
            ) : null}
            {secondPhone ? (
              <a className={`button ${phone ? "button--secondary" : "button--primary"}`} href={`tel:+91${secondPhone}`}>
                {t("Call {phone}", { phone: secondPhone })}
              </a>
            ) : null}
            {email ? (
              <a className={`button ${phone || secondPhone ? "button--secondary" : "button--primary"}`} href={`mailto:${email}`}>
                {t("Email")}
              </a>
            ) : null}
          </div>
        ) : null}
      </div>

      {canShowTemplate ? (
        <>
          <div className="preview-frame">
            {renderTemplate()}
          </div>
          {/* Links from before the gallery have no mark: their families never agreed to show every photo. */}
          {share.permissions.viewPhotos && bioData.photos.gallery ? (
            <PhotoGallery photos={getGalleryPhotos(bioData.photos)} />
          ) : null}
        </>
      ) : horoscopeAccess !== "none" ? (
        <PublicHoroscopeCard horoscope={bioData.horoscope} accessLevel={horoscopeAccess} headingLanguage={bioData.headingLanguage} />
      ) : (
        <div className="empty-state">
          <h2>{t("Nothing is shared on this link")}</h2>
          <p>{t("The sender has not granted access to biodata or horoscope details on this link.")}</p>
        </div>
      )}

      {token && horoscopeAccess !== "none" ? (
        <SharedMatchCheck
          key={token}
          token={token}
          name={firstName}
          missing={
            showsBirthDetails ? getMissingBirthDetails(bioData.horoscope, bioData.personalDetails?.dob ?? "") : []
          }
        />
      ) : canShowTemplate ? (
        <SharedBiodataNextSteps name={firstName} />
      ) : null}
    </section>
  );
}
