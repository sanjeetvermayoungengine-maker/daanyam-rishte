import type { Sibling } from "../store/bioDataSlice";
import { readDates, readHeights, readTimes } from "./readBirthDetails";

/**
 * Reads a biodata a family pasted from WhatsApp, with plain rules and only in
 * the browser. It never guesses: what can mean two things comes back with every
 * meaning, and what it cannot place comes back as a line for the family.
 */

export type ReadKey =
  | "fullName" | "dob" | "phone" | "secondPhone" | "email" | "address" | "religion" | "caste" | "height" | "maritalStatus"
  | "profession" | "education" | "degree" | "income" | "lookingFor"
  | "fatherName" | "fatherOccupation" | "motherName" | "motherOccupation" | "familyType" | "location"
  | "birthTime" | "birthPlace" | "gotra" | "motherGotra" | "dadiGotra" | "naniGotra" | "marsDosha";

export type ReadSibling = Required<Omit<Sibling, "id">>;

export type Reading = {
  /** One option is clear. With more, the family has to pick. */
  fields: Array<{ key: ReadKey; options: string[] }>;
  siblings: ReadSibling[];
  /** Clear words, but not whose they are: "Occupation" straight after the father's name. */
  whose: Array<{ value: string; targets: ReadKey[] }>;
  /** A line with a long number is never offered for "Other details", which everyone can read. */
  leftovers: Array<{ text: string; hasNumber: boolean }>;
};

/** "other" is a label we know but have no field for, so it does not run into the detail before it. */
type Label =
  | ReadKey | "father" | "mother" | "brother" | "sister" | "siblings" | "contact" | "college" | "company" | "subCaste"
  | "birth" | "heightWeight" | "religionCaste" | "other" | "skip";

