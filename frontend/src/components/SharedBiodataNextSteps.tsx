import { Link } from "react-router-dom";
import { track } from "../analytics/analytics";
import { Illustration } from "./Illustration";

const DAANYAM_MATCH_URL =
  "https://daanyam.in/kundli-matching?utm_source=rishte&utm_medium=shared_biodata&utm_campaign=check_match";
export const CREATE_BIODATA_URL = "/onboarding?utm_source=rishte&utm_medium=shared_biodata&utm_campaign=create_own";

/**
 * The family who opens a shared biodata is deciding on a match. Offer the two
 * next steps: check the kundli match on Daanyam, and make their own biodata.
 */
export function SharedBiodataNextSteps({ name }: { name: string }) {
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
        <Link
          className="button button--secondary"
          to={CREATE_BIODATA_URL}
          onClick={() => track("rishte_create_own_clicked", { placement: "next_steps" })}
        >
          Make your child's biodata, free
        </Link>
      </div>
    </aside>
  );
}
