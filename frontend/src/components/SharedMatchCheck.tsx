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

type SharedMatchCheckProps = {
  token: string;
  /** First name, or empty when the link hides it. */
  name: string;
  /** Gaps the page can already see, so nobody fills in the form for nothing. */
  missing: MissingBirthDetail[];
};

const MANGLIK_TEXT: Record<ShareMatch["manglik"], string> = {
  neither: "No Mangal dosha in either chart",
  both: "Mangal dosha in both charts, which tradition reads as balanced",
  one: "Mangal dosha in one chart. Worth a closer look",
  unknown: "We couldn't read this from the charts",
};

const PLACEMENT = { placement: "shared_biodata" };

/** The family who opened the link checks gun milan here. Their details stay in this form. */
export function SharedMatchCheck({ token, name, missing }: SharedMatchCheckProps) {
  const [childIs, setChildIs] = useState<ShareMatchInput["childIs"] | "">("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [place, setPlace] = useState<ChosenPlace | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState("");
  /** Set when a match can't be worked out on this link at all. */
  const [blocked, setBlocked] = useState(missing.length ? missingMessage(name, missing) : "");
  const [match, setMatch] = useState<ShareMatch | null>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (match) resultHeading.current?.focus();
  }, [match]);

  const today = new Date().toISOString().slice(0, 10);
  const errors = {
    childIs: childIs ? "" : "Choose one, so we compare the charts the right way round.",
    date: !date ? "Add the birth date." : date > today ? "Check the birth date." : "",
    time: time ? "" : "Add the birth time. The match can't be worked out without it.",
    place: place ? "" : "Search for the birth place, then tap it in the list.",
  };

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
      if (failure.code === "shared_details_missing") setBlocked(missingMessage(name, failure.missing));
      else if (["horoscope_hidden", "revoked", "expired", "not_found"].includes(failure.code)) {
        setBlocked("The sender has changed or ended this link, so the match can't be checked here.");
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
        <section className="shared-next-steps" aria-label="Kundli match">
          <p role="status">{blocked}</p>
        </section>
        <SharedBiodataNextSteps name={name} />
      </>
    );
  }

  if (match) {
    return (
      <>
        <section className="shared-next-steps match-result" aria-label="Kundli match">
          <div>
            <p className="eyebrow">Kundli match</p>
            <h2 ref={resultHeading} tabIndex={-1}>
              <span className="match-result__score">{match.total}</span> out of {match.max}
            </h2>
            <p>{match.verdict}</p>
          </div>
          <dl className="match-result__facts">
            <div>
              <dt>Nadi dosha</dt>
              <dd>{match.nadiDosha ? "Present. Worth a closer look" : "Not present"}</dd>
            </div>
            <div>
              <dt>Manglik</dt>
              <dd>{MANGLIK_TEXT[match.manglik]}</dd>
            </div>
          </dl>
          <p className="muted-text">
            Worked out from both birth charts. Gun milan is one part of the decision; the families and the couple decide
            the rest.
          </p>
          <button className="button button--secondary" type="button" onClick={() => setMatch(null)}>
            Change the birth details
          </button>
        </section>
        <SharedBiodataNextSteps name={name} step="result" />
      </>
    );
  }

  const other = childIs === "groom" ? "bride" : "groom";
  return (
    <>
      <section className="shared-next-steps" aria-label="Kundli match">
        <div className="next-steps-picture">
          <Illustration
            name="match"
            alt="A mother and a grandmother laugh over a phone while the young pair share samosas on the balcony"
            sizes="(max-width: 720px) 90vw, 380px"
          />
          <div>
            <p className="eyebrow">Considering this rishta?</p>
            <h2>Check the kundli match with your child</h2>
            <p className="muted-text">
              See the gun milan score out of 36, Nadi dosha and Manglik here. It's free, and you don't need to sign in.
            </p>
          </div>
        </div>
        <form className="form-grid" noValidate onSubmit={submit}>
          <fieldset className="segmented-field match-side" aria-describedby="match-side-note">
            <legend>Your child is the</legend>
            {(["groom", "bride"] as const).map((side) => (
              <button
                key={side}
                className={childIs === side ? "segment segment--active" : "segment"}
                type="button"
                aria-pressed={childIs === side}
                onClick={() => setChildIs(side)}
              >
                {side === "groom" ? "Groom" : "Bride"}
              </button>
            ))}
            <p id="match-side-note" className={submitted && errors.childIs ? "field-error" : "field-helper"}>
              {childIs ? `${name || "The person in this biodata"} is the ${other}.` : submitted ? errors.childIs : ""}
            </p>
          </fieldset>
          <div className="form-grid form-grid--two">
            <FormField
              label="Your child's birth date" name="match-date" type="date" value={date}
              error={submitted ? errors.date : undefined} onChange={setDate}
            />
            <FormField
              label="Birth time" name="match-time" type="time" value={time}
              helperText="From the birth certificate or kundli."
              error={submitted ? errors.time : undefined} onChange={setTime}
            />
          </div>
          <BirthPlaceSearch value={place} error={submitted ? errors.place : undefined} onChange={setPlace} />
          {message ? <p className="field-error" role="alert">{message}</p> : null}
          <button className="button button--primary" type="submit" disabled={checking}>
            {checking ? "Checking the match..." : "Check the match"}
          </button>
          <p className="field-helper">
            We use these details once and don't save them. The other family isn't told that you checked.
          </p>
        </form>
      </section>
      <SharedBiodataNextSteps name={name} step="form" />
    </>
  );
}

function missingMessage(name: string, missing: MissingBirthDetail[]): string {
  return `${name ? `${name}'s biodata` : "This biodata"} doesn't have the ${listMissing(missing)} yet, so the match can't be checked here. You can ask the family for it.`;
}
