import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { LinksUpdatePrompt } from "../components/LinksUpdatePrompt";
import { MessageModal } from "../components/MessageModal";
import { PdfModal } from "../components/PdfModal";
import { PhotoGallery } from "../components/PhotoGallery";
import { ShareModal } from "../components/ShareModal";
import { TemplateViewModern } from "../components/TemplateView_Modern";
import { TemplateViewPremium } from "../components/TemplateView_Premium";
import { TemplateViewSplit } from "../components/TemplateView_Split";
import { TemplateViewTraditional } from "../components/TemplateView_Traditional";
import type { BioDataState } from "../store/bioDataSlice";
import { useAppSelector } from "../store/hooks";
import { getGalleryPhotos, hasStartedBioData } from "../utils/formHelpers";
import { useText } from "../i18n/useText";

const sampleBioData: BioDataState = {
  personalDetails: {
    fullName: "Priya Sharma",
    dob: "1998-08-15",
    phone: "",
    email: "",
    religion: "Hindu",
    caste: "Brahmin",
    height: "5'4\"",
    profession: "Software Engineer",
    education: "B.Tech, IIT Delhi",
    income: "18-25 LPA",
  },
  photos: {
    items: [],
    primaryPhotoId: null,
  },
  family: {
    fatherName: "Rajesh Sharma",
    motherName: "Sunita Sharma",
    fatherOccupation: "Chartered Accountant",
    motherOccupation: "Homemaker",
    siblings: [{ id: "sample-sibling-1", name: "Aman Sharma", occupation: "Consultant", relation: "brother", maritalStatus: "married" }],
    familyType: "Nuclear",
    location: "Mumbai",
  },
  horoscope: {
    dob: "1998-08-15",
    birthTime: "09:30",
    birthPlace: "New Delhi, Delhi, India",
    selectedBirthPlaceLabel: "New Delhi, Delhi, India",
    birthLatitude: "28.6139",
    birthLongitude: "77.2090",
    birthTimezone: "Asia/Kolkata",
    birthLocation: {
      displayName: "New Delhi, Delhi, India",
      latitude: 28.6139,
      longitude: 77.209,
      country: "India",
      region: null,
      state: "Delhi",
      confidence: 0.7,
    },
    gotra: "Bharadwaj",
    motherGotra: "Kashyap",
    dadiGotra: "Vashishtha",
    naniGotra: "Kaushik",
    marsDosha: "no",
    computedKundli: {
      status: "ready",
      error: null,
      result: {
        rashi: "Vrishabha",
        nakshatra: "Krittika",
        pada: 2,
        lagna: "Kanya",
        dashaSummary: "Maha: Rahu (2018-11-11 to 2036-11-10)",
        generatedAt: "2026-04-26T00:00:00.000Z",
        source: "astro_engine",
        engine: {
          apiVersion: "sample",
          engineSemanticVersion: "sample",
          schemaVersion: "chart_sidereal_v1",
          ayanamsa: "lahiri",
          houseSystem: "whole_sign",
        },
        rawEngineResponse: null,
      },
    },
  },
  template: "traditional",
  currentStep: 6,
  shares: [],
  submittedAt: "2026-04-26T00:00:00.000Z",
  isLoading: false,
  error: null,
};

export function BioDataPreview() {
  const t = useText();
  const bioData = useAppSelector((state) => state.bioData);
  const { session, isLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  // The last biodata step comes straight here to share.
  const arrivedToShare = Boolean((location.state as { openShare?: boolean } | null)?.openShare);
  const [isShareOpen, setIsShareOpen] = useState(arrivedToShare);
  const [isPdfOpen, setIsPdfOpen] = useState(false);
  const [isMessageOpen, setIsMessageOpen] = useState(false);
  const isSamplePreview = !hasStartedBioData(bioData);
  const previewData = isSamplePreview ? sampleBioData : bioData;

  // If the Redux store has a real draft but there is no active session, the
  // previous user's PII is leaking to the current device user. Redirect them
  // to /onboarding rather than exposing the data.
  if (!isLoading && !session && !isSamplePreview) {
    return <Navigate to="/onboarding" replace />;
  }

  function closeShare() {
    setIsShareOpen(false);
    if (arrivedToShare) {
      // Otherwise a reload would open the dialog again.
      navigate("/preview", { replace: true, state: null });
    }
  }

  function renderTemplate() {
    switch (previewData.template) {
      case "modern":
        return <TemplateViewModern bioData={previewData} showContact />;
      case "premium":
        return <TemplateViewPremium bioData={previewData} showContact />;
      case "split":
        return <TemplateViewSplit bioData={previewData} showContact />;
      default:
        return <TemplateViewTraditional bioData={previewData} showContact />;
    }
  }

  return (
    <section className="page-shell">
      <div className="page-toolbar">
        <div>
          <p className="eyebrow">{t("Preview")}</p>
          <h1>{isSamplePreview ? t("Sample Biodata") : t("Biodata Preview")}</h1>
          <p className="muted-text">
            {isSamplePreview
              ? t("Explore how a finished biodata looks before creating your own.")
              : t("Review the selected template before sharing with families or recipients.")}
          </p>
        </div>
        <div className="toolbar-actions">
          <Link className="button button--secondary" to="/biodata/personal">
            {isSamplePreview ? t("Create yours") : t("Edit")}
          </Link>
          {!isSamplePreview ? (
            <>
              <button className="button button--secondary" type="button" onClick={() => setIsPdfOpen(true)}>
                {t("Download PDF")}
              </button>
              <button className="button button--secondary" type="button" onClick={() => setIsMessageOpen(true)}>
                {t("Send as a WhatsApp message")}
              </button>
              <button className="button button--primary" type="button" onClick={() => setIsShareOpen(true)}>
                {t("Share")}
              </button>
            </>
          ) : null}
        </div>
      </div>

      {isSamplePreview ? null : <LinksUpdatePrompt />}

      <div className="preview-frame">
        {renderTemplate()}
      </div>
      <PhotoGallery photos={getGalleryPhotos(previewData.photos)} />

      {!isSamplePreview ? (
        <ShareModal isOpen={isShareOpen} onClose={closeShare} source="preview_page" />
      ) : null}
      {!isSamplePreview && isPdfOpen ? <PdfModal onClose={() => setIsPdfOpen(false)} /> : null}
      {!isSamplePreview && isMessageOpen ? <MessageModal onClose={() => setIsMessageOpen(false)} /> : null}
    </section>
  );
}
