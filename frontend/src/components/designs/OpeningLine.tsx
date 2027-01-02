import type { CSSProperties } from "react";
import type { OpeningLineId } from "../../store/bioDataSlice";
import { openingLines } from "./openingLines";

type OpeningLineProps = { id?: OpeningLineId; color: string; style?: CSSProperties };

/** Nothing unless the family chose a line. We never guess one from their religion. */
export function OpeningLine({ id, color, style }: OpeningLineProps) {
  const line = id && openingLines[id];
  if (!line) return null;
  return (
    <svg
      role="img"
      aria-label={line.text}
      lang={line.lang}
      viewBox={line.viewBox}
      // One letter size for all of them: the shapes are drawn 100 units high.
      style={{ display: "block", width: line.width * 0.22, maxWidth: "100%", margin: "0 auto", ...style }}
    >
      <path d={line.path} fill={color} />
    </svg>
  );
}
