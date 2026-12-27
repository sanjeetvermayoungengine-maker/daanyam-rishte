/** Dates, times and heights as families write them. More than one option means it could be either. */
type Read = { options: string[]; rest: string };

const monthNames = [
  "january|jan|जनवरी", "february|feb|फरवरी|फ़रवरी", "march|mar|मार्च", "april|apr|अप्रैल", "may|मई", "june|jun|जून",
  "july|jul|जुलाई", "august|aug|अगस्त", "september|sept|sep|सितंबर|सितम्बर", "october|oct|अक्टूबर|अक्तूबर", "november|nov|नवंबर|नवम्बर",
  "december|dec|दिसंबर|दिसम्बर"
];
const months = monthNames.join("|");
const getMonth = (word: string) => monthNames.findIndex((names) => names.split("|").includes(word.toLowerCase().normalize("NFC"))) + 1;

const year = "((?:19|20)\\d{2}|\\d{2})(?!\\d)";
const gap = "[\\s,./'’–—-]*";
const dayMonthName = new RegExp(`(\\d{1,2})\\s*(?:st|nd|rd|th)?${gap}(?:of\\s+)?(${months})${gap}${year}`, "i");
const monthNameDay = new RegExp(`(${months})${gap}(\\d{1,2})(?:st|nd|rd|th)?[\\s,.-]+${year}`, "i");
const yearFirst = /((?:19|20)\d{2})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,2})(?!\d)/;
const numbers = new RegExp(`(\\d{1,2})\\s*[-/.–— ]\\s*(\\d{1,2})\\s*[-/.–— ]\\s*${year}`);

const two = (value: number) => String(value).padStart(2, "0");

function toDate(day: number, month: number, written: string): string | null {
  const now = new Date();
  // "98" can only be 1998 and "01" only 2001: nobody on a biodata is a hundred years old.
  const full = written.length === 4 ? Number(written) : Number(written) + (Number(written) > now.getFullYear() % 100 ? 1900 : 2000);
  const date = new Date(full, month - 1, day);
  const isReal = date.getFullYear() === full && date.getMonth() === month - 1 && date.getDate() === day;
  return isReal && date <= now && full >= 1900 ? `${full}-${two(month)}-${two(day)}` : null;
}

export function readDates(text: string): Read {
  const attempts: Array<[RegExp, (match: RegExpExecArray) => Array<string | null>]> = [
    [yearFirst, ([, y, m, d]) => [toDate(Number(d), Number(m), y)]],
    [dayMonthName, ([, d, m, y]) => [toDate(Number(d), getMonth(m), y)]],
    [monthNameDay, ([, m, d, y]) => [toDate(Number(d), getMonth(m), y)]],
    // 04-05-1999 is April or May.
    [numbers, ([, a, b, y]) => [toDate(Number(a), Number(b), y), toDate(Number(b), Number(a), y)]]
  ];
  for (const [pattern, read] of attempts) {
    const match = pattern.exec(text);
    const options = match ? [...new Set(read(match).filter((date): date is string => date !== null))] : [];
    if (match && options.length) {
      const weekday = /(^|[\s(,])(mon|tues|wednes|thurs|fri|satur|sun)day(?=$|[\s),])/i;
      return { options, rest: text.replace(match[0], " ").replace(weekday, "$1") };
    }
  }
  return { options: [], rest: text };
}

const morning = "early morning|morning|subah|सुबह|प्रातः|प्रात";
const later = "afternoon|evening|dopahar|sham|shaam|दोपहर|शाम|सायं";
const night = "midnight|night|raat|रात्रि|रात";
const partOfDay = `(a\\.?\\s?m\\.?|p\\.?\\s?m\\.?|${morning}|${later}|${night})`;
const clock = new RegExp(`(?:${partOfDay}\\s*)?(\\d{1,2})(?:\\s*[:.]\\s*(\\d{2})(?:\\s*:\\s*\\d{2})?)?\\s*(?:hrs|hours|बजे|baje)?\\s*\\(?\\s*(?:(?:in the|at|की|को)\\s+)?${partOfDay}?\\)?`, "gi");

/** 24-hour "HH:mm", as the form keeps it. */
export function readTimes(text: string): Read {
  for (const match of text.matchAll(clock)) {
    const [whole, before, hourText, minuteText] = match;
    const words = (match[4] ?? before ?? "").toLowerCase().replace(/[.\s]/g, "");
    if (!minuteText && !words) continue;
    const hour = Number(hourText);
    const minute = Number(minuteText ?? 0);
    if (hour > 23 || minute > 59) continue;

    const am = `${two(hour % 12)}:${two(minute)}`;
    const pm = `${two((hour % 12) + 12)}:${two(minute)}`;
    const is = (names: string) => names.split("|").some((name) => name.replace(/\s/g, "") === words);
    let options = [am, pm];
    if (hour > 12 || hour === 0) options = [`${two(hour)}:${two(minute)}`];
    else if (words === "am" || is(morning)) options = [am];
    else if (words === "pm" || is(later)) options = [pm];
    // Eleven at night is before midnight and two at night after it. Between them we ask.
    else if (is(night)) options = hour >= 8 && hour < 12 ? [pm] : hour === 12 || hour <= 4 ? [am] : [am, pm];
    return { options, rest: text.replace(whole, " ") };
  }
  return { options: [], rest: text };
}

const feet = "(?:'|’|‘|`|´|′|ft\\.?|feet|foot|fit|फीट|फ़ीट|फिट|फुट)";
const inches = "(?:''|’’|\"|”|“|″|'|’|inches|inch|in\\.?|इंच)";
const feetAndInches = new RegExp(`([4-7])\\s*(?:${feet}\\s*[-,.]?\\s*|[.\\-:]\\s*)(\\d{1,2})(\\.5|½)?(?!\\d)\\s*${inches}?(?:\\s*(?:feet|ft\\.?|फीट))?`, "i");
const onlyFeet = new RegExp(`([4-7])\\s*${feet}`, "i");
const centimetres = /(\d{3})(?:\.\d+)?\s*(?:cms?\.?|centimet(?:er|re)s?|सेमी)/i;

const toHeight = (total: number) => `${Math.floor(total / 12)}'${total % 12}"`;

export function readHeights(text: string): Read {
  const both = feetAndInches.exec(text);
  if (both && Number(both[2]) < 12) {
    const total = Number(both[1]) * 12 + Number(both[2]);
    // A second way of writing the same height: 5'4" (163 cm).
    const rest = text.replace(both[0], " ").replace(centimetres, " ");
    return { options: both[3] ? [toHeight(total), toHeight(total + 1)] : [toHeight(total)], rest };
  }
  const metric = centimetres.exec(text);
  if (metric) {
    const total = Number(metric[1]) / 2.54;
    if (total >= 48 && total < 96) {
      const near = Math.round(total);
      const options = Math.abs(total - near) <= 0.3 ? [near] : [Math.floor(total), Math.ceil(total)];
      return { options: options.map(toHeight), rest: text.replace(metric[0], " ") };
    }
  }
  const round = onlyFeet.exec(text);
  return round ? { options: [toHeight(Number(round[1]) * 12)], rest: text.replace(round[0], " ") } : { options: [], rest: text };
}
