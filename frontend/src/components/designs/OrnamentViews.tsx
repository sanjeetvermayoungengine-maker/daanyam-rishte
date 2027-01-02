import { useEffect, type CSSProperties, type ReactNode } from "react";
import { getText, type Translate } from "../../i18n/text";
import type { PdfSection } from "../../pdf/pdfContent";
import { OpeningLine } from "./OpeningLine";
import { bigPhotoFacts, getInitials, getLongestWordWidth, getViewContent, pickFields, type BiodataViewProps } from "./viewContent";
import "./designs.css";

/* The six designs of January 2027. Each has a twin for the PDF in src/pdf/OrnamentPdfs.tsx. */

const NOTO = "family=Noto+Sans:wght@400;600;700&family=Noto+Sans+Devanagari:wght@400;600;700";

/** Loads a design's own fonts only when a biodata uses it. */
function useFonts(families: string) {
  useEffect(() => {
    const href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
    if ([...document.querySelectorAll("link")].some((link) => link.href === href)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    document.head.append(link);
  }, [families]);
}

/** `person` is the name at the top. Its longest word decides the size, so a long surname gets smaller instead of breaking. */
function Sheet({ name, person, t, children }: { name: string; person: string; t: Translate; children: ReactNode }) {
  return (
    <article
      className={`bd bd-${name}`}
      lang={t.language === "hindi" ? "hi" : "en"}
      style={{ "--name-width": getLongestWordWidth(person) } as CSSProperties}
    >
      {children}
    </article>
  );
}

const Footer = ({ t }: { t: Translate }) => (
  <p className="bd-footer">
    {t("Shared via")} <strong>rishte.daanyam.in</strong>
  </p>
);

/** One section, with each label beside its answer (rows) or above it (stacks; grid puts short ones side by side). */
function Section({ section, as = "rows" }: { section: PdfSection | null; as?: "rows" | "stacks" | "grid" }) {
  if (!section) return null;
  return (
    <section className={section.title ? undefined : "bd-untitled"}>
      {section.title ? <h3>{section.title}</h3> : null}
      <dl className={as === "grid" ? "bd-stacks bd-grid" : `bd-${as}`}>
        {section.fields.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** What the family wrote in its own words: each answer under its own heading. */
function LongAnswers({ sections }: { sections: Array<PdfSection | null> }) {
  return (
    <>
      {sections.flatMap((section) => section?.fields ?? []).map(({ label, value }) => (
        <section key={label}>
          <h3>{label}</h3>
          <p>{value}</p>
        </section>
      ))}
    </>
  );
}

const Photo = ({ src, name }: { src: string | null; name: string }) =>
  src ? <img className="bd-portrait" src={src} alt={name} /> : null;

function useDesign(props: BiodataViewProps, fonts: string) {
  useFonts(fonts);
  const t = getText(props.bioData.headingLanguage);
  const content = getViewContent(props);
  return { t, content, name: content.name || t("Your Name"), openingLine: props.bioData.openingLine };
}

export function ToranView(props: BiodataViewProps) {
  const { t, content, name, openingLine } = useDesign(props, `family=Laila:wght@700&${NOTO}`);
  return (
    <Sheet name="toran" person={name} t={t}>
      <header>
        <OpeningLine id={openingLine} color="#a3341a" />
        <p className="bd-title">{content.title}</p>
        <h2>{name}</h2>
        <p>{content.subtitle}</p>
      </header>
      <div className="bd-beside-photo">
        <Section section={content.personal} />
        <Photo src={content.photoUrl} name={name} />
      </div>
      <div className="bd-columns bd-ruled">
        <Section section={content.family} />
        <Section section={content.horoscope} />
      </div>
      {content.more || content.contact ? (
        <div className="bd-columns bd-ruled">
          <LongAnswers sections={[content.more, content.contact]} />
        </div>
      ) : null}
      <Footer t={t} />
    </Sheet>
  );
}

export function BlockPrintView(props: BiodataViewProps) {
  const { t, content, name, openingLine } = useDesign(props, "family=Eczar:wght@400;600;700");
  return (
    <Sheet name="blockprint" person={name} t={t}>
      <div className="bd-inner">
        <OpeningLine id={openingLine} color="#a83324" />
        <header>
          <Photo src={content.photoUrl} name={name} />
          <div>
            <p className="bd-title">{content.title}</p>
            <h2>{name}</h2>
            <p>{content.subtitle}</p>
          </div>
        </header>
        <Section section={content.personal} />
        <Section section={content.family} />
        <Section section={content.more} />
        <Section section={content.horoscope} />
        <Section section={content.contact} />
        <Footer t={t} />
      </div>
    </Sheet>
  );
}

export function BigPhotoView(props: BiodataViewProps) {
  const { t, content, name, openingLine } = useDesign(props, "family=Cormorant+Garamond:wght@600&family=DM+Sans:wght@400;500;700");
  const isNotAbove = (id?: string) => !bigPhotoFacts.includes(id ?? "");

  return (
    <Sheet name="bigphoto" person={name} t={t}>
      <header>
        <Photo src={content.photoUrl} name={name} />
        <div className="bd-panel">
          <OpeningLine id={openingLine} color="#ffe3ec" style={{ margin: 0 }} />
          <p className="bd-title">{content.title}</p>
          <h2>{name}</h2>
          <dl className="bd-facts">
            {content.facts.map(({ label, value }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>
      <div className="bd-columns">
        <Section as="stacks" section={pickFields(content.personal, isNotAbove)} />
        <Section as="stacks" section={pickFields(content.family, isNotAbove)} />
        <Section as="grid" section={content.horoscope} />
      </div>
      {content.more || content.contact ? (
        <div className="bd-columns bd-ruled">
          <LongAnswers sections={[content.more, content.contact]} />
        </div>
      ) : null}
      <Footer t={t} />
    </Sheet>
  );
}

export function RegisterView(props: BiodataViewProps) {
  const { t, content, name, openingLine } = useDesign(props, NOTO);
  return (
    <Sheet name="register" person={name} t={t}>
      <header>
        <div>
          <OpeningLine id={openingLine} color="#b3202a" style={{ margin: "0 0 10px" }} />
          <p className="bd-title">{content.title}</p>
          <h2>{name}</h2>
          <p>{content.subtitle}</p>
        </div>
        <Photo src={content.photoUrl} name={name} />
      </header>
      <div className="bd-lines">
        <Section section={content.personal} />
        <Section section={content.family} />
        <Section section={content.more} />
        <Section section={content.horoscope} />
        <Section section={content.contact} />
      </div>
      <Footer t={t} />
    </Sheet>
  );
}

export function JaaliView(props: BiodataViewProps) {
  const { t, content, name, openingLine } = useDesign(props, `family=Marcellus&${NOTO}`);
  return (
    <Sheet name="jaali" person={name} t={t}>
      <header className={content.photoUrl ? "bd-with-photo" : undefined}>
        <div className="bd-band" />
        <Photo src={content.photoUrl} name={name} />
        <div className="bd-plaque">
          <OpeningLine id={openingLine} color="#ffffff" style={{ marginBottom: 6 }} />
          <p className="bd-title">{content.title}</p>
        </div>
        <div className="bd-name">
          <h2>{name}</h2>
          <p>{content.subtitle}</p>
        </div>
      </header>
      <div className="bd-columns">
        <Section as="stacks" section={content.personal} />
        <Section as="stacks" section={content.family} />
      </div>
      <div className="bd-wide">
        <Section as="grid" section={content.horoscope} />
      </div>
      {content.more || content.contact ? (
        <div className="bd-columns">
          <LongAnswers sections={[content.more, content.contact]} />
        </div>
      ) : null}
      <Footer t={t} />
      <div className="bd-band bd-band--end" />
    </Sheet>
  );
}

export function ZariView(props: BiodataViewProps) {
  const { t, content, name, openingLine } = useDesign(props, `family=Rozha+One&${NOTO}`);
  return (
    <Sheet name="zari" person={name} t={t}>
      <OpeningLine id={openingLine} color="#6a1238" style={{ margin: "0 0 18px" }} />
      <header>
        <div>
          <p className="bd-title">{content.title}</p>
          <h2>{name}</h2>
          <p>{content.subtitle}</p>
        </div>
        {content.photoUrl ? (
          <Photo src={content.photoUrl} name={name} />
        ) : content.name ? (
          <div className="bd-initials" aria-hidden="true">
            {getInitials(content.name)}
          </div>
        ) : null}
      </header>
      <Section section={content.personal} />
      <Section section={content.family} />
      <Section section={content.horoscope} />
      <LongAnswers sections={[content.more, content.contact]} />
      <Footer t={t} />
    </Sheet>
  );
}
