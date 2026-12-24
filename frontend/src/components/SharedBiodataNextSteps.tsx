import { Link } from "react-router-dom";
import { track } from "../analytics/analytics";
import { Illustration } from "./Illustration";

const DAANYAM_MATCH_URL =
  "https://daanyam.in/kundli-matching?utm_source=rishte&utm_medium=shared_biodata&utm_campaign=check_match";
const MATCH_PATRIKA_URL =
  "https://daanyam.in/kundli-matching?utm_source=rishte&utm_medium=shared_biodata&utm_campaign=match_patrika";
export const CREATE_BIODATA_URL = "/onboarding?utm_source=rishte&utm_medium=shared_biodata&utm_campaign=create_own";

type NextStepsProps = {
  name: string;
  /**
   * "check": no match on this page, so send them to Daanyam.
   * "form": the match form is above. "result": they have just seen the score.
   */
  step?: "check" | "form" | "result";
};

/**
 * The family who opens a shared biodata is deciding on a match. Offer what
 * comes next: the match, the full Match Patrika, and their own biodata.
 */
export function SharedBiodataNextSteps({ name, step = "check" }: NextStepsProps) {
  const createOwn = (
    <Link
      className="button button--secondary"
      to={CREATE_BIODATA_URL}
      onClick={() => track("rishte_create_own_clicked", { placement: step === "check" ? "next_steps" : `match_${step}` })}
    >
      Make your child's biodata, free
    </Link>
  );

  if (step === "form") {
    return (
      <aside className="shared-next-steps" aria-label="Next steps">
        <div>
          <h2>Want a biodata like this one?</h2>
          <p className="muted-text">Make one for your child and share it by private link. It's free.</p>
        </div>
        <div className="shared-next-steps__actions">{createOwn}</div>
      </aside>
    );
  }

  if (step === "result") {
    return (
      <aside className="shared-next-steps" aria-label="Next steps">
        <div>
          <h2>What would you like to do next?</h2>
          <p className="muted-text">
            The full Match Patrika reads both charts in depth: all 8 kootas, doshas and what cancels them, and good
            times to marry. You'll enter both birth details again on Daanyam, because we don't pass them on.
          </p>
        </div>
        <div className="shared-next-steps__actions">
          <a
            className="button button--primary"
            href={MATCH_PATRIKA_URL}
            target="_blank"
            rel="noopener"
            onClick={() => track("rishte_match_clicked", { placement: "match_result" })}
          >
            See the full Match Patrika, ₹299
          </a>
          {createOwn}
        </div>
      </aside>
    );
  }

  return (
    <aside className="shared-next-steps" aria-label="Next steps">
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
            See the gun milan score out of 36, plus Manglik and Nadi dosha for {name || "this profile"} and your
            child. It's free on Daanyam and takes a minute.
          </p>
        </div>
      </div>
      <div className="shared-next-steps__actions">
        <a
          className="button button--primary"
          href={DAANYAM_MATCH_URL}
          target="_blank"
          rel="noopener"
          onClick={() => track("rishte_match_clicked", { placement: "next_steps" })}
        >
          Check the match on Daanyam
        </a>
        {createOwn}
      </div>
    </aside>
  );
}
