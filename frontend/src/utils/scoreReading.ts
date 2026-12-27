import type { Sample } from "./madeUpBiodatas";
import { readBiodata, type ReadSibling } from "./readBiodata";

export type Score = { right: number; missed: number; wrong: number };

const describe = ({ relation, name = "", occupation = "", maritalStatus = "" }: Partial<ReadSibling>) => [relation, name, occupation, maritalStatus].join("|");

/** Compares each reading with what a careful person would read. Only for the tests. */
export function scoreAll(samples: Sample[]): { total: Score; lines: string[] } {
  const total: Score = { right: 0, missed: 0, wrong: 0 };
  const lines: string[] = [];
  const count = (kind: keyof Score, about: string) => {
    total[kind]++;
    if (kind !== "right") lines.push(`${kind}: ${about}`);
  };
  for (const { style, text, fields, siblings = [], whose = [], leftovers = [] } of samples) {
    const reading = readBiodata(text);
    const read = new Map(reading.fields.map(({ key, options }) => [key as string, options.join(" / ")]));
    for (const [key, wanted] of Object.entries(fields)) {
      const want = [wanted].flat().join(" / ");
      const got = read.get(key);
      read.delete(key);
      count(got === want ? "right" : got === undefined ? "missed" : "wrong", `${style} > ${key}: wanted "${want}", got "${got}"`);
    }
    read.forEach((got, key) => count("wrong", `${style} > ${key}: nothing there, got "${got}"`));

    const compare = (what: string, wanted: string[], got: string[]) => {
      const left = [...got];
      wanted.forEach((item) => {
        const index = left.indexOf(item);
        if (index >= 0) left.splice(index, 1);
        count(index >= 0 ? "right" : "missed", `${style} > ${what}: "${item}"`);
      });
      left.forEach((item) => count("wrong", `${style} > ${what}: got "${item}"`));
    };
    compare("sibling", siblings.map(describe), reading.siblings.map(describe));
    compare("whose", whose, reading.whose.map(({ value }) => value));
    compare("not placed", leftovers, reading.leftovers.map((item) => item.text));
  }
  return { total, lines };
}
