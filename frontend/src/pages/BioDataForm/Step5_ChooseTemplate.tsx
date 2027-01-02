import { useNavigate } from "react-router-dom";
import { FormBar } from "../../components/FormBar";
import { StepIndicator } from "../../components/StepIndicator";
import { TemplateCard } from "../../components/TemplateCard";
import { TemplateViewModern } from "../../components/TemplateView_Modern";
import { TemplateViewPremium } from "../../components/TemplateView_Premium";
import { TemplateViewSplit } from "../../components/TemplateView_Split";
import { TemplateViewTraditional } from "../../components/TemplateView_Traditional";
import { setCurrentStep, setTemplate, type TemplateId } from "../../store/bioDataSlice";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { HeadingLanguageField } from "../../components/HeadingLanguageField";
import type { TextKey } from "../../i18n/text";
import { useText } from "../../i18n/useText";

const templates: Array<{
  id: TemplateId;
  name: TextKey;
  description: TextKey;
  accent: string;
}> = [
  {
    id: "traditional",
    name: "Traditional",
    description: "Parchment-style with gold ornaments and warm tones.",
    accent: "#c9921a"
  },
  {
    id: "modern",
    name: "Modern",
    description: "Clean white card with a bold teal gradient header.",
    accent: "#0f766e"
  },
  {
    id: "premium",
    name: "Premium",
    description: "Dark navy with gold accents for a luxury feel.",
    accent: "#d4a827"
  },
  {
    id: "split",
    name: "Split",
    description: "Bold crimson sidebar paired with a clean white layout.",
    accent: "#b42318"
  }
];

export function Step5ChooseTemplate() {
  const t = useText();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const bioData = useAppSelector((state) => state.bioData);

  const selectTemplate = (template: TemplateId) => {
    dispatch(setTemplate(template));
  };

  function renderPreview() {
    switch (bioData.template) {
      case "traditional":
        return <TemplateViewTraditional bioData={bioData} showContact />;
      case "modern":
        return <TemplateViewModern bioData={bioData} showContact />;
      case "premium":
        return <TemplateViewPremium bioData={bioData} showContact />;
      case "split":
        return <TemplateViewSplit bioData={bioData} showContact />;
      default:
        return <TemplateViewTraditional bioData={bioData} showContact />;
    }
  }

  return (
    <section className="page-shell page-shell--steps">
      <div className="form-panel">
        <StepIndicator current={5} />
        <div className="section-heading">
          <p className="eyebrow">{t("Design")}</p>
          <h1>{t("Choose a design")}</h1>
          <p className="muted-text">{t("Families will see your biodata like this.")}</p>
        </div>

        <HeadingLanguageField />

        <div className="template-layout">
          <div className="template-options">
            {templates.map((template) => (
              <TemplateCard
                key={template.id}
                {...template}
                name={t(template.name)}
                description={t(template.description)}
                selected={bioData.template === template.id}
                onSelect={selectTemplate}
              />
            ))}
          </div>

          <div className="template-preview-panel">
            {renderPreview()}
          </div>
        </div>

        <FormBar
          onBack={() => {
            dispatch(setCurrentStep(4));
            navigate("/biodata/horoscope");
          }}
        >
          <button
            className="button button--primary"
            type="button"
            onClick={() => {
              dispatch(setCurrentStep(6));
              navigate("/biodata/review");
            }}
          >
            {t("Review")}
          </button>
        </FormBar>
      </div>
    </section>
  );
}
