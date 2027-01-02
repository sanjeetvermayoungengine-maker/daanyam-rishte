import type { CSSProperties } from "react";
import type { BioDataState } from "../store/bioDataSlice";
import { getText } from "../i18n/text";
import { OpeningLine } from "./designs/OpeningLine";
import { describeSiblings, formatDisplayDate, getAgeFromDob, getIncome, getLongAnswers, getPrimaryPhoto } from "../utils/formHelpers";
import { getHoroscopeFieldsForAccess, type HoroscopeAccessLevel } from "../utils/sharePermissions";

type TemplateViewProps = {
  bioData: BioDataState;
  compact?: boolean;
  publicMode?: boolean;
  showPhotos?: boolean;
  horoscopeAccess?: HoroscopeAccessLevel;
  /** Shows the home address. The phone and email are buttons above the biodata. */
  showContact?: boolean;
};

/** A 3:4 portrait, as on a printed biodata, so the face is easy to see. */
const photoFrame: CSSProperties = { width: "clamp(124px, 30%, 190px)", aspectRatio: "3 / 4", borderRadius: 8, boxSizing: "border-box" };

function PhotoPlaceholder() {
  return (
    <div
      style={{
        ...photoFrame,
        background: "#0a5450",
        border: "3px solid rgba(255,255,255,0.28)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      <svg width="60%" viewBox="0 0 60 70" fill="none">
        <circle cx="30" cy="22" r="15" fill="#fff" opacity="0.3" />
        <ellipse cx="30" cy="65" rx="24" ry="17" fill="#fff" opacity="0.2" />
      </svg>
    </div>
  );
}

function Field({ label, value, labelColor = "#526071" }: { label: string; value: string; labelColor?: string }) {
  return (
    <div style={{ display: "grid", gap: 1 }}>
      <span
        style={{
          fontSize: "max(9px, var(--smallest-text, 0px))",
          fontWeight: 800,
          textTransform: "uppercase",
          letterSpacing: "0.09em",
          color: labelColor,
        }}
      >
        {label}
      </span>
      <span style={{ fontSize: 12.5, lineHeight: 1.45, color: "#172033", overflowWrap: "anywhere", whiteSpace: "pre-line" }}>
        {value || "—"}
      </span>
    </div>
  );
}

export function TemplateViewModern({
  bioData,
  showPhotos = true,
  horoscopeAccess = "detailed",
  showContact = false,
}: TemplateViewProps) {
  const t = getText(bioData.headingLanguage);
  const primaryPhoto = getPrimaryPhoto(bioData);
  const age = getAgeFromDob(bioData.personalDetails.dob);
  const siblings = describeSiblings(bioData.family.siblings, t);
  const { maritalStatus, degree } = bioData.personalDetails;
  const income = getIncome(bioData.personalDetails, t);
  const longAnswers = getLongAnswers(bioData.personalDetails, t, showContact);
  const horoscopeFields = getHoroscopeFieldsForAccess(bioData.horoscope, horoscopeAccess, t);

  const tagPills = [
    t.answer(bioData.personalDetails.religion),
    bioData.personalDetails.caste,
    bioData.personalDetails.height,
    bioData.family.location,
    t.answer(bioData.family.familyType),
  ].filter(Boolean);

  return (
    <article
      lang={t.language === "hindi" ? "hi" : "en"}
      style={{
        background: "#ffffff",
        color: "#172033",
        fontFamily: "var(--font-ui, Inter, sans-serif)",
        fontSize: 13,
        boxSizing: "border-box",
        width: "100%",
        overflow: "hidden",
      }}
    >
      {/* Header band */}
      <div
        style={{
          background: "linear-gradient(135deg, #0a5450, #0f766e)",
          padding: "24px 28px 20px",
          position: "relative",
          minHeight: 148,
        }}
      >
        {/* Dot-grid texture */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 0.07,
            pointerEvents: "none",
            overflow: "hidden",
          }}
        >
          <svg width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
            <defs>
              <pattern id="mdots" width="22" height="22" patternUnits="userSpaceOnUse">
                <circle cx="11" cy="11" r="1.4" fill="#fff" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#mdots)" />
          </svg>
        </div>

        {/* Header content */}
        <div
          style={{
            position: "relative",
            zIndex: 1,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
          }}
        >
          <div>
            <OpeningLine id={bioData.openingLine} color="#cceeec" style={{ margin: "0 0 10px" }} />
            <p
              style={{
                fontSize: "max(9.5px, var(--smallest-text, 0px))",
                fontWeight: 800,
                letterSpacing: "0.14em",
                color: "#99dcd8",
                textTransform: "uppercase",
                marginBottom: 7,
                marginTop: 0,
              }}
            >
              {t("Matrimonial Biodata")}
            </p>
            <h2
              style={{
                fontFamily: "Playfair Display, Georgia, serif",
                fontSize: 26,
                fontWeight: 700,
                color: "#ffffff",
                margin: "0 0 5px",
              }}
            >
              {bioData.personalDetails.fullName || t("Your Name")}
            </h2>
            <p style={{ fontSize: 12.5, color: "#cceeec", margin: 0 }}>
              {[
                age ? t("{age} yrs", { age }) : null,
                bioData.personalDetails.profession,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>

          {showPhotos ? (
            primaryPhoto ? (
              <img
                src={primaryPhoto.url}
                alt={bioData.personalDetails.fullName}
                style={{
                  ...photoFrame,
                  objectFit: "cover",
                  border: "3px solid rgba(255,255,255,0.28)",
                  flexShrink: 0,
                }}
              />
            ) : (
              <PhotoPlaceholder />
            )
          ) : null}
        </div>
      </div>

      {/* Tag row */}
      <div
        style={{
          padding: "11px 28px",
          borderBottom: "1px solid #e2e8f0",
          background: "#f8fafa",
          display: "flex",
          gap: 7,
          flexWrap: "wrap",
        }}
      >
        {tagPills.map((pill) => (
          <span
            key={pill}
            style={{
              fontSize: "max(10.5px, var(--smallest-text, 0px))",
              fontWeight: 600,
              padding: "3px 11px",
              background: "#f0faf9",
              color: "#0f766e",
              borderRadius: 99,
              border: "1px solid #cceeec",
            }}
          >
            {pill}
          </span>
        ))}
      </div>

      {/* Body */}
      <div style={{ padding: "20px 28px", display: "grid", gap: 18 }}>
        {/* Two-column grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "12px 28px",
          }}
        >
          {/* Left — Personal */}
          <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
            <span
              style={{
                fontSize: "max(9px, var(--smallest-text, 0px))",
                fontWeight: 900,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "#0f766e",
              }}
            >
              {t("Personal")}
            </span>
            <Field
              label={t("Date of Birth")}
              value={
                age
                  ? `${formatDisplayDate(bioData.personalDetails.dob, t)} (${t("Age {age}", { age })})`
                  : formatDisplayDate(bioData.personalDetails.dob, t)
              }
            />
            {maritalStatus ? <Field label={t("Marital status")} value={t.answer(maritalStatus)} /> : null}
            <Field label={t("Education")} value={t.answer(bioData.personalDetails.education)} />
            {degree ? <Field label={t("Degree and college")} value={degree} /> : null}
            {income === null ? null : <Field label={t("Income")} value={income} />}
          </div>

          {/* Right — Family */}
          <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
            <span
              style={{
                fontSize: "max(9px, var(--smallest-text, 0px))",
                fontWeight: 900,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "#0f766e",
              }}
            >
              {t("Family")}
            </span>
            <Field
              label={t("Father")}
              value={
                [bioData.family.fatherName, bioData.family.fatherOccupation]
                  .filter(Boolean)
                  .join(", ")
              }
            />
            <Field
              label={t("Mother")}
              value={
                [bioData.family.motherName, bioData.family.motherOccupation]
                  .filter(Boolean)
                  .join(", ")
              }
            />
            {siblings ? <Field label={t("Siblings")} value={siblings} /> : null}
          </div>
        </div>

        {/* What the family wrote in its own words */}
        {longAnswers.length ? (
          <div style={{ display: "grid", gap: 10 }}>
            {longAnswers.map(({ id, label, value }) => (
              <Field key={id} label={label} value={value} />
            ))}
          </div>
        ) : null}

        {/* Separator */}
        <div style={{ height: 1, background: "#e2e8f0" }} />

        {/* Horoscope */}
        {horoscopeFields.length > 0 && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "10px 20px",
            }}
          >
            {horoscopeFields.map((field) => (
              <Field key={field.label} label={field.label} value={field.value} />
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div
        style={{
          padding: "10px 28px 16px",
          borderTop: "1px solid #e2e8f0",
          fontSize: "max(9.5px, var(--smallest-text, 0px))",
          color: "#526071",
        }}
      >
        {t("Shared via")}{" "}
        <strong style={{ color: "#0f766e" }}>rishte.daanyam.in</strong>
      </div>
    </article>
  );
}
