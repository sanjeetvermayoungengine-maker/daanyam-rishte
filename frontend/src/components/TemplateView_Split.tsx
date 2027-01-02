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
        background: "rgba(255,255,255,0.15)",
        border: "2px solid rgba(255,255,255,0.32)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      <svg width="60%" viewBox="0 0 60 70" fill="none">
        <circle cx="30" cy="22" r="15" fill="#fff" opacity="0.35" />
        <ellipse cx="30" cy="65" rx="24" ry="17" fill="#fff" opacity="0.22" />
      </svg>
    </div>
  );
}

function QuickStat({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div>
      <div
        style={{
          fontSize: "max(8px, var(--smallest-text, 0px))",
          fontWeight: 800,
          textTransform: "uppercase",
          letterSpacing: "0.09em",
          color: "rgba(251,228,225,0.47)",
        }}
      >
        {label}
      </div>
      <div style={{ fontSize: "max(11px, var(--smallest-text, 0px))", color: "#fff", fontWeight: 500 }}>{value}</div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "grid", gap: 1 }}>
      <span
        style={{
          fontSize: "max(8.5px, var(--smallest-text, 0px))",
          fontWeight: 800,
          textTransform: "uppercase",
          letterSpacing: "0.09em",
          color: "#526071",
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

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <>
      <span
        style={{
          fontSize: "max(8.5px, var(--smallest-text, 0px))",
          fontWeight: 900,
          letterSpacing: "0.12em",
          color: "#b42318",
          textTransform: "uppercase",
        }}
      >
        {children}
      </span>
      <div style={{ height: "0.5px", background: "#e2e8f0" }} />
    </>
  );
}

