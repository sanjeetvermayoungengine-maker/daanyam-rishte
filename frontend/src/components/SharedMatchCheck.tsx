import { useEffect, useRef, useState, type FormEvent } from "react";
import { track } from "../analytics/analytics";
import {
  checkShareMatchApi,
  type MissingBirthDetail,
  type ShareMatch,
  type ShareMatchError,
  type ShareMatchInput,
} from "../services/matchApi";
import { listMissing } from "../utils/matchCheck";
import { BirthPlaceSearch, type ChosenPlace } from "./BirthPlaceSearch";
import { FormField } from "./FormField";
import { Illustration } from "./Illustration";
import { SharedBiodataNextSteps } from "./SharedBiodataNextSteps";
import { joinNames, type TextKey, type Translate } from "../i18n/text";
import { useText } from "../i18n/useText";

type SharedMatchCheckProps = {
  token: string;
  /** First name, or empty when the link hides it. */
  name: string;
  /** Gaps the page can already see, so nobody fills in the form for nothing. */
  missing: MissingBirthDetail[];
};

const MANGLIK_TEXT: Record<ShareMatch["manglik"], TextKey> = {
  neither: "No Mangal dosha in either chart",
  both: "Mangal dosha in both charts, which tradition reads as balanced",
  one: "Mangal dosha in one chart. Worth a closer look",
  unknown: "We couldn't read this from the charts",
};

const PLACEMENT = { placement: "shared_biodata" };