const labelWords: Record<Label, string> = {
  fullName:
    "name|full name|my name|girl name|boy name|bride name|groom name|candidate name|name of girl|name of boy|name of candidate|नाम|पूरा नाम|लड़की का नाम|लड़के का नाम|कन्या का नाम|वर का नाम|naam",
  dob: "dob|d o b|date of birth|birth date|birthdate|born on|born|janm tithi|janam tithi|जन्म तिथि|जन्मतिथि|जन्म दिनांक|जन्म तारीख|जन्म की तारीख|जन्म",
  birthTime: "birth time|time of birth|tob|t o b|time|janm samay|janam samay|जन्म समय|जन्म का समय|समय",
  birthPlace: "birth place|birthplace|place of birth|pob|p o b|place|janm sthan|janam sthan|जन्म स्थान|जन्मस्थान|जन्म का स्थान",
  birth:
    "birth details|date and time of birth|date time of birth|dob and time|dob time|date time and place of birth|date time place of birth|dob time and place|dob time place|date and place of birth|dob and place|birth date and time|time and place of birth|birth time and place|जन्म विवरण|जन्म तिथि और समय|जन्म तिथि व समय|जन्म तिथि एवं समय",
  phone: "", secondPhone: "", address: "",
  contact:
    "contact|contact no|contact number|contact details|contact us|mobile|mobile no|mobile number|mob|mob no|phone|phone no|phone number|second phone number|whatsapp|whatsapp no|whatsapp number|call|father mobile|father mobile no|father contact no|father contact|mother mobile|mo|please call|call me|संपर्क|सम्पर्क|संपर्क सूत्र|फोन|फोन नंबर|दूसरा फोन नंबर|मोबाइल|मोबाइल नंबर|मो|मोबाइल न",
  email: "email|e mail|email id|mail id|mail|ईमेल",
  religion: "religion|dharm|dharma|धर्म",
  caste: "caste|cast|community|jati|jaati|samaj|जाति|समाज",
  subCaste: "sub caste|subcaste|sub cast|sub community|उपजाति|उप जाति",
  religionCaste: "religion caste|religion and caste|caste religion|धर्म जाति",
  height: "height|ht|hight|lambai|kad|qad|कद|लंबाई|लम्बाई|ऊंचाई|ऊँचाई",
  heightWeight: "height weight|height and weight|ht wt|कद वजन",
  maritalStatus: "marital status|maritial status|married status|status|vaivahik sthiti|वैवाहिक स्थिति|वैवाहिक स्तिथि",
  education:
    "education|qualification|qualifications|educational qualification|education qualification|academic qualification|edu|shiksha|padhai|शिक्षा|योग्यता|शैक्षिक योग्यता|शैक्षणिक योग्यता|पढ़ाई",
  degree: "degree|degree and college|डिग्री|डिग्री और कॉलेज",
  college: "college|university|institute|कॉलेज|विश्वविद्यालय",
  profession:
    "occupation|profession|job|work|working|working as|working at|working in|employment|service|designation|current job|job profile|naukri|kaam|pesha|vyavsay|पेशा|व्यवसाय|नौकरी|काम|कार्य|कार्यरत|जॉब",
  company: "company|company name|organisation|organization|employer|कंपनी",
  income: "income|annual income|yearly income|monthly income|salary|package|ctc|annual package|आय|वार्षिक आय|मासिक आय|सैलरी|वेतन|पैकेज",
  lookingFor:
    "looking for|expectation|expectations|partner preference|partner preferences|partner expectation|partner expectations|preference|preferences|requirement|requirements|required|कैसा रिश्ता चाहिए|अपेक्षा|अपेक्षाएं|अपेक्षाएँ|चाहिए",
  father:
    "father|father name|father name and occupation|name of father|papa|papa name|pita|pita ka naam|pitaji|पिता|पिता का नाम|पिताजी|पिताजी का नाम|पिता जी|पिता जी का नाम",
  mother:
    "mother|mother name|mother name and occupation|name of mother|mummy|mata|mata ka naam|mataji|माता|माता का नाम|माताजी|माताजी का नाम|माता जी|माता जी का नाम|माँ|माँ का नाम|मां|मां का नाम",
  fatherName: "",
  motherName: "",
  fatherOccupation:
    "father occupation|father profession|father job|father work|occupation of father|father business|पिता का व्यवसाय|पिता का पेशा|पिता का काम|पिता व्यवसाय|पिताजी का व्यवसाय",
  motherOccupation: "mother occupation|mother profession|mother job|mother work|occupation of mother|माता का व्यवसाय|माता का पेशा|माता का काम|माता व्यवसाय|माताजी का व्यवसाय",
  brother:
    "brother|brother name|elder brother|younger brother|no of brother|number of brother|bhai|bade bhai|chota bhai|भाई|बड़ा भाई|बड़े भाई|छोटा भाई|भाई का नाम",
  sister: "sister|sister name|elder sister|younger sister|no of sister|number of sister|behan|bahan|badi behan|choti behan|बहन|बड़ी बहन|छोटी बहन|बहन का नाम",
  siblings: "sibling|siblings|no of siblings|brother and sister|brother sister|भाई बहन|भाई और बहन",
  familyType: "family type|type of family|family|परिवार|परिवार का प्रकार",
  location:
    "location|city|current city|current location|address|residence|residential address|permanent address|present address|residing at|resident of|lives in|living in|native|native place|home town|hometown|family location|niwas|pata|निवास|निवास स्थान|निवासी|पता|वर्तमान पता|स्थायी पता|वर्तमान निवास|मूल निवास|मूल निवासी|शहर",
  gotra: "gotra|gotr|gothra|gotram|gotras|गोत्र",
  motherGotra: "", dadiGotra: "", naniGotra: "",
  marsDosha: "manglik|mangalik|mangal dosh|mangal dosha|manglik status|mars dosha|मांगलिक|मंगल दोष|मंगली",
  other:
    "weight|wt|wajan|complexion|colour|color|skin tone|blood group|rashi|raashi|rasi|nakshatra|nakshtra|star|charan|pada|gan|gana|nadi|hobbies|hobby|interests|diet|eating habits|food|habits|languages|mother tongue|age|mama|mamaji|mausa|chacha|tau|dada|dadaji|grandfather|nana|nanaji|dadi|nani|grandmother|nanihal|maternal uncle|contact person|reference|property|own house|house|disability|spectacles|father income|family income|schooling|10th|12th|about me|about|kundli|lagna|वजन|रंग|वर्ण|रक्त समूह|राशि|नक्षत्र|चरण|गण|नाड़ी|शौक|रुचि|खानपान|आयु|उम्र|मामा|मौसा|चाचा|ताऊ|दादा|नाना|दादी|नानी|ननिहाल|मातृभाषा|भाषा|लग्न|संपर्क व्यक्ति",
  skip: "private link|निजी लिंक"
};

/** Headings, greetings and our own last line. They hold no detail, so they are not listed as unread. */
const headings = new Set(
  (
    "biodata|bio data|marriage biodata|marriage bio data|matrimonial biodata|vivah biodata|shaadi biodata|biodata for marriage|bio data for marriage|resume|profile|matrimonial profile|personal|personal detail|personal details|personal information|basic details|family|family details|family detail|family background|family information|about family|professional details|education details|horoscope|horoscope details|astro details|kundli details|other details|contact details|" +
    "बायोडाटा|बायो डाटा|बायोडेटा|विवाह बायोडाटा|परिचय|परिचय पत्र|व्यक्तिगत विवरण|व्यक्तिगत जानकारी|व्यक्तिगत|पारिवारिक विवरण|पारिवारिक जानकारी|पारिवारिक परिचय|परिवार|परिवार का विवरण|कुंडली|अन्य जानकारी|" +
    "shree ganesh|shri ganesh|shree ganeshay namah|shri ganeshay namah|om shri ganeshay namah|jai shree ganesh|om|ॐ|श्री गणेश|श्री गणेशाय नमः|ॐ श्री गणेशाय नमः|जय श्री गणेश|जय माता दी"
  )
    .split("|")
    .map(plain)
);

