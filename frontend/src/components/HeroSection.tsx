import { Link } from "react-router-dom";
import { useText } from "../i18n/useText";

type HeroSectionProps = {
  hasDraft: boolean;
  hasPublished: boolean;
};

export function HeroSection({ hasDraft, hasPublished }: HeroSectionProps) {
  const t = useText();
  return (
    <section className="hero">
      <div className="hero__content">
        <p className="eyebrow">{t("Matrimonial biodata platform")}</p>
        <h1>Rishte</h1>
        <p className="lede">
          {t("Create a polished biodata, choose a presentation style, and share only the sections each recipient should see.")}
        </p>
        <div className="hero-actions">
          <Link className="button button--primary" to="/biodata/personal">
            {hasDraft ? t("Continue biodata") : t("Create my biodata")}
          </Link>
          {hasDraft ? null : (
            <Link className="button button--secondary" to="/biodata/paste">
              {t("Paste your WhatsApp biodata")}
            </Link>
          )}
          <Link className="button button--secondary" to="/preview">
            {hasPublished ? t("View My Biodata") : t("Preview Draft")}
          </Link>
        </div>
      </div>

      <div className="hero__preview" aria-label={t("Biodata preview sample")}>
        <div className="sample-sheet">
          <span className="sample-photo" />
          <span className="sample-line sample-line--wide" />
          <span className="sample-line" />
          <span className="sample-line sample-line--short" />
          <div className="sample-grid">
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>
      </div>
    </section>
  );
}
