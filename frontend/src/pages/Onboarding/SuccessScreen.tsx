import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "../../store";
import { formatDisplayDate } from "../../utils/formHelpers";
import { getDesignStrings } from "./designStrings";
import { Heading, SubLine, Eyebrow } from "./OnboardingComponents";
import { getStrings } from "./strings";

export function SuccessScreen() {
  const navigate = useNavigate();
  const { language } = useSelector((state: RootState) => state.onboarding);
  const { fullName, dob } = useSelector((state: RootState) => state.bioData.personalDetails);
  const t = getStrings(language || "english");
  const d = getDesignStrings(language || "english");

  return (
    <div className="animate-fadeUp py-12 pb-20">
      <div className="mb-9 text-center">
        <Eyebrow>{d.success_eyebrow}</Eyebrow>
        <Heading size="clamp(2.125rem, 7vw, 3rem)">{d.success_heading(fullName.trim().split(" ")[0])}</Heading>
        <SubLine>{d.success_sub}</SubLine>
      </div>

      {/* Only what the sign-up form really saves. */}
      <dl className="mb-6 grid gap-5 rounded-2xl border border-slate-200 bg-white p-8">
        {[
          [t.field_full_name, fullName],
          [t.field_dob, formatDisplayDate(dob)],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="mb-1 text-sm font-bold text-slate-500">{label}</dt>
            <dd className="font-cormorant m-0 text-2xl font-medium text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-2.5">
        <button
          type="button"
          onClick={() => navigate("/biodata/personal")}
          className="button button--primary w-full"
        >
          {t.next}
        </button>
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="button button--secondary w-full"
        >
          {d.dashboard}
        </button>
      </div>
    </div>
  );
}