/** Whose gotra. The mother's brother and father share the gotra she was born into. */
const gotraWho: Array<[ReadKey, string]> = [
  ["gotra", "self|own|my|girl|boy|bride|groom|father|papa|dada|swayam|khud|स्वयं|खुद|अपना|पिता|दादा"],
  ["motherGotra", "mother|maa|ma|mata|mummy|mama|nana|nanihal|maternal|माता|माँ|मां|मामा|नाना|ननिहाल"],
  ["dadiGotra", "dadi|paternal grandmother|दादी"],
  ["naniGotra", "nani|maternal grandmother|नानी"]
];

/** The form a label is looked up in. */
function plain(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u093c\u200b-\u200d\ufe0f]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/['’‘`´]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .replace(/\b(father|mother|brother|sister|girl|boy|bride|groom|candidate|dadi|nani|mama)s\b/g, "$1")
    .trim();
}

const labels = new Map<string, Label>();
for (const [label, words] of Object.entries(labelWords) as Array<[Label, string]>) {
  if (words) words.split("|").forEach((word) => labels.set(plain(word), label));
}
const gotraRelations = new Map<string, ReadKey>();
for (const [key, words] of gotraWho) {
  words.split("|").map(plain).forEach((who) => {
    gotraRelations.set(who, key);
    for (const name of [`${who} gotra`, `gotra ${who}`, `${who} ka gotra`, `${who} side gotra`, `${who} का गोत्र`, `${who} गोत्र`, `गोत्र ${who}`]) {
      labels.set(plain(name), key);
    }
  });
}

/** These also begin ordinary sentences, so they only count with a ":" or "-" after them. */
const needsMark = new Set(
  "place|time|status|family|work|working|job|service|required|call|star|about|house|food|property|age|samaj|काम|कार्य|परिवार|समय|जन्म|चाहिए|समाज|पता|रंग".split("|").map(plain)
);
/** Too common inside a line: "Uncle name: ..." is not the person's own name. */
const notInside = new Set("name|नाम|naam|status|place of|family|परिवार|काम|call|about".split("|").map(plain));

const mark = /[:：=\-–—]+[\s:：=\-–—]*/g;

type Part = { label: Label | null; name: string; value: string };

function splitLine(line: string, inGotra: boolean): Part[] {
  const find = (text: string) => (inGotra && gotraRelations.get(plain(text))) || labels.get(plain(text));
  // "Father: Business" is not the label "Father business".
  const whole = /[:：=\-–—]+\s*\S/.test(line) ? undefined : find(line);
  if (whole) return [{ label: whole, name: line, value: "" }];

  const starts: Array<{ from: number; to: number; label: Label }> = [];
  let after = 0;
  for (const match of line.matchAll(mark)) {
    const left = line.slice(after, match.index);
    // "Gotra - Self: Kashyap, Mother: Vatsa"
    if (starts[starts.length - 1]?.label === "gotra" && gotraRelations.has(plain(left))) inGotra = true;
    const words = [...left.matchAll(/[^\s,;|(]+/g)];
    if (!starts.length) {
      const label = find(left);
      if (label) {
        starts.push({ from: 0, to: match.index + match[0].length, label });
        after = starts[0].to;
        continue;
      }
    }
    // The longest label that ends at this mark.
    for (const word of starts.length || startsWithLabel(line) ? words.slice(-5) : []) {
      const text = left.slice(word.index);
      const label = find(text);
      if (!label || (notInside.has(plain(text)) && !/([,;|]\s*|\s{2,})$/.test(left.slice(0, word.index)))) continue;
      const from = after + (word.index ?? 0);
      if (from === 0) break;
      starts.push({ from, to: match.index + match[0].length, label });
      after = match.index + match[0].length;
      break;
    }
  }

  const parts: Part[] = [];
  const first = starts[0]?.from ?? line.length;
  if (first > 0) parts.push(readUnmarked(line.slice(0, first)));
  starts.forEach(({ from, to, label }, index) => {
    parts.push({ label, name: line.slice(from, to).replace(/[\s:：=\-–—]+$/, ""), value: tidy(line.slice(to, starts[index + 1]?.from)) });
  });
  return parts;
}

const startsWithLabel = (line: string) => readUnmarked(line).label !== null;

/** "DOB 3 Jan 2001", with nothing between the label and the detail. */
function readUnmarked(text: string): Part {
  const words = [...text.matchAll(/\S+/g)];
  for (let count = Math.min(words.length - 1, 5); count > 0; count--) {
    const end = words[count].index ?? 0;
    const label = labels.get(plain(text.slice(0, end)));
    if (label && !needsMark.has(plain(text.slice(0, end))) && !(isSentence(text) && !["dob", "birth", "height"].includes(label))) {
      return { label, name: text.slice(0, end).trim(), value: tidy(text.slice(end)) };
    }
  }
  return { label: null, name: "", value: tidy(text) };
}

/** "Father Nilesh Desai has a textile business." is for the family to place. */
const isSentence = (text: string) => /\s(has|is|are|was|runs|works|हैं|है)(\s|[.।]|$)/i.test(text) || (/[.।]\s*$/.test(text) && text.trim().split(/\s+/).length > 4);

/** Without the commas and dots a split leaves behind. A lone bracket goes too. */
function tidy(text: string): string {
  let clean = text.replace(/\s+/g, " ").replace(/ (?=[,;])/g, "").replace(/^[\s,;|/.\-–—:]+|[\s,;|/\-–—:]+$/g, "").replace(/\(\s*\)/g, "").trim();
  if (clean.endsWith("(")) clean = clean.slice(0, -1).trim();
  if (clean.startsWith("(") && clean.endsWith(")") && !clean.slice(1, -1).includes("(")) clean = clean.slice(1, -1).trim();
  return clean;
}

const hasWords = (text: string) => (text.match(/[\p{L}\p{N}]/gu) ?? []).length > 1;

const toAsciiDigits = (text: string) => text.replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x0966));

