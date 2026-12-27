import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "../../store";
import { setCurrentStep } from "../../store/onboardingSlice";
import { updateFamily, updateHoroscope, updatePersonalDetails } from "../../store/bioDataSlice";
import {
  BackButton,
  Heading,
  SubLine,
} from "./OnboardingComponents";
import { getStrings } from "./strings";

const DHARMS: Record<string, { color: string; symbol: string }> = {
  hindu: { color: "var(--gold-600)", symbol: "ॐ" },
  jain: { color: "var(--color-secondary)", symbol: "卐" },
  sikh: { color: "var(--color-primary)", symbol: "ੴ" },
};

export function FormScreen() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { language, role, dharm } = useSelector(
    (state: RootState) => state.onboarding
  );
  const bioData = useSelector((state: RootState) => state.bioData);
  const t = getStrings(language || "english");

  const [fullName, setFullName] = useState(bioData.personalDetails.fullName);
  const [dob, setDob] = useState(bioData.personalDetails.dob);
  const [city, setCity] = useState(bioData.family.location);
  const [fatherName, setFatherName] = useState(bioData.family.fatherName);
  const [motherName, setMotherName] = useState(bioData.family.motherName);
  const [community, setCommunity] = useState(bioData.personalDetails.caste);
  const [gotra, setGotra] = useState(bioData.horoscope.gotra);
  const [activeSection, setActiveSection] = useState("personal");

  const isParent = role === "parent";
  const dharmData = DHARMS[dharm || "hindu"];
  // Leaving for the paste page would lose what is typed here.
  const isEmpty = ![fullName, dob, city, fatherName, motherName, community, gotra].some((value) => value.trim());
  const canSave = fullName.trim().length > 1 && dob;

  const handleNext = () => {
    if (canSave) {
      dispatch(
        updatePersonalDetails({
          fullName,
          dob,
          caste: community,
        })
      );
      // The biodata has one city field, "Location / City" on the family step.
      dispatch(updateFamily({ location: city, fatherName, motherName }));
      dispatch(updateHoroscope({ gotra }));
      dispatch(setCurrentStep("done"));
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };

  const handleBack = () => {
    dispatch(setCurrentStep("auth"));
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const sections = ["personal", "family", "lineage"];

  return (
    <div className="animate-fadeUp py-5 pb-20">
      <BackButton onClick={handleBack}>{t.back}</BackButton>

      <div className="mt-6 mb-6">
        <div className="mb-3 flex items-center gap-2.5">
          <span
            style={{
              fontFamily: "'Noto Serif Devanagari', serif",
              fontSize: "1.1rem",
              color: dharmData.color,
              fontWeight: 600,
            }}
          >
            {dharmData.symbol}
          </span>
          <span className="text-xs font-black uppercase tracking-widest text-slate-500">
            {dharm?.toUpperCase()} {t.biodata_label.toUpperCase()}
          </span>
        </div>

        <Heading size="clamp(2rem, 7vw, 2.875rem)">
          {isParent ? (
            <>
              {t.form_heading_parent_line1}<br />
              <em className="font-cormorant">{t.form_heading_parent_line2}</em>
            </>
          ) : (
            <>
              {t.form_heading_self_line1}<br />
              <em className="font-cormorant">{t.form_heading_self_line2}</em>
            </>
          )}
        </Heading>

        <SubLine>
          {isParent ? t.form_subline_parent : t.form_subline_self}
        </SubLine>
      </div>

      {isEmpty ? (
        <div className="paste-start">
          <span className="paste-start__here" aria-current="step">{t.fill_it_in}</span>
          <button
            type="button"
            className="button button--secondary"
            onClick={() => navigate("/biodata/paste", { state: { from: "/onboarding" } })}
          >
            {t.paste_biodata}
          </button>
        </div>
      ) : null}

      <div className="mb-5 flex gap-2 overflow-x-auto">
        {sections.map((s) => (
          <button
            key={s}
            onClick={() => setActiveSection(s)}
            className={activeSection === s ? "section-tab section-tab--active" : "section-tab"}
          >
            {s === "personal" ? t.section_personal : s === "family" ? t.section_family : t.section_lineage}
          </button>
        ))}
      </div>

      <div
        className="mb-6 rounded-2xl border border-slate-200 bg-white p-8"
      >
        {activeSection === "personal" && (
          <div className="space-y-7">
            <div>
              <label className="mb-1 flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-600">
                {isParent ? t.field_child_full_name : t.field_full_name}
              </label>
              <input
                type="text"
                placeholder="e.g. Priya Sharma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full border-0 border-b border-slate-300 bg-transparent pb-3 pt-3 font-dm outline-none transition-colors focus:border-amber-600"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-600">
                {t.field_dob}
              </label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full border-0 border-b border-slate-300 bg-transparent pb-3 pt-3 font-dm outline-none transition-colors focus:border-amber-600"
              />
            </div>

            <div>
              <label className="mb-1 text-xs font-black uppercase tracking-widest text-slate-600">
                {t.field_current_city}
              </label>
              <input
                type="text"
                placeholder="e.g. Mumbai, Maharashtra"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full border-0 border-b border-slate-300 bg-transparent pb-3 pt-3 font-dm outline-none transition-colors focus:border-amber-600"
              />
            </div>
          </div>
        )}

        {activeSection === "family" && (
          <div className="space-y-7">
            <div>
              <label className="mb-1 text-xs font-black uppercase tracking-widest text-slate-600">
                {t.field_fathers_name}
              </label>
              <input
                type="text"
                placeholder="e.g. Rakesh Sharma"
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                className="w-full border-0 border-b border-slate-300 bg-transparent pb-3 pt-3 font-dm outline-none transition-colors focus:border-amber-600"
              />
            </div>

            <div>
              <label className="mb-1 text-xs font-black uppercase tracking-widest text-slate-600">
                {t.field_mothers_name}
              </label>
              <input
                type="text"
                placeholder="e.g. Sunita Sharma"
                value={motherName}
                onChange={(e) => setMotherName(e.target.value)}
                className="w-full border-0 border-b border-slate-300 bg-transparent pb-3 pt-3 font-dm outline-none transition-colors focus:border-amber-600"
              />
            </div>
          </div>
        )}

        {activeSection === "lineage" && (
          <div className="space-y-7">
            <div>
              <label className="mb-1 text-xs font-black uppercase tracking-widest text-slate-600">
                {t.field_community}
              </label>
              <input
                type="text"
                placeholder="e.g. Brahmin (Saraswat)"
                value={community}
                onChange={(e) => setCommunity(e.target.value)}
                className="w-full border-0 border-b border-slate-300 bg-transparent pb-3 pt-3 font-dm outline-none transition-colors focus:border-amber-600"
              />
            </div>

            <div>
              <label className="mb-1 text-xs font-black uppercase tracking-widest text-slate-600">
                {t.field_gotra}
              </label>
              <input
                type="text"
                placeholder="e.g. Kashyap"
                value={gotra}
                onChange={(e) => setGotra(e.target.value)}
                className="w-full border-0 border-b border-slate-300 bg-transparent pb-3 pt-3 font-dm outline-none transition-colors focus:border-amber-600"
              />
            </div>
          </div>
        )}
      </div>

      <div className="h-6" />

      <button
        disabled={!canSave}
        onClick={handleNext}
        className="button button--primary w-full"
      >
        {t.finish}
      </button>

      {!canSave && (
        <p
          className="font-cormorant mt-3 text-center text-xs italic text-slate-500"
        >
          {t.form_save_hint}
        </p>
      )}
    </div>
  );
}
