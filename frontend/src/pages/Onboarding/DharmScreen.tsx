import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "../../store";
import { setDharm, setCurrentStep } from "../../store/onboardingSlice";
import type { Dharm } from "../../store/onboardingSlice";
import {
  BackButton,
  Heading,
  SubLine,
  Eyebrow,
  ChoiceTick,
} from "./OnboardingComponents";
import { getStrings } from "./strings";

const DHARMS: Record<
  Dharm,
  {
    label: string;
    script: string;
    symbol: string;
    color: string;
  }
> = {
  hindu: {
    label: "Hindu",
    script: "सनातन",
    symbol: "ॐ",
    color: "var(--gold-600)",
  },
  jain: {
    label: "Jain",
    script: "जैन",
    symbol: "卐",
    color: "var(--color-secondary)",
  },
  sikh: {
    label: "Sikh",
    script: "ਸਿੱਖ",
    symbol: "ੴ",
    color: "var(--color-primary)",
  },
};

export function DharmScreen() {
  const dispatch = useDispatch();
  const { language, dharm } = useSelector((state: RootState) => state.onboarding);
  const t = getStrings(language || "english");

  const handleNext = () => {
    if (dharm) {
      dispatch(setCurrentStep("auth"));
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };

  const handleBack = () => {
    dispatch(setCurrentStep("role"));
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  return (
    <div className="animate-fadeUp py-6 pb-16">
      <BackButton onClick={handleBack}>{t.back}</BackButton>

      <div className="mb-10 mt-8">
        <Eyebrow>{t.chooseFaith}</Eyebrow>
        <Heading>
          {t.dharm_heading_line1}<br />
          <em className="font-cormorant">{t.dharm_heading_line2}</em>
        </Heading>
        <SubLine>{t.chooseFaithSub}</SubLine>
      </div>

      <div className="mb-9 grid grid-cols-3 gap-3">
        {Object.entries(DHARMS).map(([id, d]) => {
          const sel = dharm === id;
          return (
            <button
              key={id}
              onClick={() => dispatch(setDharm(id as Dharm))}
              aria-pressed={sel}
              className={sel ? "choice choice--selected" : "choice"}
            >
              {sel && <ChoiceTick />}
              <div className="flex flex-col items-center justify-center gap-1 px-2 py-8">
                <div
                  className="text-4xl font-semibold leading-none"
                  style={{
                    color: d.color,
                    fontFamily: id === "jain" ? "'DM Sans', sans-serif" : "'Noto Serif Devanagari', serif",
                  }}
                >
                  {d.symbol}
                </div>
                <div
                  className="font-cormorant text-lg font-medium leading-none"
                >
                  {d.label}
                </div>
                <div
                  className="text-xs leading-none text-slate-500"
                  style={{ fontFamily: "'Noto Serif Devanagari', serif" }}
                >
                  {d.script}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <button
        onClick={handleNext}
        disabled={!dharm}
        className="button button--primary w-full"
      >
        {t.next}
      </button>
    </div>
  );
}