/* ─── What a value means ─── */

const unmarriedWords = "never married|not married|unmarried|un married|single|avivahit|kunwara|kunwari|अविवाहित|अविवाहिता|कुंवारा|कुंवारी|कुँवारा|कुँवारी";
const marriedWords = "married|vivahit|विवाहित|विवाहिता|शादीशुदा";

const maritalStatuses = new Map<string, string[]>();
const addStatus = (words: string, ...means: string[]) => words.split("|").forEach((word) => maritalStatuses.set(plain(word), means));
addStatus(unmarriedWords, "never_married");
// "Single" can also follow a divorce, so we ask.
addStatus("single", "never_married", "divorced", "widowed");
addStatus("divorced|divorcee|divorce|talaqshuda|तलाकशुदा", "divorced");
addStatus("widow|widowed|widower|vidhwa|vidhur|विधवा|विधुर|जीवनसाथी का देहांत हो चुका है", "widowed");

const religions = new Map(
  [
    ["Hindu", "hindu|हिंदू|हिन्दू|sanatan"], ["Muslim", "muslim|islam|मुस्लिम"], ["Sikh", "sikh|सिख"],
    ["Christian", "christian|ईसाई"], ["Jain", "jain|जैन"], ["Buddhist", "buddhist|बौद्ध"]
  ].flatMap(([religion, words]) => words.split("|").map((word) => [plain(word), religion] as const))
);

const marsAnswers = new Map([
  ...["yes", "manglik", "mangalik", "हाँ", "हां", "है", "मांगलिक"].map((word) => [plain(word), "yes"] as const),
  ...["no", "non manglik", "non mangalik", "not manglik", "nahi", "नहीं", "अमांगलिक", "गैर मांगलिक"].map((word) => [plain(word), "no"] as const)
]);

const levels: Array<[string, RegExp]> = [
  ["Doctorate", /^(phd|doctorate|पीएचडी)$/],
  ["Professional Degree", /^(ca|cma|icwa|llb|mbbs|bds|bams|bhms|md|ms|mds|professional)$/],
  ["Master's", /^(ma|ms|msc|mcom|mba|mca|mtech|me|med|mphil|llm|mpharm|pgdm|masters?|post ?graduat(e|ion)|postgraduat(e|ion)|pg|स्नातकोत्तर|एमए|एमकॉम|एमएससी|एमबीए|परास्नातक)$/],
  ["Bachelor's", /^(ba|bsc|bcom|bba|bca|btech|be|bed|barch|bpharm|bachelors?|graduat(e|ion)|ug|स्नातक|ग्रेजुएशन|ग्रेजुएट|बीए|बीकॉम|बीएससी|बीटेक|बीसीए|बीबीए|बीएड)$/],
  ["Diploma", /^(diploma|iti|polytechnic|डिप्लोमा)$/],
  ["High School", /^(high ?school|10th|12th|hsc|ssc|intermediate|inter|हाई स्कूल|10वीं|12वीं|इंटर)$/]
];

/** The list's level for a degree. Two when, say, an MBBS and an MSc are both there. */
function readLevels(value: string): string[] {
  const words = plain(value.replace(/\./g, "")).split(" ");
  const pairs = words.slice(1).map((word, index) => `${words[index]} ${word}`);
  const found = levels.filter(([, pattern]) => [...words, ...pairs].some((word) => pattern.test(word))).map(([level]) => level);
  // "Post graduate" has "graduate" in it.
  // CS is a company secretary on its own, and computer science after a B.Tech.
  if (!found.length && words[0] === "cs") return ["Professional Degree"];
  const higher = found.filter((level) => level !== "Bachelor's" && level !== "Diploma" && level !== "High School");
  return higher.length > 1 && higher[0] !== "Doctorate" ? higher : found.slice(0, 1);
}
const onlyLevel = new Set(
  ["bachelors", "bachelor", "masters", "master", "graduate", "graduation", "post graduate", "post graduation", "postgraduate", "doctorate", "diploma", "high school", "professional degree",
    "स्नातक", "स्नातकोत्तर", "ग्रेजुएशन", "पोस्ट ग्रेजुएशन", "डिप्लोमा", "हाई स्कूल"].map(plain)
);

