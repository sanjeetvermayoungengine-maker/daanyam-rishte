import { Image, Text, View } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";
import { bigPhotoFacts, getInitials, getLongestWordWidth, pickFields } from "../components/designs/viewContent";
import type { PdfSection } from "./pdfContent";
import { Label, Photo, PdfOpeningLine, Rule, Typed, type Kit, type PdfDesignProps } from "./pdfParts";

/* The PDF twins of src/components/designs/OrnamentViews.tsx. `art` is the ornament, drawn by pdfArt.ts. */

const A4 = { width: 595.28, height: 841.89 };

function Title({ children, kit, style, font }: { children: string; kit: Kit; style?: Style; font?: string }) {
  const { theme, s } = kit;
  return (
    <Typed
      text={children}
      latin={font}
      style={{ color: theme.heading, fontSize: s(14), fontWeight: 700, lineHeight: 1.4, marginBottom: s(4), ...style }}
    />
  );
}

const Lines = ({ value, style, latin }: { value: string; style: Style; latin?: string }) => (
  <>
    {value.split("\n").map((line, index) => (
      <Typed key={index} text={line} style={style} latin={latin} />
    ))}
  </>
);

type SectionProps = { section: PdfSection | null; kit: Kit; font?: string };

/** Each label beside its answer. */
function Rows({ section, kit, font, labelWidth }: SectionProps & { labelWidth: number }) {
  if (!section) return null;
  const { theme, s } = kit;
  return (
    <View style={{ marginBottom: s(12) }}>
      {section.title ? <Title kit={kit} font={font}>{section.title}</Title> : null}
      {section.fields.map(({ label, value }) => (
        <View key={label} style={{ flexDirection: "row", marginBottom: s(3.5) }}>
          <Typed text={label} style={{ width: labelWidth, paddingRight: 8, color: theme.label, fontSize: s(11), lineHeight: 1.4 }} />
          <View style={{ flex: 1 }}>
            <Lines value={value} style={{ color: theme.text, fontSize: s(11), lineHeight: 1.4 }} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Each label above its answer. */
function Stacks({ section, kit, font, columns = 1, titleStyle }: SectionProps & { columns?: number; titleStyle?: Style }) {
  if (!section) return null;
  const { theme, s } = kit;
  return (
    <View style={{ marginBottom: s(10) }}>
      {section.title ? <Title kit={kit} font={font} style={titleStyle}>{section.title}</Title> : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {section.fields.map(({ label, value }) => (
          <View key={label} style={{ width: `${100 / columns}%`, paddingRight: columns > 1 ? s(12) : 0, marginBottom: s(8) }}>
            <Typed text={label} style={{ color: theme.label, fontSize: s(9), lineHeight: 1.4 }} />
            <Lines value={value} style={{ color: theme.text, fontSize: s(11), lineHeight: 1.4 }} />
          </View>
        ))}
      </View>
    </View>
  );
}

/** What the family wrote in its own words: each answer under its own heading. */
function LongAnswers({ section, kit, font, titleStyle }: SectionProps & { titleStyle?: Style }) {
  return (
    <>
      {section?.fields.map(({ label, value }) => (
        <View key={label} style={{ marginBottom: kit.s(12) }}>
          <Title kit={kit} font={font} style={titleStyle}>{label}</Title>
          <Lines value={value} style={{ color: kit.theme.text, fontSize: kit.s(11), lineHeight: 1.45 }} />
        </View>
      )) ?? null}
    </>
  );
}

/** Two halves of the page. One that is empty leaves its room to the other. */
function Halves({ left, right, gap }: { left: React.ReactNode; right: React.ReactNode; gap: number }) {
  return (
    <View style={{ flexDirection: "row" }}>
      {left ? <View style={{ flex: 1, paddingRight: right ? gap : 0 }}>{left}</View> : null}
      {right ? <View style={{ flex: 1 }}>{right}</View> : null}
    </View>
  );
}

const Art = ({ src, style }: { src: string | null; style: { width: number; height: number; top?: number; left?: number } }) =>
  src ? (
    <View fixed style={{ position: "absolute", top: 0, left: 0, ...style }}>
      <Image src={src} style={{ width: style.width, height: style.height }} />
    </View>
  ) : null;

/** A very long name gets smaller instead of running out of its column. */
const fitName = (name: string, size: number, width: number) => Math.min(size, width / getLongestWordWidth(name));

export function ToranPdf({ content, photo, art, kit }: PdfDesignProps) {
  const { theme, s } = kit;
  const font = "Laila";
  return (
    <View style={{ padding: `${content.openingLine ? 112 : 120} 48 0 48` }}>
      <Art src={art} style={{ width: A4.width, height: (A4.width * 200) / 794 }} />
      <View style={{ alignItems: "center", marginBottom: s(16) }}>
        <PdfOpeningLine id={content.openingLine} color={theme.heading} size={s(15)} style={{ marginBottom: s(5) }} />
        <Typed text={content.title} style={{ color: theme.label, fontSize: s(10.5), lineHeight: 1.4 }} />
        {content.name ? (
          <Typed
            latin={font}
            text={content.name}
            style={{ color: theme.name, fontSize: fitName(content.name, s(31), 480), fontWeight: 700, lineHeight: 1.35, textAlign: "center" }}
          />
        ) : null}
        <Typed text={content.subtitle} style={{ color: theme.subtitle, fontSize: s(12), lineHeight: 1.4, textAlign: "center" }} />
      </View>
      {content.personal || photo ? (
        <View style={{ flexDirection: "row" }}>
          <View style={{ flex: 1, paddingRight: 20 }}>
            <Rows section={content.personal} kit={kit} font={font} labelWidth={s(112)} />
          </View>
          {photo ? <Photo src={photo} width={s(168)} border={theme.line} /> : null}
        </View>
      ) : null}
      {content.family || content.horoscope ? (
        <View>
          {content.personal ? <Rule kit={kit} /> : null}
          <Halves
            gap={22}
            left={content.family && <Rows section={content.family} kit={kit} font={font} labelWidth={s(78)} />}
            right={content.horoscope && <Rows section={content.horoscope} kit={kit} font={font} labelWidth={s(92)} />}
          />
        </View>
      ) : null}
      {content.more || content.contact ? (
        <View>
          <Rule kit={kit} />
          <Halves
            gap={22}
            left={content.more && <LongAnswers section={content.more} kit={kit} font={font} />}
            right={content.contact && <Rows section={content.contact} kit={kit} font={font} labelWidth={s(92)} />}
          />
        </View>
      ) : null}
    </View>
  );
}

export function BlockPrintPdf({ content, photo, art, kit }: PdfDesignProps) {
  const { theme, s } = kit;
  const red = theme.label;
  const sections = [content.personal, content.family, content.more, content.horoscope, content.contact];
  return (
    <View style={{ padding: "84 84 0 84" }}>
      <Art src={art} style={A4} />
      <PdfOpeningLine id={content.openingLine} color={red} size={s(15)} style={{ alignSelf: "center", marginBottom: s(8) }} />
      <View
        style={{
          flexDirection: "row", alignItems: "center", justifyContent: "center",
          borderBottomWidth: 1.5, borderBottomColor: theme.heading, paddingBottom: s(11), marginBottom: s(4)
        }}
      >
        {photo ? (
          <View style={{ marginRight: s(20), borderWidth: 1.5, borderColor: red, padding: 2 }}>
            <Image src={photo} style={{ width: s(126), height: s(168), objectFit: "cover" }} />
          </View>
        ) : null}
        <View style={photo ? { flex: 1 } : { alignItems: "center" }}>
          <Typed latin="Eczar" text={content.title} style={{ color: red, fontSize: s(12), lineHeight: 1.3 }} />
          {content.name ? (
            <Typed
              latin="Eczar"
              text={content.name}
              style={{
                color: theme.name, fontSize: fitName(content.name, s(32), photo ? 400 - s(150) : 420), fontWeight: 700, lineHeight: 1.25,
                textAlign: photo ? "left" : "center"
              }}
            />
          ) : null}
          <Typed latin="Eczar" text={content.subtitle} style={{ color: theme.text, fontSize: s(13), lineHeight: 1.35 }} />
        </View>
      </View>
      {sections.map((section, index) =>
        section ? (
          <View key={index} style={{ marginTop: s(6) }}>
            {section.title ? (
              <Title kit={kit} font="Eczar" style={{ textAlign: "center", marginBottom: s(1) }}>
                {section.title}
              </Title>
            ) : null}
            {section.fields.map(({ label, value }) => (
              <View key={label} style={{ flexDirection: "row", marginBottom: s(2) }}>
                <Typed latin="Eczar" text={label} style={{ width: "36%", textAlign: "right", color: red, fontSize: s(11.5), lineHeight: 1.35 }} />
                <Text style={{ width: 20, textAlign: "center", color: red, fontFamily: "Eczar", fontSize: s(11.5), lineHeight: 1.35 }}>:</Text>
                <View style={{ flex: 1 }}>
                  <Lines latin="Eczar" value={value} style={{ color: theme.text, fontSize: s(11.5), lineHeight: 1.35 }} />
                </View>
              </View>
            ))}
          </View>
        ) : null
      )}
    </View>
  );
}

export function BigPhotoPdf({ content, photo, facts, kit }: PdfDesignProps) {
  const { theme, s } = kit;
  const photoWidth = s(285);
  const pale = theme.subtitle;
  const isNotAbove = (id?: string) => !bigPhotoFacts.includes(id ?? "");
  // A full kundli is long: across the page it leaves more room for the photo.
  const isWideKundli = (content.horoscope?.fields.length ?? 0) > 6;
  const columns = [
    pickFields(content.personal, isNotAbove),
    pickFields(content.family, isNotAbove),
    isWideKundli ? null : content.horoscope
  ].filter(Boolean);
  const hasBanner = Boolean(content.name || photo);
  return (
    <View>
      <View style={{ flexDirection: "row", backgroundColor: theme.heading, marginBottom: s(24) }}>
        {photo ? <Image src={photo} style={{ width: photoWidth, height: (photoWidth * 4) / 3, objectFit: "cover" }} /> : null}
        <View style={{ flex: 1, justifyContent: "center", padding: `${photo ? 12 : s(30)} 34 ${photo ? 12 : s(24)} ${photo ? 28 : 40}` }}>
          <PdfOpeningLine id={content.openingLine} color={pale} size={s(15)} style={{ marginBottom: s(8) }} />
          <Typed text={content.title} style={{ color: pale, fontSize: s(hasBanner ? 10.5 : 20), lineHeight: 1.4 }} />
          {content.name ? (
            <Typed
              latin="CormorantGaramond"
              text={content.name}
              style={{ color: theme.name, fontSize: fitName(content.name, s(40), A4.width - 75 - (photo ? photoWidth : 0)), fontWeight: 700, lineHeight: 1.15, marginBottom: s(14) }}
            />
          ) : null}
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {facts.map(({ label, value }) => (
              <View key={label} style={{ width: photo ? "50%" : "25%", paddingRight: 10, marginBottom: s(10) }}>
                <Typed text={label} style={{ color: pale, fontSize: s(9.5), lineHeight: 1.4 }} />
                <Typed text={value} style={{ color: theme.name, fontSize: s(13), lineHeight: 1.35 }} />
              </View>
            ))}
          </View>
        </View>
      </View>
      <View style={{ padding: "0 40" }}>
        <View style={{ flexDirection: "row" }}>
          {columns.map((section, index) => (
            <View key={index} style={{ flex: 1, paddingRight: index < columns.length - 1 ? 20 : 0 }}>
              <Stacks section={section} kit={kit} columns={columns.length === 1 ? 3 : 1} />
            </View>
          ))}
        </View>
        {isWideKundli ? (
          <View>
            {columns.length ? <Rule kit={kit} /> : null}
            <Stacks section={content.horoscope} kit={kit} columns={4} />
          </View>
        ) : null}
        {content.more || content.contact ? (
          <View>
            <Rule kit={kit} />
            <Halves
              gap={22}
              left={content.more && <LongAnswers section={content.more} kit={kit} />}
              right={content.contact && <Stacks section={content.contact} kit={kit} columns={content.more ? 1 : 2} />}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function RegisterPdf({ content, photo, kit }: PdfDesignProps) {
  const { theme, s } = kit;
  const line = s(23);
  const headerHeight = photo ? s(190) : s(120);
  const left = 92;
  const text = { fontSize: s(12), lineHeight: line / s(12) } as const;
  const lineCount = Math.floor((A4.height - headerHeight - 48) / line);
  const sections = [content.personal, content.family, content.more, content.horoscope, content.contact].filter((item): item is PdfSection => item !== null);
  return (
    <View>
      {Array.from({ length: lineCount + 1 }, (_, index) => (
        <View key={index} style={{ position: "absolute", left: 0, top: headerHeight + index * line, width: A4.width, height: 0.8, backgroundColor: theme.line }} />
      ))}
      {[69, 72.6].map((x) => (
        <View key={x} fixed style={{ position: "absolute", left: x, top: 0, width: 0.9, height: A4.height, backgroundColor: "#dd6a72" }} />
      ))}
      <View style={{ height: headerHeight, flexDirection: "row", paddingLeft: left, paddingRight: 38, paddingTop: s(26), overflow: "hidden" }}>
        <View style={{ flex: 1, paddingRight: 16 }}>
          <PdfOpeningLine id={content.openingLine} color={theme.heading} size={s(15)} style={{ marginBottom: s(6) }} />
          <Typed text={content.title} style={{ color: theme.label, fontSize: s(12), lineHeight: 1.4 }} />
          {content.name ? (
            <Typed
              text={content.name}
              style={{ color: theme.name, fontSize: fitName(content.name, s(content.name.length > 24 ? 22 : 30), 430 - (photo ? s(122) : 0)), fontWeight: 700, lineHeight: 1.35 }}
            />
          ) : null}
          <Typed text={content.subtitle} style={{ color: theme.subtitle, fontSize: s(12), lineHeight: 1.4 }} />
        </View>
        {photo ? (
          <View style={{ width: s(114) + 8, height: s(152) + 8, borderWidth: 0.8, borderColor: "#9a9a9a", padding: 3.2, backgroundColor: "#ffffff" }}>
            <Image src={photo} style={{ width: s(114), height: s(152), objectFit: "cover" }} />
          </View>
        ) : null}
      </View>
      {/* Every row is a whole number of lines, and its letters stand just above the line. */}
      <View style={{ paddingLeft: left, paddingRight: 30, paddingTop: s(3.5) }}>
        {sections.map((section, index) => (
          <View key={index}>
            {section.title ? (
              <View style={{ marginTop: index ? line : 0 }}>
                <Typed text={section.title} style={{ ...text, color: theme.heading, fontWeight: 700 }} />
              </View>
            ) : (
              <View style={{ height: line }} />
            )}
            {section.fields.map(({ label, value }) => (
              <View key={label} style={{ flexDirection: "row" }}>
                <Typed text={label} style={{ ...text, width: s(150), paddingRight: 8, color: theme.label }} />
                <View style={{ flex: 1 }}>
                  <Lines value={value} style={{ ...text, color: theme.text, fontWeight: 700 }} />
                </View>
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

export function JaaliPdf({ content, photo, art, kit }: PdfDesignProps) {
  const { theme, s } = kit;
  const font = "Marcellus";
  const green = theme.heading;
  const titleStyle = { borderBottomWidth: 1.2, borderBottomColor: green, paddingBottom: s(3), marginBottom: s(8), fontSize: s(15), fontWeight: 400 } as const;
  const band = s(118);
  const photoWidth = s(150);
  const gold = { position: "absolute", left: 0, width: A4.width, height: 4, backgroundColor: theme.line } as const;
  const strip = (height: number, position: Style) => (
    <View fixed style={{ position: "absolute", left: 0, width: A4.width, height, backgroundColor: green, overflow: "hidden", ...position }}>
      {art ? <Image src={art} style={{ position: "absolute", top: 0, left: 0, width: A4.width, height: 170 }} /> : null}
    </View>
  );
  return (
    <View>
      {strip(band, { top: 0 })}
      <View style={{ ...gold, top: band }} />
      {strip(42.5, { top: A4.height - 42.5 })}
      <View fixed style={{ ...gold, top: A4.height - 46.5 }} />
      <View style={{ flexDirection: "row", paddingLeft: 48, paddingRight: 38, marginBottom: s(18) }}>
        {photo ? (
          <View style={{ marginTop: s(34), marginRight: s(24), padding: 5, backgroundColor: "#ffffff" }}>
            <Image src={photo} style={{ width: photoWidth, height: (photoWidth * 4) / 3, objectFit: "cover" }} />
          </View>
        ) : null}
        <View style={{ flex: 1 }}>
          <View style={{ height: band, justifyContent: "center", alignItems: "center" }}>
            <View style={{ backgroundColor: green, padding: 5 }}>
              <View style={{ borderWidth: 1, borderColor: "#a9cdbf", padding: `${s(9)} ${s(20)}`, alignItems: "center" }}>
                <PdfOpeningLine id={content.openingLine} color="#ffffff" size={s(17)} style={{ marginBottom: s(4) }} />
                <Typed text={content.title} style={{ color: "#e4f1ec", fontSize: s(11), lineHeight: 1.4 }} />
              </View>
            </View>
          </View>
          <View style={{ marginTop: s(16), alignItems: photo ? "flex-start" : "center" }}>
            {content.name ? (
              <Typed
                latin={font}
                text={content.name}
                style={{
                  color: theme.name, fontSize: fitName(content.name, s(32), photo ? 490 - photoWidth - s(24) : 500), fontWeight: 700, lineHeight: 1.25,
                  textAlign: photo ? "left" : "center"
                }}
              />
            ) : null}
            <Typed text={content.subtitle} style={{ color: theme.subtitle, fontSize: s(12.5), lineHeight: 1.4 }} />
          </View>
        </View>
      </View>
      <View style={{ padding: "0 48" }}>
        <Halves
          gap={34}
          left={content.personal && <Stacks section={content.personal} kit={kit} font={font} titleStyle={titleStyle} />}
          right={content.family && <Stacks section={content.family} kit={kit} font={font} titleStyle={titleStyle} />}
        />
        <Stacks section={content.horoscope} kit={kit} font={font} titleStyle={titleStyle} columns={3} />
        <Halves
          gap={34}
          left={content.more && <LongAnswers section={content.more} kit={kit} font={font} titleStyle={titleStyle} />}
          right={content.contact && <Stacks section={content.contact} kit={kit} font={font} titleStyle={titleStyle} columns={content.more ? 1 : 2} />}
        />
      </View>
    </View>
  );
}

export function ZariPdf({ content, photo, art, kit }: PdfDesignProps) {
  const { theme, s } = kit;
  const font = "RozhaOne";
  const border = { borderWidth: 1, borderColor: "#d9a93a", padding: 2 } as const;
  return (
    <View style={{ padding: `${s(38)} 42 0 130` }}>
      <Art src={art} style={{ width: 105, height: A4.height }} />
      <PdfOpeningLine id={content.openingLine} color={theme.name} size={s(15)} style={{ marginBottom: s(10) }} />
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: s(12) }}>
        <View style={{ flex: 1, paddingRight: 16 }}>
          <Typed text={content.title} style={{ color: theme.label, fontSize: s(11), lineHeight: 1.4 }} />
          {content.name ? (
            <Typed
              latin={font}
              text={content.name}
              style={{ color: theme.name, fontSize: fitName(content.name, s(35), 400 - s(125)), fontWeight: 700, lineHeight: 1.2, marginBottom: s(4) }}
            />
          ) : null}
          <Typed text={content.subtitle} style={{ color: theme.text, fontSize: s(12.5), lineHeight: 1.4 }} />
        </View>
        {photo ? (
          <View style={border}>
            <Image src={photo} style={{ width: s(123), height: s(164), objectFit: "cover" }} />
          </View>
        ) : content.name ? (
          <View style={{ ...border, backgroundColor: "#6a1238", width: s(93), height: s(124), alignItems: "center", justifyContent: "center" }}>
            <Typed latin={font} text={getInitials(content.name)} style={{ color: "#f0cd74", fontSize: s(38), fontWeight: 700, lineHeight: 1.4 }} />
          </View>
        ) : null}
      </View>
      <Rows section={content.personal} kit={kit} font={font} labelWidth={s(126)} />
      <Rows section={content.family} kit={kit} font={font} labelWidth={s(126)} />
      <Rows section={content.horoscope} kit={kit} font={font} labelWidth={s(126)} />
      <LongAnswers section={content.more} kit={kit} font={font} />
      <Rows section={content.contact} kit={kit} font={font} labelWidth={s(126)} />
    </View>
  );
}
