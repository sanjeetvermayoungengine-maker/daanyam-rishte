import { Image, Path, Svg, Text, View } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";
import { openingLines } from "../components/designs/openingLines";
import type { OpeningLineId } from "../store/bioDataSlice";
import type { PdfContent, PdfFact } from "./pdfContent";
import { splitByFont } from "./pdfText";

export type Theme = {
  page: string;
  text: string;
  label: string;
  heading: string;
  name: string;
  subtitle: string;
  line: string;
};

export type Kit = { theme: Theme; s: (size: number) => number };
export type PdfDesignProps = {
  content: PdfContent;
  photo: string | null;
  /** The design's ornament as a picture. Null for a design without one. */
  art: string | null;
  /** Age, height, place and work, which Big photo shows large. */
  facts: PdfFact[];
  kit: Kit;
};

type TypedProps = {
  text: string;
  style: Style;
  isName?: boolean;
  /** The design's own font for English letters. */
  latin?: string;
};

/** The designs' own fonts have fewer accented letters than Noto, and not all have the rupee sign. */
export const inEveryFont = /^[\u0020-\u007e\u00b7\u00c0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026]*$/;

/** Text a family typed, in any script. */
export function Typed({ text, style, isName = false, latin = isName ? "LatinSerif" : undefined }: TypedProps) {
  return (
    <Text style={style}>
      {splitByFont(text).map((run, index) => (
        <Text key={index} style={{ fontFamily: latin && run.font === "Latin" && inEveryFont.test(run.text) ? latin : run.font }}>
          {run.text}
        </Text>
      ))}
    </Text>
  );
}

/** A heading of ours. Hindi letters are joined along the top, so they are a little larger instead of spaced out. */
export function Label({ text, style }: { text: string; style: Style & { fontSize: number } }) {
  const isHindi = /[\u0900-\u097f]/.test(text);
  return (
    <Typed
      text={text.toUpperCase()}
      style={isHindi ? { ...style, letterSpacing: 0, fontSize: style.fontSize * 1.2, lineHeight: 1.4 } : style}
    />
  );
}

export const Rule = ({ kit }: { kit: Kit }) => (
  <View style={{ height: 0.8, backgroundColor: kit.theme.line, marginTop: kit.s(6), marginBottom: kit.s(14) }} />
);

/** A 3:4 portrait, as families know it from printed biodatas. */
export function Photo({ src, width, border }: { src: string; width: number; border: string }) {
  const height = (width * 4) / 3;
  return (
    <View style={{ width, height, borderRadius: 8, backgroundColor: border, padding: 2 }}>
      <Image src={src} style={{ width: width - 4, height: height - 4, borderRadius: 6, objectFit: "cover" }} />
    </View>
  );
}

/** `size` is the height of the letters, the same for every line. */
export function PdfOpeningLine({ id, color, size, style }: { id: OpeningLineId | null; color: string; size: number; style?: Style }) {
  if (!id) return null;
  const { viewBox, width, height, path } = openingLines[id];
  const unit = size / 100;
  return (
    <View style={style}>
      <Svg viewBox={viewBox} style={{ width: width * unit, height: height * unit }}>
        <Path d={path} fill={color} />
      </Svg>
    </View>
  );
}