const workWords =
  "house ?wife|home ?maker|house ?maker|business ?man|business|retired|retd|teacher|doctor|engineer|farmer|lawyer|advocate|shopkeeper|trader|service|govt|government|private job|private service|self employed|accountant|manager|clerk|professor|lecturer|contractor|banker|nurse|student|working|" +
  "गृहिणी|गृहणी|ग्रहणी|व्यापार|व्यापारी|व्यवसायी|व्यवसाय|सेवानिवृत्त|रिटायर्ड|शिक्षक|शिक्षिका|अध्यापक|अध्यापिका|डॉक्टर|इंजीनियर|किसान|खेती|कृषि|दुकानदार|नौकरी|वकील|सरकारी|प्राइवेट";
const startsWithWork = new RegExp(`^(${workWords})(?=$|[\\s,.(/-])`, "i");
const endsWithWork = new RegExp(`^(.+?)\\s+((?:retired |retd\\.? |private |govt\\.? |government |सरकारी )?(?:${workWords}))$`, "i");
const late = /^(late|स्व\.?|स्वर्गीय|expired|no more)$/i;

/** "Ramesh Sharma (Business)", "Ramesh Sharma, Business" or "Sunita Sharma Homemaker". Null when it is unclear. */
function splitNameAndWork(value: string, isList = false): { name: string; work: string } | null {
  if (startsWithWork.test(value)) return { name: "", work: value };
  const bracket = /^([^(]+)\(([^)]+)\)[\s,.]*(.*)$/.exec(value);
  if (bracket) {
    const [, name, inside, rest] = bracket;
    if (late.test(inside.trim())) return { name: `${name.trim()} (${inside.trim()})`, work: tidy(rest) };
    return { name: tidy(name), work: [inside.trim(), tidy(rest)].filter(Boolean).join(", ") };
  }
  const cut = /^(.+?)(?:\s+[-–—]+\s*|\s*[-–—]+\s+|\s*[,;/|]\s*)(.+)$/.exec(value);
  if (cut) {
    // "Aman, Rohan" may be two brothers.
    if (isList && /^[^-–—]*[,;/|]/.test(value) && !startsWithWork.test(cut[2])) return null;
    return { name: tidy(cut[1]), work: tidy(cut[2]) };
  }
  const end = endsWithWork.exec(value);
  return end ? { name: end[1], work: end[2] } : { name: value, work: "" };
}

const numberWords: Record<string, string> = { one: "1", two: "2", three: "3", four: "4", five: "5", एक: "1", दो: "2", तीन: "3", चार: "4", पांच: "5", पाँच: "5" };
const relationWord = /(brothers?|sisters?|bhai|behan|bahan|भाइयों|भाई|बहनें|बहने|बहन)/i;
const isSister = (word: string) => /^(sister|behan|bahan|बहन)/i.test(word);
const statusPattern = new RegExp(`(\\d+)?\\s*(${unmarriedWords}|${marriedWords})`, "gi");
const siblingNoise = /(^|\s)(elder|younger|eldest|youngest|big|small|both|all|is|are|and|और|दोनों|सभी|बड़ा|बड़े|बड़ी|छोटा|छोटे|छोटी|no|nos)(?=\s|$)/gi;

/** Null when the line is not clear enough to turn into brothers and sisters. */
function readSiblings(value: string, relation: "brother" | "sister" | null): ReadSibling[] | null {
  const text = toAsciiDigits(value).replace(/[\p{L}\p{M}]+/gu, (word) => numberWords[word.toLowerCase()] ?? word).trim();
  if (/^(no|none|nil|0|na|n\/a|नहीं|कोई नहीं)$/i.test(text)) return [];

  if (!relation) {
    // "1 elder brother (married), 1 younger sister"
    const pieces = text.split(/,(?![^(]*\))|;|\+|&|\s+and\s+|\s+और\s+/i).map((piece) => piece.trim()).filter(Boolean);
    const read = pieces.map((piece) => {
      const word = relationWord.exec(piece)?.[0];
      return word ? readSiblings(tidy(piece.replace(word, " ")) || "1", isSister(word) ? "sister" : "brother") : null;
    });
    return read.length && read.every((item) => item !== null) ? (read.flat() as ReadSibling[]) : null;
  }

  const statuses = [...text.matchAll(statusPattern)].map(([, count, word]) => ({
    count: count ? Number(count) : null,
    status: (new RegExp(`^(${unmarriedWords})$`, "i").test(word) ? "not_married" : "married") as "married" | "not_married"
  }));
  const rest = tidy(text.replace(statusPattern, " ").replace(/[()]/g, " ").replace(/\s*,\s*(?=,|$)/g, ""));
  const make = (count: number, status: ReadSibling["maritalStatus"] = "", name = "", occupation = ""): ReadSibling[] =>
    Array.from({ length: count }, () => ({ relation, maritalStatus: status, name, occupation }));

  const total = /^(\d)(?!\d)\s*(.*)$/.exec(rest);
  const counted = statuses.filter(({ count }) => count !== null);
  if (total || (!hasWords(rest) && statuses.length)) {
    const extra = tidy((total?.[2] ?? "").replace(siblingNoise, " ").replace(siblingNoise, " "));
    const numbered = counted.reduce((sum, { count }) => sum + (count ?? 0), 0);
    const size = total ? Number(total[1]) : numbered || 1;
    if (size > 9 || numbered > size || (extra && size > 1) || (counted.length !== statuses.length && statuses.length > 1)) return null;
    if (!counted.length) return make(size, statuses[0]?.status, "", extra);
    return [...counted.flatMap(({ count, status }) => make(count ?? 0, status)), ...make(size - numbered)].map((sibling) => ({ ...sibling, occupation: extra }));
  }

  if (statuses.length > 1 || !hasWords(rest)) return null;
  const withoutStatus = tidy(text.replace(statusPattern, " ").replace(/\(\s*[,;]?\s*\)/g, "").replace(/\(\s*,\s*/g, "(").replace(/\s*,\s*\)/g, ")").replace(/,\s*,/g, ","));
  const who = splitNameAndWork(withoutStatus, true);
  return who && make(1, statuses[0]?.status, who.name, who.work);
}