/** The family who opened the link checks gun milan here. Their details stay in this form. */
export function SharedMatchCheck({ token, name, missing }: SharedMatchCheckProps) {
  const t = useText();
  const [childIs, setChildIs] = useState<ShareMatchInput["childIs"] | "">("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [place, setPlace] = useState<ChosenPlace | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState<TextKey | "">("");
  /** Set when a match can't be worked out on this link at all. */
  const [blocked, setBlocked] = useState<MissingBirthDetail[] | "link_changed" | null>(missing.length ? missing : null);
  const [match, setMatch] = useState<ShareMatch | null>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (match) resultHeading.current?.focus();
  }, [match]);

  const today = new Date().toISOString().slice(0, 10);
  const errors: Record<"childIs" | "date" | "time" | "place", TextKey | ""> = {
    childIs: childIs ? "" : "Choose one, so we compare the charts the right way round.",
    date: !date ? "Add the birth date." : date > today ? "Check the birth date." : "",
    time: time ? "" : "Add the birth time. The match can't be worked out without it.",
    place: place ? "" : "Search for the birth place, then tap it in the list.",
  };

  const showError = (problem: TextKey | "") => (submitted && problem ? t(problem) : undefined);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    setMessage("");
    if (checking || !childIs || !place || errors.date || errors.time) return;

    setChecking(true);
    track("rishte_match_submitted", PLACEMENT);
    try {
      const { latitude, longitude, timezone } = place;
      setMatch(await checkShareMatchApi(token, { childIs, birth: { date, time, latitude, longitude, timezone } }));
      track("rishte_match_result_viewed", PLACEMENT);
    } catch (error) {
      const failure = error as ShareMatchError;
      if (failure.code === "shared_details_missing") setBlocked(failure.missing);
      else if (["horoscope_hidden", "revoked", "expired", "not_found"].includes(failure.code)) {
        setBlocked("link_changed");
      } else if (failure.code === "invalid_details") setMessage("Please check the birth date, time and place.");
      else if (failure.code === "rate_limited") {
        setMessage("There have been many checks in the last hour. Please try again a little later.");
      } else setMessage("We couldn't check the match just now. Please try again.");
    } finally {
      setChecking(false);
    }
  };

  if (blocked) {
    return (
      <>
        <section className="shared-next-steps" aria-label={t("Kundli match")}>
          <p role="status">
            {blocked === "link_changed"
              ? t("The sender has changed or ended this link, so the match can't be checked here.")
              : t(
                  name
                    ? "{name}'s biodata doesn't have the {missing} yet, so the match can't be checked here. You can ask the family for it."
                    : "This biodata doesn't have the {missing} yet, so the match can't be checked here. You can ask the family for it.",
                  { name, missing: listMissing(blocked, t) }
                )}
          </p>
        </section>
        <SharedBiodataNextSteps name={name} />
      </>
    );
  }

  if (match) {
    return (
      <>
        <section className="shared-next-steps match-result" aria-label={t("Kundli match")}>
          <div>
            <p className="eyebrow">{t("Kundli match")}</p>
            <h2 ref={resultHeading} tabIndex={-1}>
              <span className="match-result__score">{match.total}</span> {t("out of {max}", { max: match.max })}
            </h2>
            <p>{describeVerdict(match, t)}</p>
          </div>
          <dl className="match-result__facts">
            <div>
              <dt>{t("Nadi dosha")}</dt>
              <dd>{match.nadiDosha ? t("Present. Worth a closer look") : t("Not present")}</dd>
            </div>
            <div>
              <dt>{t("Manglik")}</dt>
              <dd>{t(MANGLIK_TEXT[match.manglik])}</dd>
            </div>
          </dl>
          <p className="muted-text">
            {t("Worked out from both birth charts. Gun milan is one part of the decision; the families and the couple decide the rest.")}
          </p>
          <button className="button button--secondary" type="button" onClick={() => setMatch(null)}>
            {t("Change the birth details")}
          </button>
        </section>
        <SharedBiodataNextSteps name={name} step="result" />
      </>
    );
  }

  const person = name || t("The person in this biodata");
  return (
    <>
      <section className="shared-next-steps" aria-label={t("Kundli match")}>
        <div className="next-steps-picture">
          <Illustration
            name="match"
            alt={t("A mother and a grandmother laugh over a phone while the young pair share samosas on the balcony")}
            sizes="(max-width: 720px) 90vw, 380px"
          />
          <div>
            <p className="eyebrow">{t("Considering this rishta?")}</p>
            <h2>{t("Check the kundli match with your child")}</h2>
            <p className="muted-text">
              {t("See the gun milan score out of 36, Nadi dosha and Manglik here. It's free, and you don't need to sign in.")}
            </p>
          </div>
        </div>
        <form className="form-grid" noValidate onSubmit={submit}>
          <fieldset className="segmented-field match-side" aria-describedby="match-side-note">
            <legend>{t("Your child is the")}</legend>
            {(["groom", "bride"] as const).map((side) => (
              <button
                key={side}
                className={childIs === side ? "segment segment--active" : "segment"}
                type="button"
                aria-pressed={childIs === side}
                onClick={() => setChildIs(side)}
              >
                {side === "groom" ? t("Groom") : t("Bride")}
              </button>
            ))}
            <p id="match-side-note" className={submitted && errors.childIs ? "field-error" : "field-helper"}>
              {childIs
                ? t(childIs === "groom" ? "{name} is the bride." : "{name} is the groom.", { name: person })
                : submitted && errors.childIs
                  ? t(errors.childIs)
                  : ""}
            </p>
          </fieldset>
          <div className="form-grid form-grid--two">
            <FormField
              label={t("Your child's birth date")} name="match-date" type="date" value={date}
              error={showError(errors.date)} onChange={setDate}
            />
            <FormField
              label={t("Birth time")} name="match-time" type="time" value={time}
              helperText={t("From the birth certificate or kundli.")}
              error={showError(errors.time)} onChange={setTime}
            />
          </div>
          <BirthPlaceSearch value={place} error={showError(errors.place)} onChange={setPlace} />
          {message ? <p className="field-error" role="alert">{t(message)}</p> : null}
          <button className="button button--primary" type="submit" disabled={checking}>
            {checking ? t("Checking the match...") : t("Check the match")}
          </button>
          <p className="field-helper">
            {t("We use these details once and don't save them. The other family isn't told that you checked.")}
          </p>
        </form>
      </section>
      <SharedBiodataNextSteps name={name} step="form" />
    </>
  );
}

/**
 * The server writes the verdict in English. In Hindi we say the same from the
 * same facts and points (daanyam-webapp, lib/rishte/shareMatch.ts).
 */
function describeVerdict(match: ShareMatch, t: Translate): string {
  if (t.language === "english") return match.verdict;
  const verdict = t(
    match.total >= 24
      ? "A strong match on gun milan."
      : match.total >= 18
        ? "A good match. It meets the 18 points families usually look for."
        : "Below the 18 points families usually look for. The full charts can say more than the score."
  );
  const closer = [
    match.nadiDosha ? t("Nadi dosha") : "",
    match.manglik === "one" ? t("Mangal dosha in one chart") : ""
  ].filter(Boolean);
  if (!closer.length) return verdict;
  return `${verdict} ${t("Look more closely at {doshas} before you decide.", { doshas: joinNames(closer, t) })}`;
}
