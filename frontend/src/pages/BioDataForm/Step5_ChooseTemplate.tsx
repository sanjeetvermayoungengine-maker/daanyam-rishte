import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { FormBar } from "../../components/FormBar";
import { StepIndicator } from "../../components/StepIndicator";
import { TemplateCard } from "../../components/TemplateCard";
import { BiodataView } from "../../components/designs/BiodataView";
import { setCurrentStep, setTemplate, type TemplateId } from "../../store/bioDataSlice";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { HeadingLanguageField } from "../../components/HeadingLanguageField";
import { OpeningLineField } from "../../components/OpeningLineField";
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
  },
  {
    id: "toran",
    name: "Toran",
    description: "Marigolds and mango leaves across the top.",
    accent: "#e3a13a"
  },
  {
    id: "blockprint",
    name: "Block print",
    description: "A hand-stamped flower border in blue and red.",
    accent: "#2b3a67"
  },
  {
    id: "photo",
    name: "Big photo",
    description: "A large photo, with the main facts beside it.",
    accent: "#b3124f"
  },
  {
    id: "register",
    name: "Register",
    description: "Ruled lines, like a page from a school notebook.",
    accent: "#5c7fc0"
  },
  {
    id: "jaali",
    name: "Jaali",
    description: "A green lattice above and below, with two columns.",
    accent: "#0f4f43"
  },
  {
    id: "zari",
    name: "Zari border",
    description: "The gold and maroon edge of a silk sari.",
    accent: "#6a1238"
  }
];

export function Step5ChooseTemplate() {
  const t = useText();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const bioData = useAppSelector((state) => state.bioData);

  const options = useRef<HTMLDivElement>(null);

  // On a phone the designs are one row to swipe, and the chosen one may be far along it.
  useEffect(() => {
    const row = options.current;
    const chosen = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (row && chosen) row.scrollLeft = chosen.offsetLeft - row.offsetLeft;
  }, []);

  const selectTemplate = (template: TemplateId) => {
    dispatch(setTemplate(template));
  };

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
        <OpeningLineField />

        <div className="template-layout">
          <div className="template-options" ref={options}>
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
            <BiodataView bioData={bioData} showContact />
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
