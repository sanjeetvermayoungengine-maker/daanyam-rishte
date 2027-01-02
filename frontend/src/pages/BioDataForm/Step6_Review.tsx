import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FormBar } from "../../components/FormBar";
import { StepIndicator } from "../../components/StepIndicator";
import { BiodataView } from "../../components/designs/BiodataView";
import { track } from "../../analytics/analytics";
import { setCurrentStep, submitBioData } from "../../store/bioDataSlice";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import type { TextKey } from "../../i18n/text";
import { useText } from "../../i18n/useText";

const editLinks: Array<{ label: TextKey; to: string }> = [
  { label: "Personal", to: "/biodata/personal" },
  { label: "Photos", to: "/biodata/photos" },
  { label: "Family", to: "/biodata/family" },
  { label: "Kundli", to: "/biodata/horoscope" },
  { label: "Design", to: "/biodata/template" }
];

export function Step6Review() {
  const t = useText();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const bioData = useAppSelector((state) => state.bioData);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = () => {
    if (isSaving) {
      return;
    }

    setIsSaving(true);
    window.setTimeout(() => {
      dispatch(submitBioData(new Date().toISOString()));
      track("rishte_biodata_completed", {
        template: bioData.template,
        has_photo: bioData.photos.items.length > 0,
        has_kundli: Boolean(bioData.horoscope.computedKundli.result),
      });
      setIsSaving(false);
      navigate("/preview", { state: { openShare: true } });
    }, 450);
  };

  return (
    <section className="page-shell page-shell--steps">
      <div className="review-layout">
        <aside className="review-sidebar">
          <div className="review-heading">
            <StepIndicator current={6} />
            <h1>{t("Check your biodata")}</h1>
          </div>

          <div className="review-edit">
            <p className="muted-text">{t("Tap a section to change it. Nobody can see this until you share it.")}</p>
            <nav className="edit-list" aria-label={t("Change a section")}>
              {editLinks.map((link) => (
                <Link key={link.to} to={link.to}>
                  {t(link.label)}
                </Link>
              ))}
            </nav>
          </div>

          <FormBar
          onBack={() => {
            dispatch(setCurrentStep(5));
            navigate("/biodata/template");
          }}
        >
            <button
              className="button button--primary"
              type="button"
              disabled={isSaving}
              onClick={handleSubmit}
            >
              {isSaving ? t("Saving...") : t("Looks good, continue")}
            </button>
          </FormBar>
        </aside>

        <div className="review-preview">
          <BiodataView bioData={bioData} showContact />
        </div>
      </div>
    </section>
  );
}