export function TemplateViewSplit({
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

  return (
    <article
      lang={t.language === "hindi" ? "hi" : "en"}
      style={{
        display: "flex",
        overflow: "hidden",
        fontFamily: "var(--font-ui, Inter, sans-serif)",
        fontSize: 13,
        boxSizing: "border-box",
        width: "100%",
      }}
    >
      {/* Left crimson panel */}
      <div
        style={{
          width: "clamp(164px, 27%, 230px)",
          boxSizing: "border-box",
          flexShrink: 0,
          padding: "24px 18px",
          position: "relative",
          display: "flex",
          flexDirection: "column",
          background: "linear-gradient(160deg, #b42318 0%, #7f1812 100%)",
          gap: 16,
        }}
      >
        {/* Dot overlay */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 0.08,
            pointerEvents: "none",
            overflow: "hidden",
          }}
        >
          <svg width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
            <defs>
              <pattern id="wdots" width="16" height="16" patternUnits="userSpaceOnUse">
                <circle cx="8" cy="8" r="1" fill="#fff" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#wdots)" />
          </svg>
        </div>

        {/* Diagonal accent */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            opacity: 0.12,
            pointerEvents: "none",
          }}
        >
          <svg width="100%" height="80" viewBox="0 0 164 80" preserveAspectRatio="none">
            <polygon points="0,0 164,0 164,80 0,30" fill="#fff" />
          </svg>
        </div>

        {/* Panel content */}
        <div
          style={{
            position: "relative",
            zIndex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
          }}
        >
          <OpeningLine id={bioData.openingLine} color="#fbe4e1" />
          <span
            style={{
              fontSize: "max(8px, var(--smallest-text, 0px))",
              fontWeight: 900,
              letterSpacing: "0.2em",
              color: "rgba(251,228,225,0.73)",
              textTransform: "uppercase",
            }}
          >
            Rishte
          </span>

          {showPhotos ? (
            primaryPhoto ? (
              <img
                src={primaryPhoto.url}
                alt={bioData.personalDetails.fullName}
                style={{
                  ...photoFrame,
                  objectFit: "cover",
                  border: "2px solid rgba(255,255,255,0.32)",
                }}
              />
            ) : (
              <PhotoPlaceholder />
            )
          ) : null}

          <h2
            style={{
              fontFamily: "var(--font-display, 'Noto Serif', serif)",
              fontSize: 15,
              fontWeight: 700,
              color: "#fff",
              textAlign: "center",
              margin: 0,
            }}
          >
            {bioData.personalDetails.fullName || t("Your Name")}
          </h2>
          <span style={{ fontSize: "max(10.5px, var(--smallest-text, 0px))", color: "rgba(251,228,225,0.67)" }}>
            {age ? t("{age} years", { age }) : ""}
          </span>
        </div>

        {/* Quick stats */}
        <div
          style={{
            position: "relative",
            zIndex: 1,
            borderTop: "0.5px solid rgba(255,255,255,0.2)",
            paddingTop: 14,
            display: "grid",
            gap: 8,
          }}
        >
          <QuickStat label={t("Height")} value={bioData.personalDetails.height} />
          <QuickStat label={t("Location")} value={bioData.family.location} />
          <QuickStat label={t("Religion")} value={t.answer(bioData.personalDetails.religion)} />
          <QuickStat label={t("Caste")} value={bioData.personalDetails.caste} />
          <QuickStat label={t("Family")} value={t.answer(bioData.family.familyType)} />
        </div>
      </div>

      {/* Right white panel */}
      <div
        style={{
          flex: 1,
          background: "#fff",
          padding: 22,
          display: "grid",
          gap: 14,
          alignContent: "start",
        }}
      >
        {/* Personal */}
        <div style={{ display: "grid", gap: 8 }}>
          <SectionLabel>{t("Personal")}</SectionLabel>
          <Field
            label={t("Date of Birth")}
            value={
              age
                ? `${formatDisplayDate(bioData.personalDetails.dob, t)} (${t("Age {age}", { age })})`
                : formatDisplayDate(bioData.personalDetails.dob, t)
            }
          />
          <Field
            label={t("Profession")}
            value={
              bioData.personalDetails.profession || ""
            }
          />
          {maritalStatus ? <Field label={t("Marital status")} value={t.answer(maritalStatus)} /> : null}
          <Field label={t("Education")} value={t.answer(bioData.personalDetails.education)} />
          {degree ? <Field label={t("Degree and college")} value={degree} /> : null}
          {income === null ? null : <Field label={t("Income")} value={income} />}
        </div>

        {/* Family */}
        <div style={{ display: "grid", gap: 8 }}>
          <SectionLabel>{t("Family")}</SectionLabel>
          <Field
            label={t("Father")}
            value={
              [bioData.family.fatherName, bioData.family.fatherOccupation]
                .filter(Boolean)
                .join(" · ")
            }
          />
          <Field
            label={t("Mother")}
            value={
              [bioData.family.motherName, bioData.family.motherOccupation]
                .filter(Boolean)
                .join(" · ")
            }
          />
          {siblings ? <Field label={t("Siblings")} value={siblings} /> : null}
        </div>

        {/* What the family wrote in its own words */}
        {longAnswers.length ? (
          <div style={{ display: "grid", gap: 10 }}>
            {longAnswers.map(({ id, label, value }) => (
              <Field key={id} label={label} value={value} />
            ))}
          </div>
        ) : null}

        {/* Horoscope */}
        {horoscopeFields.length > 0 && (
          <div style={{ display: "grid", gap: 8 }}>
            <SectionLabel>{getHoroscopeSectionTitle(bioData.horoscope, horoscopeAccess, t)}</SectionLabel>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "8px 16px",
              }}
            >
              {horoscopeFields.map((field) => (
                <Field key={field.label} label={field.label} value={field.value} />
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <p style={{ fontSize: "max(9px, var(--smallest-text, 0px))", color: "#526071", margin: 0 }}>
          {t("via")}{" "}
          <strong style={{ color: "#b42318" }}>rishte.daanyam.in</strong>
        </p>
      </div>
    </article>
  );
}