/** "Self - Kashyap, Mother - Vatsa" or "Kashyap (self), Vatsa (mother)" on one line. */
function readGotras(value: string): Array<[ReadKey, string]> | null {
  const pieces = value.split(/[,;/|]/).map((piece) => piece.trim()).filter(Boolean);
  const pairs = pieces.map((piece): [ReadKey, string] | null => {
    const [, before, after] = /^(.+?)\s*(?:[-–—:=]+|\()\s*([^)]+)\)?$/.exec(piece) ?? [];
    if (!before) return null;
    const first = gotraRelations.get(plain(before));
    const last = gotraRelations.get(plain(after));
    return first ? [first, tidy(after)] : last ? [last, tidy(before)] : null;
  });
  if (pairs.every((pair) => pair !== null)) return pairs as Array<[ReadKey, string]>;
  return pieces.length === 1 ? [["gotra", tidy(value)]] : null;
}

/* ─── Numbers that must not end up in another field ─── */

const emailPattern = /[^\s@:,;()<>]+@[^\s@:,;()<>]+\.[a-z]{2,}/gi;
const mobilePattern = /(^|[^\d+])((?:(?:\+|00)?91[\s-]*|0)?)([6-9](?:[\s-]?\d){9})(?!\d)/g;
const longNumber = /\d(?:[\s-]?\d){7,}/;
const plainDate = /(^|\D)(?:\d{1,2}[-/.]\d{1,2}[-/.](?:19|20)\d{2}|(?:19|20)\d{2}[-/.]\d{1,2}[-/.]\d{1,2})(?!\d)/g;

/** A phone, account or identity number, but not a date. */
export const hasLongNumber = (text: string) => longNumber.test(toAsciiDigits(text).replace(plainDate, "$1/"));

/** Longer texts than a biodata are cut before they can slow a phone down. */
export const MAX_PASTE_CHARS = 8000;

const order: ReadKey[] = [
  "fullName", "dob", "birthTime", "birthPlace", "height", "maritalStatus", "religion", "caste", "education", "degree",
  "profession", "income", "fatherName", "fatherOccupation", "motherName", "motherOccupation", "familyType", "location",
  "gotra", "motherGotra", "dadiGotra", "naniGotra", "marsDosha", "lookingFor", "phone", "secondPhone", "email", "address"
];
const maxChars: Partial<Record<ReadKey, number>> = { degree: 150, income: 80, lookingFor: 300, address: 200 };

/** Labels whose detail may run over several lines when nothing is written beside them. */
const runsOn = new Set<Label>(["education", "degree", "lookingFor", "location"]);

