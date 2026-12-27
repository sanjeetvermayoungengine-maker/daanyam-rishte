import { Document, Image, Link, Page, Text, View } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";
import type { TemplateId } from "../store/bioDataSlice";
import type { PdfContent, PdfSection } from "./pdfContent";
import { splitByFont } from "./pdfText";
import { getText } from "../i18n/text";

/** The four designs of the site, on A4. `scale` shrinks everything until it fits one page. */
type Theme = {
  page: string;
  text: string;
  label: string;
  heading: string;
  name: string;
  subtitle: string;
  line: string;
};

const themes: Record<TemplateId, Theme> = {
  traditional: { page: "#fdf5e4", text: "#2a1608", label: "#8a6030", heading: "#b42318", name: "#1a0a04", subtitle: "#7a5c3a", line: "#dcb768" },
  modern: { page: "#ffffff", text: "#172033", label: "#526071", heading: "#0f766e", name: "#ffffff", subtitle: "#cceeec", line: "#d5dee8" },
  premium: { page: "#0c1220", text: "#dde4f4", label: "#8494ba", heading: "#d4a827", name: "#f2d688", subtitle: "#9fb0d4", line: "#5a4b20" },
  split: { page: "#ffffff", text: "#172033", label: "#526071", heading: "#b42318", name: "#ffffff", subtitle: "#f6cfcb", line: "#e2e8f0" }
};

type Kit = { theme: Theme; s: (size: number) => number };
type PdfDesignProps = { content: PdfContent; photo: string | null; kit: Kit };

/** Text a family typed, in any script. */
function Typed({ text, style, isName = false }: { text: string; style: Style; isName?: boolean }) {
  return (
    <Text style={style}>
      {splitByFont(text).map((run, index) => (
        <Text key={index} style={{ fontFamily: isName && run.font === "Latin" ? "LatinSerif" : run.font }}>
          {run.text}
        </Text>
      ))}
    </Text>
  );
}

/** A heading of ours. Hindi letters are joined along the top, so they are a little larger instead of spaced out. */
function Label({ text, style }: { text: string; style: Style & { fontSize: number } }) {
  const isHindi = /[\u0900-\u097f]/.test(text);
  return (
    <Typed
      text={text.toUpperCase()}
      style={isHindi ? { ...style, letterSpacing: 0, fontSize: style.fontSize * 1.2, lineHeight: 1.4 } : style}
    />
  );
}

function Heading({ children, kit }: { children: string; kit: Kit }) {
  return (
    <Label
      text={children}
      style={{ color: kit.theme.heading, fontSize: kit.s(9), fontWeight: 700, letterSpacing: 1.2, marginBottom: kit.s(8) }}
    />
  );
}

