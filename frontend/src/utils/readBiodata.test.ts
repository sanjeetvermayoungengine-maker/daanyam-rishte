import { describe, expect, it } from "vitest";
import { newSamples, samples } from "./madeUpBiodatas";
import { hasLongNumber, MAX_PASTE_CHARS, readBiodata, type ReadKey } from "./readBiodata";
import { readHeights } from "./readBirthDetails";
import { scoreAll } from "./scoreReading";

const read = (text: string) => {
  const { fields, ...rest } = readBiodata(text);
  return { ...rest, fields: Object.fromEntries(fields.map(({ key, options }) => [key, options])) as Partial<Record<ReadKey, string[]>> };
};

describe("made-up biodatas", () => {
  it.each([...samples, ...newSamples].map((sample) => [sample.style, sample] as const))("%s", (_style, sample) => {
    expect(scoreAll([sample]).lines).toEqual([]);
  });
});

describe("it asks and never guesses", () => {
  it("asks which month, unless the date can only be one day", () => {
    expect(read("DOB: 04-05-1999").fields.dob).toEqual(["1999-05-04", "1999-04-05"]);
    expect(read("DOB: 05/05/1999").fields.dob).toEqual(["1999-05-05"]);
    expect(read("DOB: 15-08-98").fields.dob).toEqual(["1998-08-15"]);
    expect(read("DOB: 31/02/1998")).toMatchObject({ fields: {}, leftovers: [{ text: "DOB: 31/02/1998" }] });
  });

  it("asks morning or evening, and which of two different answers", () => {
    expect(read("Birth time: 6.15").fields.birthTime).toEqual(["06:15", "18:15"]);
    expect(read("Birth time: 18.15").fields.birthTime).toEqual(["18:15"]);
    expect(read("Birth time: रात 12:20").fields.birthTime).toEqual(["00:20"]);
    expect(read("Name: Asha\nName: Usha").fields.fullName).toEqual(["Asha", "Usha"]);
  });

  it("asks whose work it is after a parent, and whether two words are a gotra or a name", () => {
    expect(read("Father: Ramesh Sharma\nOccupation: Business").whose).toEqual([{ value: "Business", targets: ["fatherOccupation", "profession"] }]);
    expect(read("Gotra\nSelf: Garg\nMother: Sunita Sharma").whose).toEqual([{ value: "Sunita Sharma", targets: ["motherGotra", "motherName"] }]);
  });

  it("does not make brothers out of a list it cannot read", () => {
    expect(read("Brother: Aman, Rohan")).toMatchObject({ siblings: [], leftovers: [{ text: "Brother: Aman, Rohan" }] });
  });

  it("keeps a father's work with the father", () => {
    expect(read("Father: Business").fields).toEqual({ fatherOccupation: ["Business"] });
  });
});

describe("heights", () => {
  it.each([
    ["5'4\"", "5'4\""], ["5’4”", "5'4\""], ["5.4", "5'4\""], ["5.10", "5'10\""], ["5 ft 4 in", "5'4\""], ["5 फीट 4 इंच", "5'4\""], ["5' 11''", "5'11\""], ["6 feet", "6'0\""]
  ])("%s", (written, height) => expect(readHeights(written).options).toEqual([height]));

  it("asks when centimetres fall between two inches", () => {
    expect(readHeights("164 cm").options).toEqual(["5'4\"", "5'5\""]);
  });
});

describe("numbers", () => {
  it("takes a phone out of any line, so it never lands where everyone can see it", () => {
    const { fields, leftovers } = read("Father: Ramesh Sharma +91-90000 00001 (Business)\nHobbies: music, call 9000000002");
    expect(fields).toMatchObject({ fatherName: ["Ramesh Sharma"], fatherOccupation: ["Business"], phone: ["9000000001"], secondPhone: ["9000000002"] });
    expect(JSON.stringify(leftovers)).not.toMatch(/\d{4}/);
  });

  it("marks other long numbers, but not a date", () => {
    expect(["0542-2345678", "+1 555 010 0199", "1234 5678 9012", "१२३४५६७८९०"].map(hasLongNumber)).toEqual([true, true, true, true]);
    expect(["Engaged on 15-08-2020", "Weight: 55 kg", "2 brothers"].map(hasLongNumber)).toEqual([false, false, false]);
  });
});

it("copes with nothing, noise and a very long text", () => {
  const nothing = { fields: [], siblings: [], whose: [], leftovers: [] };
  expect(readBiodata("")).toEqual(nothing);
  expect(readBiodata("😀😀\n:::---\n((((")).toEqual(nothing);
  const started = performance.now();
  readBiodata("Name: a - b: ".repeat(2000));
  readBiodata("a@".repeat(MAX_PASTE_CHARS));
  readBiodata("9 ".repeat(MAX_PASTE_CHARS));
  expect(performance.now() - started).toBeLessThan(2000);
});
