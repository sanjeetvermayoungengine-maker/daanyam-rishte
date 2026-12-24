import type { HoroscopeDetails } from "../store/bioDataSlice";
import { updateHoroscope } from "../store/bioDataSlice";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { FormField } from "./FormField";

type GotraKey = "gotra" | "motherGotra" | "dadiGotra" | "naniGotra";

/**
 * A parent filling this in could easily give their own mother's gotra as the
 * nani's, so say whose relatives we mean. When we do not know who the biodata
 * is for (an older draft, another phone), the words fit either case.
 */
const words = {
  self: { own: "Your gotra", whose: "Your ", intro: "Add the ones you know." },
  parent: {
    own: "Your child's gotra",
    whose: "Your child's ",
    intro: "These are your child's relatives, not yours. Add the ones you know."
  },
  unknown: { own: "Gotra", whose: "", intro: "Relatives of the person this biodata is for. Add the ones you know." }
};

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function GotraFields() {
  const dispatch = useAppDispatch();
  const horoscope = useAppSelector((state) => state.bioData.horoscope);
  const { own, whose, intro } = words[useAppSelector((state) => state.onboarding.role) ?? "unknown"];

  const fields: Array<{ key: GotraKey; label: string; help: string }> = [
    { key: "gotra", label: own, help: "Father's side" },
    { key: "motherGotra", label: "Mother's gotra", help: capitalize(`${whose}mother's family, by birth`) },
    { key: "dadiGotra", label: "Dadi's gotra", help: capitalize(`${whose}father's mother, by birth`) },
    { key: "naniGotra", label: "Nani's gotra", help: capitalize(`${whose}mother's mother, by birth`) }
  ];

  return (
    <section aria-labelledby="gotra-heading">
      <div className="subsection-header">
        <h2 id="gotra-heading">Gotra</h2>
      </div>
      <p className="muted-text gotra-intro">
        {intro} For the women, give the gotra they were born into, not the one after marriage.
      </p>
      <div className="form-grid form-grid--two">
        {fields.map(({ key, label, help }) => (
          <FormField
            key={key}
            label={label}
            name={key}
            value={horoscope[key] ?? ""}
            helperText={help}
            onChange={(value) => dispatch(updateHoroscope({ [key]: value } as Partial<HoroscopeDetails>))}
          />
        ))}
      </div>
    </section>
  );
}
