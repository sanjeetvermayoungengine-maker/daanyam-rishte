import type { CSSProperties } from "react";
import type { BioDataState } from "../store/bioDataSlice";
import { getText } from "../i18n/text";
import { OpeningLine } from "./designs/OpeningLine";
import { describeSiblings, formatDisplayDate, getAgeFromDob, getIncome, getLongAnswers, getPrimaryPhoto } from "../utils/formHelpers";
import { getHoroscopeFieldsForAccess, getHoroscopeSectionTitle, type HoroscopeAccessLevel } from "../utils/sharePermissions";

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
const photoFrame: CSSProperties = { width: "clamp(124px, 32%, 200px)", aspectRatio: "3 / 4", borderRadius: 8, boxSizing: "border-box" };

function PhotoPlaceholder() {
  return (
    <div
      style={{
        ...photoFrame,
        background: "#e4d3ad",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      <svg width="60%" viewBox="0 0 60 70" fill="none">
        <circle cx="30" cy="22" r="15" fill="#c9921a" opacity="0.35" />
        <ellipse cx="30" cy="65" rx="24" ry="17" fill="#c9921a" opacity="0.22" />
      </svg>
    </div>
  );
}

function CornerOrnament({ position }: { position: "tl" | "tr" | "bl" | "br" }) {
  const transforms: Record<string, string> = {
    tl: "rotate(0deg)",
    tr: "rotate(90deg)",
    br: "rotate(180deg)",
    bl: "rotate(270deg)",
  };
  const posStyle: React.CSSProperties = {
    position: "absolute",
    ...(position === "tl" ? { top: 9, left: 9 } : {}),
    ...(position === "tr" ? { top: 9, right: 9 } : {}),
    ...(position === "bl" ? { bottom: 9, left: 9 } : {}),
    ...(position === "br" ? { bottom: 9, right: 9 } : {}),
    transform: transforms[position],
  };

  return (
    <svg width="26" height="26" viewBox="0 0 26 26" style={posStyle}>
      <line x1="1" y1="25" x2="1" y2="1" stroke="#c9921a" strokeWidth="1" opacity="0.8" />
      <line x1="1" y1="1" x2="25" y2="1" stroke="#c9921a" strokeWidth="1" opacity="0.8" />
      <circle cx="1" cy="1" r="2.5" fill="#c9921a" />
      <circle cx="11" cy="11" r="2" fill="none" stroke="#c9921a" strokeWidth="0.8" opacity="0.55" />
    </svg>
  );
}

function GoldDivider() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 7, margin: "11px 0" }}>
      <div
        style={{
          flex: 1,
          height: "0.5px",
          background: "linear-gradient(90deg, transparent, rgba(201,146,26,0.7))",
        }}
      />
      <svg width="14" height="8" viewBox="0 0 14 8">
        <polygon points="7,0 11,4 7,8 3,4" fill="#c9921a" />
        <circle cx="1.5" cy="4" r="1.5" fill="#c9921a" opacity="0.5" />
        <circle cx="12.5" cy="4" r="1.5" fill="#c9921a" opacity="0.5" />
      </svg>
      <div
        style={{
          flex: 1,
          height: "0.5px",
          background: "linear-gradient(90deg, rgba(201,146,26,0.7), transparent)",
        }}
      />
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "grid", gap: 1 }}>
      <span
        style={{
          fontSize: "max(9px, var(--smallest-text, 0px))",
          fontWeight: 800,
          textTransform: "uppercase",
          letterSpacing: "0.09em",
          color: "#8a6030",
        }}
      >
        {label}
      </span>
      <span style={{ fontSize: 12.5, lineHeight: 1.45, color: "#2a1608", overflowWrap: "anywhere", whiteSpace: "pre-line" }}>
        {value || "—"}
      </span>
    </div>
  );
}

