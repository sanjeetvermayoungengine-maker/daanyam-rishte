import { useNavigate } from "react-router-dom";
import { FormBar } from "../../components/FormBar";
import { PhotoUploader } from "../../components/PhotoUploader";
import { StepIndicator } from "../../components/StepIndicator";
import { MAX_PHOTOS, setCurrentStep } from "../../store/bioDataSlice";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { useText } from "../../i18n/useText";

export function Step2Photos() {
  const t = useText();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const photoCount = useAppSelector((state) => state.bioData.photos.items.length);

  const goNext = () => {
    dispatch(setCurrentStep(3));
    navigate("/biodata/family");
  };

  return (
    <section className="page-shell page-shell--narrow page-shell--steps">
      <div className="form-panel">
        <StepIndicator current={2} />
        <div className="section-heading">
          <p className="eyebrow">{t("Photos")}</p>
          <h1>{t("Add profile photos")}</h1>
          <p className="muted-text">
            {t(
              "Add up to {count} photos. The primary photo goes on the biodata. Families you share with can see all of these photos.",
              { count: MAX_PHOTOS }
            )}
          </p>
        </div>

        <PhotoUploader />

        <FormBar
          onBack={() => {
            dispatch(setCurrentStep(1));
            navigate("/biodata/personal");
          }}
        >
          <button className="button button--primary" type="button" onClick={goNext}>
            {photoCount ? t("Next") : t("Skip for now")}
          </button>
        </FormBar>
      </div>
    </section>
  );
}
