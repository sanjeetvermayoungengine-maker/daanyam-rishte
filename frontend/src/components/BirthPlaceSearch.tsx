import { useEffect, useState } from "react";
import { searchBirthPlacesApi } from "../services/geocodingApi";
import { dedupeBirthPlaceMatches } from "../utils/locationInput";
import { FormField } from "./FormField";
import type { TextKey } from "../i18n/text";
import { useText } from "../i18n/useText";

export type ChosenPlace = { displayName: string; latitude: number; longitude: number; timezone: string };
type Candidate = Awaited<ReturnType<typeof searchBirthPlacesApi>>[number];

type BirthPlaceSearchProps = {
  value: ChosenPlace | null;
  error?: string;
  onChange: (place: ChosenPlace | null) => void;
};

/** Several towns share a name, so the family always taps the right one. */
export function BirthPlaceSearch({ value, error, onChange }: BirthPlaceSearchProps) {
  const t = useText();
  const [query, setQuery] = useState(value?.displayName ?? "");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [status, setStatus] = useState<TextKey | "">("");

  useEffect(() => {
    const text = query.trim();
    setCandidates([]);
    if (value || text.length < 2) {
      setStatus("");
      return;
    }
    let cancelled = false;
    setStatus("Searching...");
    const timeout = window.setTimeout(() => {
      searchBirthPlacesApi(text)
        .then((matches) => {
          if (cancelled) return;
          const usable = dedupeBirthPlaceMatches(matches).filter((match) => match.timezone);
          setCandidates(usable);
          setStatus(
            usable.length ? "Tap the right place." : "We couldn't find that place. Try the nearest town or city."
          );
        })
        .catch(() => {
          if (!cancelled) setStatus("We couldn't search for places just now. Please try again.");
        });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [query, value]);

  const choose = (match: Candidate) => {
    setQuery(match.displayName);
    onChange({
      displayName: match.displayName,
      latitude: match.latitude,
      longitude: match.longitude,
      timezone: match.timezone ?? "",
    });
  };

  return (
    <div className="match-place">
      <FormField
        label={t("Birth place")}
        name="match-place"
        value={query}
        placeholder={t("Town or city")}
        error={value ? undefined : error}
        onChange={(text) => {
          setQuery(text);
          if (value) onChange(null);
        }}
      />
      <p className="field-helper" aria-live="polite">{status ? t(status) : null}</p>
      {candidates.length ? (
        <div className="location-candidate-list">
          {candidates.map((match) => (
            <button
              key={`${match.latitude},${match.longitude},${match.displayName}`}
              className="location-candidate"
              type="button"
              onClick={() => choose(match)}
            >
              <strong>{match.displayName}</strong>
              <span>{[match.state ?? match.region, match.country].filter(Boolean).join(", ")}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
