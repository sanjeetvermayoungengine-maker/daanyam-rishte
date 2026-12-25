import { useNavigate } from "react-router-dom";
import { FormBar } from "../../components/FormBar";
import { PhotoUploader } from "../../components/PhotoUploader";
import { StepIndicator } from "../../components/StepIndicator";
import { MAX_PHOTOS, setCurrentStep } from "../../store/bioDataSlice";
import { useAppDispatch, useAppSelector } from "../../store/hooks";

export function Step2Photos() {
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
          <p className="eyebrow">Photos</p>
          <h1>Add profile photos</h1>
          <p className="muted-text">
            Add up to {MAX_PHOTOS} photos. The primary photo goes on the biodata. Families you share with can see all of
            these photos.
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
            {photoCount ? "Next" : "Skip for Now"}
          </button>
        </FormBar>
      </div>
    </section>
  );
}