export function readBiodata(pasted: string): Reading {
  const found = new Map<ReadKey, string[]>();
  const joined: { degree: string[]; profession: string[]; caste: string[] } = { degree: [], profession: [], caste: [] };
  /** The education lines, to find the level once all of them are read. */
  const studies: string[] = [];
  const siblings: ReadSibling[] = [];
  const whose: Reading["whose"] = [];
  const leftovers: string[] = [];
  const phones: string[] = [];

  const add = (key: ReadKey, ...options: string[]) => {
    const values = options.map((option) => option.trim()).filter(Boolean);
    const before = found.get(key) ?? [];
    if (values.length) found.set(key, [...before, ...values.filter((value) => !before.some((old) => old.toLowerCase() === value.toLowerCase()))]);
  };
  const leave = (name: string, value: string) => {
    const text = [name.trim(), value.trim()].filter(Boolean).join(": ");
    if (hasWords(text)) leftovers.push(text);
  };

  /** Who a bare "Name" or "Occupation" belongs to. A heading such as "Father" makes it certain. */
  let parent = null as { who: "father" | "mother"; isHeading: boolean } | null;
  let inGotra = false;
  let waiting = null as { label: Label; name: string; count: number } | null;

  const readParent = (who: "father" | "mother", value: string) => {
    const { name, work } = splitNameAndWork(value) ?? { name: value, work: "" };
    add(`${who}Name`, name);
    add(`${who}Occupation`, work);
  };

  const read = (label: Label, name: string, value: string) => {
    const digits = toAsciiDigits(value);
    const known = plain(value);
    switch (label) {
      case "other":
        return leave(name, value);
      case "skip":
        return;
      case "contact":
      case "phone":
      case "secondPhone":
      case "email": {
        // The number itself is already taken out. "(Father)" beside it says nothing more.
        const rest = value.split(/[,/()]|\s+/).filter((word) => !/^(father|mother|papa|self|brother|whatsapp|mobile|mob|call|no|and|or|पिता|माता|भाई|और|या)\.?$/i.test(word));
        return hasWords(rest.join("")) ? leave(name, tidy(value)) : undefined;
      }
      case "dob":
      case "birth":
      case "birthTime": {
        const { options, rest } = readDates(digits);
        add("dob", ...options);
        const times = readTimes(rest);
        add("birthTime", ...times.options);
        const left = tidy(times.rest.replace(/(^|\s)(at|in|on|को|में|बजे)(?=\s|$)/gi, " "));
        if (!hasWords(left)) return;
        const isOnlyPlace = !/\d/.test(left) && (options.length > 0 || times.options.length > 0);
        return label === "birth" && isOnlyPlace ? add("birthPlace", left) : leave(name, left);
      }
      case "height":
      case "heightWeight": {
        const { options, rest } = readHeights(digits);
        add("height", ...options);
        const left = tidy(rest);
        return hasWords(left) ? leave(label === "heightWeight" ? "" : name, left) : undefined;
      }
      case "maritalStatus": {
        const means = maritalStatuses.get(known);
        return means ? add("maritalStatus", ...means) : leave(name, value);
      }
      case "religion":
      case "religionCaste": {
        const words = value.split(/[\s,/()-]+/);
        const index = words.findIndex((word) => religions.has(plain(word)));
        if (index < 0) return leave(name, value);
        add("religion", religions.get(plain(words[index])) ?? "");
        const caste = tidy(value.replace(words[index], " "));
        if (hasWords(caste)) joined.caste.push(caste);
        return;
      }
      case "caste":
      case "subCaste":
        joined.caste.push(value);
        return;
      case "education":
      case "degree":
      case "college":
        if (label === "college") joined.degree.push(value);
        else {
          studies.push(value);
          if (!onlyLevel.has(known)) joined.degree.push(value);
        }
        return;
      case "company":
        joined.profession.push(value);
        return;
      case "profession":
        if (parent) {
          const work: ReadKey = `${parent.who}Occupation`;
          if (parent.isHeading || joined.profession.length) return add(work, value);
          whose.push({ value, targets: [work, "profession"] });
          return;
        }
        joined.profession.push(value);
        return;
      case "fullName":
        return add(parent?.isHeading ? `${parent.who}Name` : "fullName", value);
      case "father":
      case "mother":
        return readParent(label, value);
      case "brother":
      case "sister":
      case "siblings": {
        const read = readSiblings(value, label === "siblings" ? null : label);
        if (!read) return leave(name, value);
        siblings.push(...read);
        return;
      }
      case "familyType": {
        const isJoint = /joint|संयुक्त/i.test(value);
        const isNuclear = /nuclear|एकल/i.test(value);
        return isJoint !== isNuclear ? add("familyType", isJoint ? "Joint" : "Nuclear") : leave(name, value);
      }
      case "gotra": {
        const gotras = readGotras(value);
        return gotras ? gotras.forEach(([key, gotra]) => add(key, gotra)) : leave(name, value);
      }
      case "marsDosha": {
        const answer = marsAnswers.get(known);
        return answer ? add("marsDosha", answer) : leave(name, value);
      }
      case "location":
        // A house or street number makes it a home address, which stays hidden with the phone number. A city is shown to everyone.
        return add(/\d/.test(digits) ? "address" : "location", value);
      default:
        return add(label, value);
    }
  };

  const readBare = (value: string) => {
    const known = plain(value);
    if (headings.has(known) || /made free on rishte|rishte पर मुफ़्त/i.test(value)) return;
    const status = maritalStatuses.get(known);
    if (status?.length === 1) return add("maritalStatus", ...status);
    if (known.includes("manglik") && marsAnswers.has(known)) return add("marsDosha", marsAnswers.get(known) ?? "");
    if (religions.has(known)) return add("religion", religions.get(known) ?? "");
    leave("", value);
  };

  for (const raw of pasted.slice(0, MAX_PASTE_CHARS).split(/\r?\n/)) {
    let line = raw
      .normalize("NFC")
      .replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufe0f\u20e3]/g, "")
      .replace(/\u00a0/g, " ")
      // A message copied out of a chat: "[12/03/26, 10:15 am] Asha: "
      .replace(/^\s*\[\d{1,2}\/\d{1,2}\/\d{2,4},[^\]]*\][^:]*:\s*/, "")
      .replace(/\*|~/g, "")
      .replace(/[\p{Extended_Pictographic}•●◆■★☆✦►]/gu, "  ");
    line = line.replace(emailPattern, (address) => {
      add("email", address.replace(/^_+/, ""));
      return " ";
    });
    // Hindi digits are one letter each too, so a place in one is the same place in the other.
    let kept = "";
    let end = 0;
    for (const match of toAsciiDigits(line).matchAll(mobilePattern)) {
      const phone = match[3].replace(/\D/g, "");
      if (!phones.includes(phone)) phones.push(phone);
      kept += `${line.slice(end, match.index + match[1].length)} `;
      end = match.index + match[0].length;
    }
    line = kept + line.slice(end);
    line = line.replace(/^[^\p{L}\p{N}(]+/u, "").replace(/^\d{1,2}[.)]\s*(?=\p{L})/u, "").replace(/[\s_]+$/, "");

    if (!line.trim()) {
      if (!raw.trim()) {
        inGotra = false;
        waiting = waiting?.count ? null : waiting;
        if (parent && !parent.isHeading) parent = null;
      }
      continue;
    }

    const parts = splitLine(line, inGotra);
    for (const part of parts) {
      const { name, value } = part;
      let { label } = part;

      // "Mother: Vatsa" under "Gotra", but "Mother: Sunita Sharma (Homemaker)" is the family again.
      if (inGotra && label && !["gotra", "motherGotra", "dadiGotra", "naniGotra"].includes(label)) inGotra = false;
      const family = labels.get(plain(name));
      if (inGotra && label && value && family && family !== label) {
        const words = value.split(" ").length;
        if (words > 2 || found.has(label as ReadKey)) {
          inGotra = false;
          label = family;
        } else if (words === 2 && (family === "father" || family === "mother")) {
          whose.push({ value, targets: [label as ReadKey, `${family}Name`] });
          continue;
        }
      }

      if (!label) {
        if (headings.has(plain(value))) {
          waiting = null;
          parent = null;
          continue;
        }
        if (waiting && (waiting.count === 0 || runsOn.has(waiting.label))) {
          const written = waiting.count > 0 && (waiting.label === "lookingFor" || waiting.label === "location") ? found.get(waiting.label) : undefined;
          if (written) written.push(`${written.pop()} ${value}`);
          else read(waiting.label, waiting.name, value);
          waiting.count++;
          continue;
        }
        if (hasWords(value)) readBare(value);
        continue;
      }

      waiting = null;
      if (!value) {
        if (label === "gotra") inGotra = parts.length === 1;
        else if (label === "father" || label === "mother") parent = { who: label, isHeading: true };
        else if (label !== "profession" && label !== "fullName" && !headings.has(plain(name))) parent = null;
        if (label !== "other" && label !== "contact" && !headings.has(plain(name))) waiting = { label, name, count: 0 };
        continue;
      }
      if (parent?.isHeading ? !["fullName", "profession", "contact", "other"].includes(label) : label !== "profession") parent = null;
      read(label, name, value);
      if (label === "father" || label === "mother") parent = { who: label, isHeading: false };
      if (label === "profession" && parent && !parent.isHeading) parent = null;
    }
  }

  add("education", ...readLevels(studies.join(", ")));
  add("degree", [...new Set(joined.degree)].join(", "));
  add("profession", [...new Set(joined.profession)].join(", "));
  add("caste", [...new Set(joined.caste)].join(", "));
  if (phones.length > 2) {
    add("phone", ...phones);
    add("secondPhone", ...phones);
  } else {
    add("phone", phones[0] ?? "");
    add("secondPhone", phones[1] ?? "");
  }

  // Many biodatas open with the name alone. Ask, since it could be a greeting.
  const first = leftovers[0];
  if (!found.has("fullName") && first && /^[\p{L}\p{M}.]+(\s+[\p{L}\p{M}.]+){1,3}$/u.test(first) && firstWords(pasted).includes(plain(first))) {
    leftovers.shift();
    whose.unshift({ value: first, targets: ["fullName"] });
  }

  const fields = order.flatMap((key) => {
    const options = found.get(key) ?? [];
    const tooLong = options.filter((option) => option.length > (maxChars[key] ?? 120));
    leftovers.push(...tooLong);
    const kept = options.filter((option) => !tooLong.includes(option));
    return kept.length ? [{ key, options: kept }] : [];
  });
  return { fields, siblings, whose, leftovers: leftovers.map((text) => ({ text, hasNumber: hasLongNumber(text) })) };
}

const firstWords = (text: string) => text.split(/\r?\n/).map((line) => plain(line)).filter((line) => line && !headings.has(line)).slice(0, 1);
