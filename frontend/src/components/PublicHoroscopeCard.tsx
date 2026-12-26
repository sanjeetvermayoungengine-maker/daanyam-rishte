import type { BioDataState } from "../store/bioDataSlice";
import { getComputedKundli } from "../utils/horoscope";
import { getHoroscopeFieldsForAccess, type HoroscopeAccessLevel } from "../utils/sharePermissions";
import { getText, type TextLanguage } from "../i18n/text";
import { useText } from "../i18n/useText";

type PublicHoroscopeCardProps = {
  horoscope: BioDataState["horoscope"];
  accessLevel: HoroscopeAccessLevel;
  /** The biodata's own language: the names of the details follow it, the rest follows the reader. */
  headingLanguage?: TextLanguage;
};

export function PublicHoroscopeCard({ horoscope, accessLevel, headingLanguage }: PublicHoroscopeCardProps) {
  const t = useText();
  const fields = getHoroscopeFieldsForAccess(horoscope, accessLevel, getText(headingLanguage));

  if (!fields.length) {
    return (
      <div className="empty-state">
        <h2>{t("No horoscope details yet")}</h2>
        <p>{t("The family has not added a kundli or birth details yet. You can ask them directly.")}</p>
      </div>
    );
  }

  if (!getComputedKundli(horoscope)) {
    return (
      <HoroscopeFields
        fields={fields}
        eyebrow={t("Horoscope")}
        title={t("Shared horoscope details")}
        note={t("The family has not added a kundli yet. These are the details they have shared.")}
      />
    );
  }

  return accessLevel === "detailed" ? (
    <HoroscopeFields
      fields={fields}
      eyebrow={t("Detailed kundli")}
      title={t("Shared horoscope details")}
      note={t("This link includes the detailed kundli section.")}
    />
  ) : (
    <HoroscopeFields
      fields={fields}
      eyebrow={t("Horoscope summary")}
      title={t("Shared horoscope highlights")}
      note={t("This link includes only a limited horoscope summary.")}
    />
  );
}

type HoroscopeFieldsProps = {
  fields: Array<{ label: string; value: string }>;
  eyebrow: string;
  title: string;
  note: string;
};

function HoroscopeFields({ fields, eyebrow, title, note }: HoroscopeFieldsProps) {
  return (
    <article
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-lg)",
        padding: 24,
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <p className="eyebrow">{eyebrow}</p>
      <h2 style={{ marginTop: 0, marginBottom: 8 }}>
        {title}
      </h2>
      <p className="muted-text" style={{ marginTop: 0 }}>
        {note}
      </p>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 14,
          marginTop: 20,
        }}
      >
        {fields.map((field) => (
          <div key={field.label} style={{ display: "grid", gap: 4 }}>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--gold-800)" }}>
              {field.label}
            </span>
            <span style={{ fontSize: 15, color: "var(--color-text)" }}>{field.value}</span>
          </div>
        ))}
      </div>
    </article>
  );
}