function Fields({ section, columns = 1, kit }: { section: PdfSection; columns?: number; kit: Kit }) {
  const { theme, s } = kit;
  return (
    <View>
      {section.title ? <Heading kit={kit}>{section.title}</Heading> : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {section.fields.map(({ label, value }) => (
          <View key={label} style={{ width: `${100 / columns}%`, paddingRight: columns > 1 ? s(12) : 0, marginBottom: s(9) }}>
            <Label
              text={label}
              style={{ color: theme.label, fontSize: s(7.5), fontWeight: 700, letterSpacing: 0.6, marginBottom: s(2) }}
            />
            {value.split("\n").map((line, index) => (
              <Typed key={index} text={line} style={{ color: theme.text, fontSize: s(11), lineHeight: 1.4 }} />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const Rule = ({ kit }: { kit: Kit }) => (
  <View style={{ height: 0.8, backgroundColor: kit.theme.line, marginTop: kit.s(6), marginBottom: kit.s(14) }} />
);

/** Personal beside family, then the horoscope and contact across the page. */
function Body({ content, kit }: { content: PdfContent; kit: Kit }) {
  const { personal, family, more, horoscope, contact } = content;
  return (
    <View>
      {personal || family ? (
        <View style={{ flexDirection: "row" }}>
          <View style={{ width: "50%", paddingRight: kit.s(14) }}>{personal ? <Fields section={personal} kit={kit} /> : null}</View>
          <View style={{ width: "50%", paddingLeft: kit.s(6) }}>{family ? <Fields section={family} kit={kit} /> : null}</View>
        </View>
      ) : null}
      {more ? <Fields section={more} kit={kit} /> : null}
      {horoscope ? (
        <View>
          {personal || family ? <Rule kit={kit} /> : null}
          <Fields section={horoscope} columns={3} kit={kit} />
        </View>
      ) : null}
      {contact ? (
        <View>
          <Rule kit={kit} />
          <Fields section={contact} columns={2} kit={kit} />
        </View>
      ) : null}
    </View>
  );
}

function Photo({ src, size, radius, border }: { src: string; size: number; radius: number; border: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: radius, backgroundColor: border, padding: 2 }}>
      <Image src={src} style={{ width: size - 4, height: size - 4, borderRadius: Math.max(radius - 2, 0), objectFit: "cover" }} />
    </View>
  );
}

function Frame({ inset, color, width }: { inset: number; color: string; width: number }) {
  return (
    <View
      fixed
      style={{ position: "absolute", top: inset, left: inset, right: inset, bottom: inset, borderWidth: width, borderColor: color }}
    />
  );
}

function TraditionalPdf({ content, photo, kit }: PdfDesignProps) {
  const { theme, s } = kit;
  return (
    <View style={{ padding: "44 46 0 46" }}>
      <Label
        text={content.title}
        style={{ textAlign: "center", color: theme.heading, fontSize: s(11), fontWeight: 700, letterSpacing: 2.4, marginBottom: s(10) }}
        />
      <Rule kit={kit} />
      {content.name || photo ? (
        <View>
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: s(10) }}>
            {photo ? (
              <View style={{ marginRight: s(20) }}>
                <Photo src={photo} size={s(130)} radius={8} border="#c9921a" />
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <Typed isName text={content.name} style={{ color: theme.name, fontSize: s(24), fontWeight: 700, lineHeight: 1.35 }} />
              <Typed text={content.subtitle} style={{ color: theme.subtitle, fontSize: s(12), lineHeight: 1.4 }} />
            </View>
          </View>
          <Rule kit={kit} />
        </View>
      ) : null}
      <Body content={content} kit={kit} />
    </View>
  );
}

function ModernPdf({ content, photo, kit }: PdfDesignProps) {
  const { theme, s } = kit;
  return (
    <View>
      <View
        style={{
          backgroundColor: "#0c615b",
          padding: `${s(34)} 44 ${s(26)} 44`,
          marginBottom: s(26),
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between"
        }}
      >
        <View style={{ flex: 1, paddingRight: 20 }}>
          <Label
            text={content.title}
            style={{ color: "#99dcd8", fontSize: s(9.5), fontWeight: 700, letterSpacing: 1.6, marginBottom: s(8) }}
            />
          {content.name ? (
            <Typed isName text={content.name} style={{ color: theme.name, fontSize: s(27), fontWeight: 700, lineHeight: 1.35 }} />
          ) : null}
          <Typed text={content.subtitle} style={{ color: theme.subtitle, fontSize: s(12), lineHeight: 1.4 }} />
        </View>
        {photo ? <Photo src={photo} size={s(116)} radius={s(58)} border="#6fb0ab" /> : null}
      </View>
      <View style={{ padding: "0 44" }}>
        <Body content={content} kit={kit} />
      </View>
    </View>
  );
}

function PremiumPdf({ content, photo, kit }: PdfDesignProps) {
  const { theme, s } = kit;
  return (
    <View style={{ padding: "46 48 0 48" }}>
      <View style={{ alignItems: "center", marginBottom: s(12) }}>
        <Label
          text={content.title}
          style={{ color: theme.heading, fontSize: s(9.5), fontWeight: 700, letterSpacing: 2.4, marginBottom: s(16) }}
          />
        {photo ? <Photo src={photo} size={s(126)} radius={s(63)} border="#d4a827" /> : null}
        {content.name ? (
          <Typed
            isName
            text={content.name}
            style={{ color: theme.name, fontSize: s(25), fontWeight: 700, lineHeight: 1.35, marginTop: s(10), textAlign: "center" }}
          />
        ) : null}
        <Typed text={content.subtitle} style={{ color: theme.subtitle, fontSize: s(12), lineHeight: 1.4, textAlign: "center" }} />
      </View>
      <Rule kit={kit} />
      <Body content={content} kit={kit} />
    </View>
  );
}

function SplitPdf({ content, photo, kit }: PdfDesignProps) {
  const { theme, s } = kit;
  const { personal, family, more, horoscope, contact } = content;
  // The red panel is narrow: a long surname gets smaller instead of running out of it.
  const longestWord = Math.max(...content.name.split(/[\s-]/).map((word) => word.length));
  const nameSize = Math.min(s(19), 145 / (longestWord * 0.68));
  return (
    <View style={{ flexDirection: "row" }}>
      <View style={{ width: 185, padding: "36 20 0 20" }}>
        <Label
          text={content.title}
          style={{ color: theme.subtitle, fontSize: s(9), fontWeight: 700, letterSpacing: 1.6, textAlign: "center", marginBottom: s(14) }}
          />
        {photo ? (
          <View style={{ alignItems: "center", marginBottom: s(12) }}>
            <Photo src={photo} size={Math.min(s(124), 140)} radius={Math.min(s(62), 70)} border="#e2a29b" />
          </View>
        ) : null}
        {content.name ? (
          <Typed
            isName
            text={content.name}
            style={{ color: theme.name, fontSize: nameSize, fontWeight: 700, lineHeight: 1.35, textAlign: "center" }}
          />
        ) : null}
        <Typed
          text={content.subtitle}
          style={{ color: theme.subtitle, fontSize: s(11), lineHeight: 1.4, textAlign: "center", marginBottom: s(22) }}
        />
      </View>
      <View style={{ flex: 1, padding: "36 30 0 28" }}>
        {personal ? <Fields section={personal} columns={2} kit={kit} /> : null}
        {family ? (
          <View>
            {personal ? <Rule kit={kit} /> : null}
            <Fields section={family} kit={kit} />
          </View>
        ) : null}
        {more ? <Fields section={more} kit={kit} /> : null}
        {horoscope ? (
          <View>
            {personal || family ? <Rule kit={kit} /> : null}
            <Fields section={horoscope} columns={2} kit={kit} />
          </View>
        ) : null}
        {contact ? (
          <View>
            <Rule kit={kit} />
            <Fields section={contact} kit={kit} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

/** Outer and inner line around the page. */
const frames: Partial<Record<TemplateId, string[]>> = {
  traditional: ["#c9921a", "#e6cb8f"],
  premium: ["#80681f", "#3a3322"]
};

const designs = { traditional: TraditionalPdf, modern: ModernPdf, premium: PremiumPdf, split: SplitPdf };

type BiodataPdfProps = {
  content: PdfContent;
  photo: string | null;
  scale: number;
  onPageCount: (pages: number) => void;
};

export function BiodataPdf({ content, photo, scale, onPageCount }: BiodataPdfProps) {
  const theme = themes[content.template] ?? themes.traditional;
  const Design = designs[content.template] ?? TraditionalPdf;
  const isSplit = Design === SplitPdf;

  return (
    <Document title={content.title} creator="Rishte" producer="Rishte" language={content.language === "hindi" ? "hi-IN" : "en-IN"}>
      <Page size="A4" style={{ backgroundColor: theme.page, fontFamily: "Latin", paddingBottom: 54 }}>
        {frames[content.template]?.map((color, index) => <Frame key={color} inset={18 + index * 6} color={color} width={index ? 0.6 : 1.2} />)}
        {isSplit ? <View fixed style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: 185, backgroundColor: "#98211a" }} /> : null}
        <Design content={content} photo={photo} kit={{ theme, s: (size) => size * scale }} />
        <View fixed style={{ position: "absolute", bottom: 32, left: isSplit ? 185 : 0, right: 0, flexDirection: "row", justifyContent: "center" }}>
          <Typed text={`${getText(content.language)("Made free on Rishte")} ·`} style={{ color: theme.label, fontSize: 8 }} />
          {/* Only ever the homepage: a private link in a PDF could be passed on with it. */}
          <Link src="https://rishte.daanyam.in" style={{ color: theme.label, fontSize: 8, textDecoration: "none", marginLeft: 3 }}>
            rishte.daanyam.in
          </Link>
        </View>
        <Text
          fixed
          style={{ position: "absolute", bottom: 0, left: 0, fontSize: 1 }}
          render={({ totalPages }) => {
            if (totalPages) onPageCount(totalPages);
            return "";
          }}
        />
      </Page>
    </Document>
  );
}
