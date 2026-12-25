import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import type { RootState } from "../../store";
import { getOnboardingSource, track } from "../../analytics/analytics";
import { useDraftSync } from "../../store/draftSync";
import { getStrings } from "./strings";
import { LanguageScreen } from "./LanguageScreen";
import { RoleScreen } from "./RoleScreen";
import { DharmScreen } from "./DharmScreen";
import { AuthScreen } from "./AuthScreen";
import { FormScreen } from "./FormScreen";
import { SuccessScreen } from "./SuccessScreen";
import { OnboardingHeader } from "./OnboardingHeader";

const FLOW = ["language", "role", "dharm", "auth", "form", "done"];

export function Onboarding() {
  const dispatch = useDispatch();
  const { currentStep, language, role, dharm, isAuthenticated, googleReturn } = useSelector(
    (state: RootState) => state.onboarding
  );

  // A family that has a biodata in their account goes to it, not to an empty form
  // that would replace their details. On very slow internet the form comes first,
  // and the family is asked which biodata to keep.
  const navigate = useNavigate();
  const { status, cameFromAccount } = useDraftSync();
  const [isSlow, setIsSlow] = useState(false);
  const isForm = currentStep === "form";
  const isLooking = isForm && !isSlow && (status === "signed_out" || status === "checking");

  useEffect(() => {
    if (!isForm) return;
    const timeout = window.setTimeout(() => setIsSlow(true), 8000);
    return () => window.clearTimeout(timeout);
  }, [isForm]);

  useEffect(() => {
    if (isForm && cameFromAccount) navigate("/dashboard", { replace: true });
  }, [isForm, cameFromAccount, navigate]);

  const startTracked = useRef(false);
  useEffect(() => {
    if (startTracked.current) return;
    startTracked.current = true;
    // Coming back from Google continues the same onboarding.
    if (googleReturn) return;
    track("rishte_onboarding_started", { source: getOnboardingSource() });
  }, []);

  // Redirect to login if user hasn't gone through onboarding
  useEffect(() => {
    if (
      currentStep === "form" &&
      isAuthenticated &&
      language &&
      role &&
      dharm
    ) {
      // User can now access the biodata form
    }
  }, [currentStep, isAuthenticated, language, role, dharm]);

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--color-bg)" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&family=DM+Sans:wght@400;500;600;700;800;900&display=swap');

        .font-cormorant { font-family: 'Cormorant Garamond', serif; }
        .font-dm { font-family: 'DM Sans', sans-serif; }
        .animate-fadeUp {
          animation: fadeUp 380ms cubic-bezier(0.4, 0, 0.2, 1) both;
        }
        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: none;
          }
        }
      `}</style>

      <OnboardingHeader currentStep={currentStep} />

      <main className="flex-1 mx-auto w-full max-w-sm px-6 py-0 md:max-w-lg">
        <div key={currentStep}>
          {currentStep === "language" && <LanguageScreen />}
          {currentStep === "role" && <RoleScreen />}
          {currentStep === "dharm" && <DharmScreen />}
          {currentStep === "auth" && <AuthScreen />}
          {isLooking ? (
            <p className="py-20 text-center text-slate-600" role="status">
              {getStrings(language || "english").looking_for_saved}
            </p>
          ) : null}
          {isForm && !isLooking && !cameFromAccount && <FormScreen />}
          {currentStep === "done" && <SuccessScreen />}
        </div>
      </main>
    </div>
  );
}