export function TemplateViewTraditional({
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

  const pills = [
    t.answer(bioData.personalDetails.religion),
    bioData.personalDetails.caste,
    bioData.family.location,
  ].filter(Boolean);

  return (
    <article
      lang={t.language === "hindi" ? "hi" : "en"}
      style={{
        position: "relative",
        padding: "28px 30px",
        border: "1px solid #c9921a",
        background: "#fdf5e4",
        color: "#2a1608",
        fontFamily: "var(--font-ui, Inter, sans-serif)",
        fontSize: 13,
        boxSizing: "border-box",
        width: "100%",
      }}
    >
      <CornerOrnament position="tl" />
      <CornerOrnament position="tr" />
      <CornerOrnament position="bl" />
      <CornerOrnament position="br" />

      {/* Inner border */}
      <div
        style={{
          position: "absolute",
          inset: 13,
          border: "0.5px solid rgba(201,146,26,0.27)",
          pointerEvents: "none",
        }}
      />

      <OpeningLine id={bioData.openingLine} color="#b42318" style={{ marginBottom: 10 }} />

      {/* Eyebrow */}
      <p
        style={{
          textAlign: "center",
          fontSize: "max(9.5px, var(--smallest-text, 0px))",
          fontWeight: 900,
          letterSpacing: "0.18em",
          color: "#b42318",
          textTransform: "uppercase",
          marginBottom: 11,
          marginTop: 0,
        }}
      >
        ✦ {t("Vivah Biodata")} ✦
      </p>

      <GoldDivider />

      {/* Header */}
      <div style={{ display: "flex", gap: 18, alignItems: "center", margin: "14px 0 10px" }}>
        {showPhotos ? (
          primaryPhoto ? (
            <img
              src={primaryPhoto.url}
              alt={bioData.personalDetails.fullName}
              style={{
                ...photoFrame,
                objectFit: "cover",
                border: "1.5px solid rgba(201,146,26,0.33)",
                flexShrink: 0,
              }}
            />
          ) : (
            <PhotoPlaceholder />
          )
        ) : null}
        <div style={{ flex: 1 }}>
          <h2
            style={{
              fontFamily: "var(--font-display, 'Noto Serif', serif)",
              fontSize: 21,
              fontWeight: 700,
              color: "#1a0a04",
              margin: "0 0 4px",
            }}
          >
            {bioData.personalDetails.fullName || t("Your Name")}
          </h2>
          <p style={{ fontSize: 12.5, color: "#7a5c3a", margin: "0 0 8px" }}>
            {[age ? t("{age} years", { age }) : null, bioData.personalDetails.profession]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {pills.map((pill) => (
              <span
                key={pill}
                style={{
                  fontSize: "max(9.5px, var(--smallest-text, 0px))",
                  fontWeight: 700,
                  padding: "3px 9px",
                  background: "#f5e9ca",
                  color: "#7a4a0e",
                  borderRadius: 99,
                  border: "1px solid rgba(201,146,26,0.27)",
                }}
              >
                {pill}
              </span>
            ))}
          </div>
        </div>
      </div>

      <GoldDivider />

      {/* Two-column body */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "14px 28px",
          margin: "14px 0",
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
              color: "#b42318",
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
          <Field label={t("Height")} value={bioData.personalDetails.height} />
          {maritalStatus ? <Field label={t("Marital status")} value={t.answer(maritalStatus)} /> : null}
          <Field label={t("Education")} value={t.answer(bioData.personalDetails.education)} />
          {degree ? <Field label={t("Degree and college")} value={degree} /> : null}
          <Field
            label={t("Profession")}
            value={
              bioData.personalDetails.profession || ""
            }
          />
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
              color: "#b42318",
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
          <Field
            label={t("Family Type")}
            value={
              [t.answer(bioData.family.familyType), bioData.family.location].filter(Boolean).join(", ")
            }
          />
        </div>
      </div>

      {/* What the family wrote in its own words */}
      {longAnswers.length ? (
        <div style={{ display: "grid", gap: 10, margin: "14px 0" }}>
          {longAnswers.map(({ id, label, value }) => (
            <Field key={id} label={label} value={value} />
          ))}
        </div>
      ) : null}

      {/* Horoscope */}
      {horoscopeFields.length > 0 && (
        <>
          <GoldDivider />
          <div style={{ marginTop: 4, marginBottom: 12, fontSize: "max(9px, var(--smallest-text, 0px))", fontWeight: 900, letterSpacing: "0.14em", textTransform: "uppercase", color: "#b42318" }}>
            {getHoroscopeSectionTitle(bioData.horoscope, horoscopeAccess, t)}
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "10px 18px",
              marginTop: 14,
            }}
          >
            {horoscopeFields.map((field) => (
              <Field key={field.label} label={field.label} value={field.value} />
            ))}
          </div>
        </>
      )}

      {/* Footer */}
      <p
        style={{
          textAlign: "center",
          fontSize: "max(9px, var(--smallest-text, 0px))",
          color: "#a07040",
          letterSpacing: "0.1em",
          marginTop: 4,
          marginBottom: 0,
        }}
      >
        rishte.daanyam.in · {t("Shared with love")}
      </p>
    </article>
  );
}
