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
const photoFrame: CSSProperties = { width: "100%", aspectRatio: "3 / 4", borderRadius: 8, boxSizing: "border-box" };

function PhotoPlaceholder() {
  return (
    <div
      style={{
        ...photoFrame,
        background: "#1a2540",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      <svg width="60%" viewBox="0 0 60 70" fill="none">
        <circle cx="30" cy="22" r="15" fill="#d4a827" opacity="0.35" />
        <ellipse cx="30" cy="65" rx="24" ry="17" fill="#d4a827" opacity="0.22" />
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
    ...(position === "tl" ? { top: 5, left: 5 } : {}),
    ...(position === "tr" ? { top: 5, right: 5 } : {}),
    ...(position === "bl" ? { bottom: 5, left: 5 } : {}),
    ...(position === "br" ? { bottom: 5, right: 5 } : {}),
    transform: transforms[position],
  };

  return (
    <svg width="26" height="26" viewBox="0 0 26 26" style={posStyle}>
      <line x1="1" y1="25" x2="1" y2="1" stroke="#d4a827" strokeWidth="1" opacity="0.8" />
      <line x1="1" y1="1" x2="25" y2="1" stroke="#d4a827" strokeWidth="1" opacity="0.8" />
      <circle cx="1" cy="1" r="2.5" fill="#d4a827" />
      <circle cx="11" cy="11" r="2" fill="none" stroke="#d4a827" strokeWidth="0.8" opacity="0.55" />
    </svg>
  );
}

function SlimDivider() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "14px 0" }}>
      <div style={{ flex: 1, height: "0.5px", background: "rgba(212,168,39,0.33)" }} />
      <svg width="8" height="8">
        <circle cx="4" cy="4" r="3" fill="none" stroke="#d4a827" strokeWidth="1" />
      </svg>
      <div style={{ flex: 1, height: "0.5px", background: "rgba(212,168,39,0.33)" }} />
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "grid", gap: 2 }}>
      <span
        style={{
          fontSize: "max(8.5px, var(--smallest-text, 0px))",
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.1em",
          color: "#5e7099",
        }}
      >
        {label}
      </span>
      <span style={{ fontSize: 12, color: "#dde4f4", lineHeight: 1.4, overflowWrap: "anywhere", whiteSpace: "pre-line" }}>
        {value || "—"}
      </span>
    </div>
  );
}

