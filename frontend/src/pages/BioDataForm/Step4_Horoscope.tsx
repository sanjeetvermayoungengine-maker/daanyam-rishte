import { FormEvent, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FormBar } from "../../components/FormBar";
import { FormField } from "../../components/FormField";
import { Illustration } from "../../components/Illustration";
import { StepIndicator } from "../../components/StepIndicator";
import { searchBirthPlacesApi } from "../../services/geocodingApi";
import { generateKundliApi } from "../../services/kundliApi";
import {
  setCurrentStep,
  setHoroscopeComputationError,
  setHoroscopeComputationLoading,
  setHoroscopeComputationSuccess,
  updateHoroscope,
  type HoroscopeDetails,
  type ResolvedBirthPlace,
  type MarsDosha
} from "../../store/bioDataSlice";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { getBirthPlaceLabel, getComputedKundli, hasResolvedBirthPlace } from "../../utils/horoscope";
import { dedupeBirthPlaceMatches, findClearBirthPlaceMatch, tryResolveSharedLocation } from "../../utils/locationInput";
import { showFirstProblem } from "../../utils/showFirstProblem";
import { hasErrors, validateHoroscopeDetails } from "../../utils/validation";
import type { TextKey } from "../../i18n/text";
import { useText } from "../../i18n/useText";

