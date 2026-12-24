import { useDispatch, useSelector } from "react-redux";
import { Illustration, type IllustrationName } from "../../components/Illustration";
import type { RootState } from "../../store";
import { setRole, setCurrentStep } from "../../store/onboardingSlice";
import type { Role } from "../../store/onboardingSlice";
import { BackButton, ChoiceTick, Heading, SubLine, Eyebrow } from "./OnboardingComponents";
import { getStrings } from "./strings";

export function RoleScreen() {
  const dispatch = useDispatch();
  const { language, role } = useSelector((state: RootState) => state.onboarding);
  const t = getStrings(language || "english");

  const roles: Array<{ id: Role; picture: IllustrationName; title: string; desc: string }> = [
    { id: "self", picture: "for-myself", title: t.role_self, desc: t.role_self_desc },
    { id: "parent", picture: "for-my-child", title: t.role_parent, desc: t.role_parent_desc },
  ];

  const handleNext = () => {
    if (role) {
      dispatch(setCurrentStep("dharm"));
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };

  const handleBack = () => {
    dispatch(setCurrentStep("language"));
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  return (
    <div className="animate-fadeUp pb-8 pt-3">
      <BackButton onClick={handleBack}>{t.back}</BackButton>

      <div className="mb-6 mt-3">
        <Eyebrow>{t.appTag}</Eyebrow>
        <Heading>{t.role_title}</Heading>
        <SubLine>{t.role_sub}</SubLine>
      </div>

      <div className="role-choices mb-6">
        {roles.map(({ id, picture, title, desc }) => (
          <button
            key={id}
            type="button"
            aria-pressed={role === id}
            onClick={() => dispatch(setRole(id))}
            className={role === id ? "choice choice--selected" : "choice"}
          >
            {role === id && <ChoiceTick />}
            <Illustration name={picture} alt="" sizes="200px" />
            <h3 className="font-cormorant mb-1 mt-2 font-medium leading-tight tracking-tight">{title}</h3>
            <p className="text-sm leading-snug text-slate-500">{desc}</p>
          </button>
        ))}
      </div>

      <button onClick={handleNext} disabled={!role} className="button button--primary w-full">
        {t.next}
      </button>
    </div>
  );
}