export function TemplateViewPremium({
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
    bioData.personalDetails.height,
  ].filter(Boolean);

  return (
    <article
      lang={t.language === "hindi" ? "hi" : "en"}
      style={{
        position: "relative",
        padding: "28px 30px",
        background: "#0c1220",
        color: "#dde4f4",
        fontFamily: "var(--font-ui, Inter, sans-serif)",
        fontSize: 13,
        boxSizing: "border-box",
        width: "100%",
      }}
    >
      {/* Outer border layers */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          border: "1px solid rgba(212,168,39,0.2)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 9,
          border: "0.5px solid rgba(212,168,39,0.1)",
          pointerEvents: "none",
        }}
      />

      <CornerOrnament position="tl" />
      <CornerOrnament position="tr" />
      <CornerOrnament position="bl" />
      <CornerOrnament position="br" />

      <OpeningLine id={bioData.openingLine} color="#d4a827" style={{ marginBottom: 14 }} />

      {/* Top ornament row */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20 }}>
        <div
          style={{
            flex: 1,
            height: "0.5px",
            background: "linear-gradient(90deg, transparent, #d4a827)",
          }}
        />
        <svg width="10" height="10" viewBox="0 0 10 10">
          <polygon points="5,0 10,5 5,10 0,5" fill="#d4a827" />
        </svg>
        <span
          style={{
            fontSize: "max(8.5px, var(--smallest-text, 0px))",
            fontWeight: 800,
            letterSpacing: "0.2em",
            color: "#d4a827",
            textTransform: "uppercase",
          }}
        >
          Rishte · {t("Vivah Biodata")}
        </span>
        <svg width="10" height="10" viewBox="0 0 10 10">
          <polygon points="5,0 10,5 5,10 0,5" fill="#d4a827" />
        </svg>
        <div
          style={{
            flex: 1,
            height: "0.5px",
            background: "linear-gradient(90deg, #d4a827, transparent)",
          }}
        />
      </div>

      {/* Centered header block */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          marginBottom: 20,
          gap: 8,
        }}
      >
        {showPhotos ? (
          <div
            style={{
              width: "clamp(160px, 34%, 210px)",
              boxSizing: "border-box",
              borderRadius: 11,
              border: "1.5px solid #d4a827",
              padding: 3,
              display: "flex",
            }}
          >
            {primaryPhoto ? (
              <img
                src={primaryPhoto.url}
                alt={bioData.personalDetails.fullName}
                style={{
                  ...photoFrame,
                  objectFit: "cover",
                }}
              />
            ) : (
              <PhotoPlaceholder />
            )}
          </div>
        ) : null}

        <h2
          style={{
            fontFamily: "var(--font-display, 'Noto Serif', serif)",
            fontSize: 22,
            fontWeight: 700,
            color: "#f2d688",
            margin: 0,
            textAlign: "center",
          }}
        >
          {bioData.personalDetails.fullName || t("Your Name")}
        </h2>
        <p style={{ fontSize: 12, color: "#7d91bb", margin: 0, textAlign: "center" }}>
          {[
            age ? t("{age} years", { age }) : null,
            bioData.personalDetails.profession,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center" }}>
          {pills.map((pill) => (
            <span
              key={pill}
              style={{
                background: "rgba(212,168,39,0.08)",
                color: "#d4a827",
                border: "1px solid rgba(212,168,39,0.2)",
                fontSize: "max(10px, var(--smallest-text, 0px))",
                fontWeight: 600,
                padding: "3px 11px",
                borderRadius: 99,
              }}
            >
              {pill}
            </span>
          ))}
        </div>
      </div>

      <SlimDivider />

      {/* Two-column body */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "14px 28px",
        }}
      >
        {/* Left — Personal */}
        <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
          <span
            style={{
              fontSize: "max(8.5px, var(--smallest-text, 0px))",
              fontWeight: 900,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#d4a827",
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
          {income === null ? null : <Field label={t("Income")} value={income} />}
        </div>

        {/* Right — Family */}
        <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
          <span
            style={{
              fontSize: "max(8.5px, var(--smallest-text, 0px))",
              fontWeight: 900,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#d4a827",
            }}
          >
            {t("Family")}
          </span>
          <Field label={t("Father")} value={bioData.family.fatherName} />
          {bioData.family.fatherOccupation ? (
            <div style={{ fontSize: 12, color: "#7d91bb", marginTop: -8 }}>
              {bioData.family.fatherOccupation}
            </div>
          ) : null}
          <Field label={t("Mother")} value={bioData.family.motherName} />
          {bioData.family.motherOccupation ? (
            <div style={{ fontSize: 12, color: "#7d91bb", marginTop: -8 }}>
              {bioData.family.motherOccupation}
            </div>
          ) : null}
          <Field
            label={t("Location")}
            value={[t.answer(bioData.family.familyType), bioData.family.location].filter(Boolean).join(", ")}
          />
          {siblings ? <Field label={t("Siblings")} value={siblings} /> : null}
        </div>
      </div>

      {/* What the family wrote in its own words */}
      {longAnswers.length ? (
        <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
          {longAnswers.map(({ id, label, value }) => (
            <Field key={id} label={label} value={value} />
          ))}
        </div>
      ) : null}

      {/* Horoscope */}
      {horoscopeFields.length > 0 && (
        <>
          <SlimDivider />
          <div style={{ marginTop: -2, marginBottom: 12, fontSize: "max(8.5px, var(--smallest-text, 0px))", fontWeight: 900, letterSpacing: "0.14em", textTransform: "uppercase", color: "#d4a827" }}>
            {getHoroscopeSectionTitle(bioData.horoscope, horoscopeAccess, t)}
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "10px 18px",
            }}
          >
            {horoscopeFields.map((field) => (
              <Field key={field.label} label={field.label} value={field.value} />
            ))}
          </div>
        </>
      )}

      {/* Footer */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginTop: 20,
        }}
      >
        <div
          style={{
            flex: 1,
            height: "0.5px",
            background: "linear-gradient(90deg, transparent, rgba(212,168,39,0.4))",
          }}
        />
        <span style={{ fontSize: "max(8.5px, var(--smallest-text, 0px))", color: "rgba(212,168,39,0.53)" }}>
          rishte.daanyam.in
        </span>
        <div
          style={{
            flex: 1,
            height: "0.5px",
            background: "linear-gradient(90deg, rgba(212,168,39,0.4), transparent)",
          }}
        />
      </div>
    </article>
  );
}