export function Step4Horoscope() {
  const t = useText();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const horoscope = useAppSelector((state) => state.bioData.horoscope);
  const [submitted, setSubmitted] = useState(false);
  const [computeMessage, setComputeMessage] = useState<TextKey | "">("");
  const [locationCandidates, setLocationCandidates] = useState<ResolvedBirthPlace[]>([]);
  const [locationSearchError, setLocationSearchError] = useState<TextKey | "">("");
  const [locationStatusMessage, setLocationStatusMessage] = useState<TextKey | "">("");
  const [isSearchingLocations, setIsSearchingLocations] = useState(false);
  const errors = useMemo(() => validateHoroscopeDetails(horoscope), [horoscope]);
  const isInvalid = hasErrors(errors);
  const computed = getComputedKundli(horoscope);
  const resolvedBirthPlace = getBirthPlaceLabel(horoscope);
  const hasResolvedLocation = hasResolvedBirthPlace(horoscope);

  const showError = (problem?: TextKey) => (submitted && problem ? t(problem) : undefined);

  const updateField = (key: keyof HoroscopeDetails, value: string) => {
    dispatch(updateHoroscope({ [key]: value }));
  };

  const handleBirthPlaceChange = (value: string) => {
    const sharedLocation = tryResolveSharedLocation(value);

    dispatch(updateHoroscope({
      birthPlace: value,
      selectedBirthPlaceLabel: sharedLocation?.displayName ?? "",
      birthLatitude: sharedLocation ? String(sharedLocation.latitude) : "",
      birthLongitude: sharedLocation ? String(sharedLocation.longitude) : "",
      birthLocation: sharedLocation
    }));
    setLocationCandidates([]);
    setLocationStatusMessage(
      sharedLocation
        ? "We found the place from your map link. You can still search for another place."
        : ""
    );
    setLocationSearchError("");
  };

  const handleSelectLocation = (location: ResolvedBirthPlace & { timezone?: string }) => {
    const { timezone, ...place } = location;
    dispatch(updateHoroscope({
      birthPlace: place.displayName,
      selectedBirthPlaceLabel: place.displayName,
      birthLatitude: String(place.latitude),
      birthLongitude: String(place.longitude),
      birthLocation: place,
      ...(timezone ? { birthTimezone: timezone } : {})
    }));
    setComputeMessage("");
    setLocationSearchError("");
    setLocationStatusMessage("Birth place saved.");
  };

  useEffect(() => {
    const query = horoscope.birthPlace.trim();
    const sharedLocation = tryResolveSharedLocation(query);

    if (!query || sharedLocation) {
      setLocationCandidates([]);
      setIsSearchingLocations(false);
      if (!query) {
        setLocationSearchError("");
        setLocationStatusMessage("");
      }
      return;
    }

    if (query.length < 2) {
      setLocationCandidates([]);
      setLocationSearchError("");
      setLocationStatusMessage("");
      setIsSearchingLocations(false);
      return;
    }

    let cancelled = false;
    const timeout = window.setTimeout(async () => {
      setIsSearchingLocations(true);
      setLocationSearchError("");

      try {
        const matches = dedupeBirthPlaceMatches(await searchBirthPlacesApi(query));
        if (cancelled) {
          return;
        }

        const clearMatch = findClearBirthPlaceMatch(query, matches);
        if (clearMatch) {
          handleSelectLocation(clearMatch);
          setLocationCandidates(matches.length > 1 ? matches : []);
        } else {
          setLocationCandidates(matches);
          setLocationStatusMessage(matches.length > 0 ? "Choose the closest place from this list." : "");

          if (matches.length === 0) {
            setLocationSearchError("We couldn't find that place yet. Try a broader city, district, landmark, or hospital name.");
          }
        }
      } catch {
        if (cancelled) {
          return;
        }

        setLocationSearchError("We could not search for places right now. Please try again.");
        setLocationCandidates([]);
        setLocationStatusMessage("");
      } finally {
        if (!cancelled) {
          setIsSearchingLocations(false);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [horoscope.birthPlace]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
    setComputeMessage("");

    if (isInvalid || !computed) {
      setComputeMessage(
        isInvalid
          ? "Fill in the birth details above and create the kundli, or tap Skip for now and add them later."
          : "Create the kundli to continue, or tap Skip for now and add it later."
      );
      showFirstProblem(event.currentTarget);
      return;
    }

    goToTemplate();
  };

  // Moves on without a kundli. Everything typed so far stays in the draft, and
  // empty fields stay empty: we never guess a birth time.
  const goToTemplate = () => {
    dispatch(setCurrentStep(5));
    navigate("/biodata/template");
  };

  const resolveGenerationError = (error: unknown): TextKey => {
    if (typeof error === "object" && error && "response" in error) {
      const response = (error as { response?: { status?: number } }).response;
      // Server messages are written for developers, so say it in our own words.
      if (response?.status === 400 || response?.status === 422) {
        return "Please check the birth date, time and place, then try again.";
      }
    }

    return "We could not create the kundli right now. Please try again, or skip it for now.";
  };

  const handleGenerateKundli = async () => {
    setSubmitted(true);
    setComputeMessage("");

    if (isInvalid) {
      return;
    }

    if (!hasResolvedLocation) {
      dispatch(setHoroscopeComputationError("Choose the birth place from the list first." satisfies TextKey));
      return;
    }

    dispatch(setHoroscopeComputationLoading());

    try {
      const { kundli, manglik } = await generateKundliApi({
        dob: horoscope.dob,
        birthTime: horoscope.birthTime,
        birthPlace: horoscope.birthPlace,
        selectedBirthPlaceLabel: horoscope.selectedBirthPlaceLabel,
        birthLatitude: horoscope.birthLatitude,
        birthLongitude: horoscope.birthLongitude,
        birthTimezone: horoscope.birthTimezone,
        birthLocation: horoscope.birthLocation
      });

      dispatch(setHoroscopeComputationSuccess(kundli));
      if (manglik) {
        // Calculated from the birth chart; the family can still override it below.
        dispatch(updateHoroscope({ marsDosha: manglik.status }));
      }
    } catch (error) {
      dispatch(setHoroscopeComputationError(resolveGenerationError(error)));
    }
  };

  return (
    <section className="page-shell page-shell--narrow page-shell--steps">
      <form className="form-panel" onSubmit={handleSubmit}>
        <StepIndicator current={4} />
        <div className="section-heading">
          <p className="eyebrow">{t("Horoscope")}</p>
          <h1>{t("Kundali details")}</h1>
          <p className="muted-text">{t("Add the birth details and we will make the kundli for you.")}</p>
        </div>

        <div className="birth-time-help">
          <Illustration
            name="birth-time"
            alt={t("A mother searches a steel trunk of baby clothes and old papers while her daughter finds her baby socks")}
            sizes="300px"
          />
          <p>
            {t("Families usually find the birth time on the birth certificate, in hospital papers or on an old kundli.")}
          </p>
        </div>

        <div className="form-grid form-grid--two">
          <FormField
            label={t("Date of Birth")}
            name="horoscopeDob"
            type="date"
            value={horoscope.dob}
            required
            error={showError(errors.dob)}
            onChange={(value) => updateField("dob", value)}
          />
          <FormField
            label={t("Birth Time")}
            name="birthTime"
            type="time"
            value={horoscope.birthTime}
            required
            error={showError(errors.birthTime)}
            onChange={(value) => updateField("birthTime", value)}
          />
          <FormField
            label={t("Birth Place")}
            name="birthPlace"
            value={horoscope.birthPlace}
            required
            error={showError(errors.birthPlace)}
            helperText={t("Type a city, town, area, landmark, or hospital. You can also paste a Google Maps share link.")}
            placeholder={t("Eg. New Delhi, Apollo Hospital Chennai, or a Google Maps link")}
            onChange={handleBirthPlaceChange}
          />
          <FormField
            label={t("Birth Timezone")}
            name="birthTimezone"
            value={horoscope.birthTimezone}
            helperText={t("Leave this as it is for a birth in India.")}
            onChange={(value) => updateField("birthTimezone", value)}
          />
        </div>

        <section className="birthplace-lookup" aria-live="polite">
          <div className="birthplace-lookup__header">
            <p className="eyebrow">{t("Birth place")}</p>
            {isSearchingLocations ? <span className="status-pill status-pill--muted">{t("Searching")}</span> : null}
          </div>

          {locationSearchError ? <p className="field-error">{t(locationSearchError)}</p> : null}
          {!locationSearchError && locationStatusMessage ? (
            <p className="field-helper">{t(locationStatusMessage)}</p>
          ) : null}

          {hasResolvedLocation ? (
            <div className="location-selection">
              <strong>{resolvedBirthPlace}</strong>
            </div>
          ) : (
            <p className="muted-text">
              {t("Places will show here as you type. Tap the right one.")}
            </p>
          )}

          {locationCandidates.length > 0 ? (
            <div className="location-candidate-list">
              {locationCandidates.map((location) => {
                const isSelected = horoscope.selectedBirthPlaceLabel === location.displayName;
                return (
                  <button
                    key={`${location.displayName}-${location.latitude}-${location.longitude}`}
                    className={isSelected ? "location-candidate location-candidate--selected" : "location-candidate"}
                    type="button"
                    onClick={() => handleSelectLocation(location)}
                  >
                    <strong>{location.displayName}</strong>
                    <span>{[location.state, location.country].filter(Boolean).join(", ")}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </section>

        <div className="kundli-actions">
          <button
            className="button button--primary"
            type="button"
            disabled={horoscope.computedKundli.status === "loading"}
            onClick={() => void handleGenerateKundli()}
          >
            {horoscope.computedKundli.status === "loading" ? t("Creating the kundli...") : t("Create kundli")}
          </button>
        </div>

        <section className="kundli-result-card" aria-live="polite">
          <div className="kundli-result-card__header">
            <div>
              <p className="eyebrow">{t("Kundli")}</p>
              <h2>{t("Rashi, nakshatra and lagna")}</h2>
            </div>
            <span className={`status-pill ${computed ? "" : "status-pill--muted"}`}>
              {horoscope.computedKundli.status === "loading"
                ? t("Creating")
                : computed
                  ? t("Ready")
                  : t("Not created yet")}
            </span>
          </div>

          {horoscope.computedKundli.error ? (
            <p className="field-error">{t(horoscope.computedKundli.error as TextKey)}</p>
          ) : null}

          {computeMessage ? (
            <p className="field-error">{t(computeMessage)}</p>
          ) : null}

          {computed ? (
            <>
              <div className="kundli-result-grid">
                <div>
                  <span>{t("Rashi")}</span>
                  <strong>{t.chart(computed.rashi) || "—"}</strong>
                </div>
                <div>
                  <span>{t("Nakshatra")}</span>
                  <strong>{t.chart(computed.nakshatra) || "—"}</strong>
                </div>
                <div>
                  <span>{t("Pada")}</span>
                  <strong>{computed.pada ?? "—"}</strong>
                </div>
                <div>
                  <span>{t("Lagna")}</span>
                  <strong>{t.chart(computed.lagna) || "—"}</strong>
                </div>
              </div>
              <div className="kundli-result-meta">
                <p><strong>{t("Dasha")}:</strong> {computed.dashaSummary ? t.dasha(computed.dashaSummary) : t("Not available for this kundli.")}</p>
              </div>
              {/* Cross-link to Daanyam — opportunity to get the full kundli with the user already in horoscope context */}
              <p className="muted-text" style={{ marginTop: 12, fontSize: 13 }}>
                {t("Want to see the full birth chart?")}{" "}
                <a
                  href="https://daanyam.in/free-vedic-birth-chart?utm_source=rishte&utm_medium=crosslink&utm_campaign=horoscope_step"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t("See it free on Daanyam")} →
                </a>
              </p>
            </>
          ) : (
            <p className="muted-text">
              {t("The kundli will show here once you create it. You can change the birth details above at any time.")}
            </p>
          )}
        </section>

        <fieldset className="segmented-field">
          <legend>{t("Mars Dosha")}</legend>
          {horoscope.computedKundli.status === "ready" ? (
            <p className="muted-text">{t("Filled in from the birth chart by Daanyam. Change it only if your family pandit says otherwise.")}</p>
          ) : null}
          {(["yes", "no", "unknown"] as MarsDosha[]).map((option) => (
            <label key={option} className={horoscope.marsDosha === option ? "segment segment--active" : "segment"}>
              <input
                type="radio"
                name="marsDosha"
                value={option}
                checked={horoscope.marsDosha === option}
                onChange={() => updateField("marsDosha", option)}
              />
              {t.answer(option)}
            </label>
          ))}
        </fieldset>

        <FormBar
          onBack={() => {
            dispatch(setCurrentStep(3));
            navigate("/biodata/family");
          }}
        >
          {!computed ? (
            <button className="button button--secondary" type="button" onClick={goToTemplate}>
              {t("Skip for now")}
            </button>
          ) : null}
          <button className="button button--primary" type="submit">
            {t("Next")}
          </button>
        </FormBar>
      </form>
    </section>
  );
}
