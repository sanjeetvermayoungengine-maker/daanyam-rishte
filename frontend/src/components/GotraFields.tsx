import type { HoroscopeDetails } from "../store/bioDataSlice";
import { updateHoroscope } from "../store/bioDataSlice";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { FormField } from "./FormField";
import type { TextKey } from "../i18n/text";
import type { Role } from "../store/onboardingSlice";
import { useText } from "../i18n/useText";

type GotraKey = "gotra" | "motherGotra" | "dadiGotra" | "naniGotra";

/**
 * A parent filling this in could easily give their own mother's gotra as the
 * nani's, so say whose relatives we mean. When we do not know who the biodata
 * is for (an older draft, another phone), the words fit either case.
 */
const words: Record<Role | "unknown", Record<GotraKey | "own" | "intro", TextKey>> = {
  self: {
    own: "Your gotra",
    gotra: "Father's side",
    motherGotra: "Your mother's family, by birth",
    dadiGotra: "Your father's mother, by birth",
    naniGotra: "Your mother's mother, by birth",
    intro: "Add the ones you know."
  },
  parent: {
    own: "Your child's gotra",
    gotra: "Father's side",
    motherGotra: "Your child's mother's family, by birth",
    dadiGotra: "Your child's father's mother, by birth",
    naniGotra: "Your child's mother's mother, by birth",
    intro: "These are your child's relatives, not yours. Add the ones you know."
  },
  unknown: {
    own: "Gotra",
    gotra: "Father's side",
    motherGotra: "Mother's family, by birth",
    dadiGotra: "Father's mother, by birth",
    naniGotra: "Mother's mother, by birth",
    intro: "Relatives of the person this biodata is for. Add the ones you know."
  }
};

export function GotraFields() {
  const t = useText();
  const dispatch = useAppDispatch();
  const horoscope = useAppSelector((state) => state.bioData.horoscope);
  const help = words[useAppSelector((state) => state.onboarding.role) ?? "unknown"];

  const fields: Array<{ key: GotraKey; label: TextKey }> = [
    { key: "gotra", label: help.own },
    { key: "motherGotra", label: "Mother's gotra" },
    { key: "dadiGotra", label: "Dadi's gotra" },
    { key: "naniGotra", label: "Nani's gotra" }
  ];

  return (
    <section aria-labelledby="gotra-heading">
      <div className="subsection-header">
        <h2 id="gotra-heading">{t("Gotra")}</h2>
      </div>
      <p className="muted-text gotra-intro">
        {t(help.intro)} {t("For the women, give the gotra they were born into, not the one after marriage.")}
      </p>
      <div className="form-grid gotra-grid">
        {fields.map(({ key, label }) => (
          <FormField
            key={key}
            label={t(label)}
            name={key}
            value={horoscope[key] ?? ""}
            helperText={t(help[key])}
            onChange={(value) => dispatch(updateHoroscope({ [key]: value } as Partial<HoroscopeDetails>))}
          />
        ))}
      </div>
    </section>
  );
}
