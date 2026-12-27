import { useEffect, useLayoutEffect } from "react";
import { Provider } from "react-redux";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { trackPageview } from "./analytics/analytics";
import { AuthProvider } from "./auth/AuthContext";
import { Header } from "./components/Header";
import { ChooseDraftDialog } from "./components/ChooseDraftDialog";
import { SaveStatus } from "./components/SaveStatus";
import { StorageFullNotice } from "./components/StorageFullNotice";
import { OTPVerify } from "./components/OTPVerify";
import { BioDataPreview } from "./pages/BioDataPreview";
import { Home } from "./pages/Home";
import { LandingPage } from "./pages/LandingPage";
import { PublicBioDataView } from "./pages/PublicBioDataView";
import { SharePrivacySettings } from "./pages/SharePrivacySettings";
import { Onboarding } from "./pages/Onboarding";
import { AboutPage } from "./pages/AboutPage";
import { PrivacyPage } from "./pages/PrivacyPage";
import { ContactPage } from "./pages/ContactPage";
import { PasteBiodata } from "./pages/BioDataForm/PasteBiodata";
import { Step1PersonalDetails } from "./pages/BioDataForm/Step1_PersonalDetails";
import { Step2Photos } from "./pages/BioDataForm/Step2_Photos";
import { Step3Family } from "./pages/BioDataForm/Step3_Family";
import { Step4Horoscope } from "./pages/BioDataForm/Step4_Horoscope";
import { Step5ChooseTemplate } from "./pages/BioDataForm/Step5_ChooseTemplate";
import { Step6Review } from "./pages/BioDataForm/Step6_Review";
import { contentRouteEntries, isContentPath } from "./seo/ContentRoutes";
import "./seo/content.css";
import "./illustrations.css";
import { store } from "./store";
import { getPageLanguage } from "./i18n/pageLanguage";
import { useLanguage } from "./i18n/useText";

const defaultApiUrl = "http://localhost:3000";

export function getHealthCheckUrl(apiUrl = import.meta.env.VITE_API_URL ?? defaultApiUrl) {
  return `${apiUrl.replace(/\/$/, "")}/api/health`;
}

// Routes where the global Header should not render (pages with their own nav).
// Content pages bring their own header via <ContentLayout> — checked via isContentPath.
const HEADERLESS_EXACT_ROUTES = ["/", "/onboarding"];

function AppContent() {
  const location = useLocation();
  const showHeader =
    !HEADERLESS_EXACT_ROUTES.includes(location.pathname) && !isContentPath(location.pathname);

  const language = useLanguage();
  useEffect(() => {
    document.documentElement.lang = getPageLanguage(location.pathname, language);
  }, [location.pathname, language]);

  useEffect(() => {
    trackPageview();
  }, [location.pathname]);

  // Next can be tapped halfway down a step, and the next step starts at its top.
  useLayoutEffect(() => {
    if (location.pathname.startsWith("/biodata/")) window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="app-shell">
      {showHeader && <Header />}
      <SaveStatus />
      <StorageFullNotice />
      <main>
        <Routes>
          {/* Public landing page — has its own nav */}
          <Route path="/" element={<LandingPage />} />

          {/* Onboarding flow — has its own header */}
          <Route path="/onboarding" element={<Onboarding />} />

          {/* SEO content pages — each renders its own <ContentLayout> */}
          {contentRouteEntries.map((r) => (
            <Route key={r.path} path={r.path} element={r.element} />
          ))}

          {/* Static info pages */}
          <Route path="/about" element={<AboutPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/contact" element={<ContactPage />} />

          {/* App routes — use global Header */}
          <Route path="/dashboard" element={<Home />} />
          <Route path="/verify" element={<OTPVerify />} />
          <Route path="/biodata" element={<Navigate to="/biodata/personal" replace />} />
          <Route path="/biodata/paste" element={<PasteBiodata />} />
          <Route path="/biodata/personal" element={<Step1PersonalDetails />} />
          <Route path="/biodata/photos" element={<Step2Photos />} />
          <Route path="/biodata/family" element={<Step3Family />} />
          <Route path="/biodata/horoscope" element={<Step4Horoscope />} />
          <Route path="/biodata/template" element={<Step5ChooseTemplate />} />
          <Route path="/biodata/review" element={<Step6Review />} />
          <Route path="/preview" element={<BioDataPreview />} />
          <Route path="/shares" element={<SharePrivacySettings />} />
          <Route path="/share/:token" element={<PublicBioDataView />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <ChooseDraftDialog />
    </div>
  );
}

export function App() {
  return (
    <Provider store={store}>
      <AuthProvider>
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
      </AuthProvider>
    </Provider>
  );
}
