import { FormEvent, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FormBar } from "../../components/FormBar";
import type { TextKey, Translate } from "../../i18n/text";
import { useText } from "../../i18n/useText";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { applyReading, getSavedValue, hasSiblings, joinOtherDetails, OTHER_DETAILS_MAX_CHARS } from "../../utils/applyReading";
import { describeSiblings, formatLongDate } from "../../utils/formHelpers";
import { MAX_PASTE_CHARS, readBiodata, type ReadKey, type Reading } from "../../utils/readBiodata";

const names: Record<ReadKey, TextKey> = {
  fullName: "Full Name", dob: "Date of Birth", birthTime: "Birth Time", birthPlace: "Birth Place", height: "Height", maritalStatus: "Marital status",
  religion: "Religion", caste: "Caste", education: "Education", degree: "Degree and college", profession: "Profession", income: "Income",
  fatherName: "Father's Name", fatherOccupation: "Father's Occupation", motherName: "Mother's Name", motherOccupation: "Mother's Occupation",
  familyType: "Family Type", location: "Location / City", gotra: "Gotra", motherGotra: "Mother's gotra", dadiGotra: "Dadi's gotra", naniGotra: "Nani's gotra",
  marsDosha: "Mars Dosha", lookingFor: "Looking for", phone: "Phone Number", secondPhone: "Second phone number", email: "Email", address: "Residential address"
};
const answers: ReadKey[] = ["religion", "maritalStatus", "education", "familyType", "marsDosha", "income"];

function show(key: ReadKey, value: string, t: Translate): string {
  if (key === "dob") return formatLongDate(value, t);
  if (key === "birthTime") {
    const [hour, minute] = value.split(":").map(Number);
    const time = `${hour % 12 || 12}:${String(minute).padStart(2, "0")}`;
    if (hour < 4 || hour >= 20) return t("{time} at night", { time });
    if (hour < 12) return t("{time} in the morning", { time });
    return t(hour < 16 ? "{time} in the afternoon" : "{time} in the evening", { time });
  }
  return answers.includes(key) ? t.answer(value) : value;
}

/** Reads a biodata the family already has. The pasted text lives only on this page: it is never saved or sent. */
export function PasteBiodata() {
  const t = useText();
  const [text, setText] = useState("");
  const [reading, setReading] = useState<Reading | null>(null);

  return (
    <section className="page-shell page-shell--narrow page-shell--steps">
      {reading ? (
        <Review reading={reading} onBack={() => setReading(null)} />
      ) : (
        <PasteForm text={text} onChange={setText} onRead={() => { setReading(readBiodata(text)); window.scrollTo(0, 0); }} t={t} />
      )}
    </section>
  );
}

function PasteForm({ text, onChange, onRead, t }: { text: string; onChange: (text: string) => void; onRead: () => void; t: Translate }) {
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/biodata/personal";
  return (
    <form
      className="form-panel"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        if (text.trim()) onRead();
      }}
    >
      <div className="section-heading">
        <h1>{t("Paste your WhatsApp biodata")}</h1>
        <p className="muted-text">{t("In WhatsApp, press and hold the biodata message and copy it. Then press and hold in the box below and paste.")}</p>
      </div>
      <label className="form-field" htmlFor="pasted-biodata">
        <span className="form-label">{t("Your biodata")}</span>
        {/* Some browsers send text away to check its spelling, so that is off. */}
        <textarea
          id="pasted-biodata"
          rows={12}
          value={text}
          maxLength={MAX_PASTE_CHARS}
          spellCheck={false}
          autoComplete="off"
          autoCorrect="off"
          onChange={(event) => onChange(event.target.value)}
        />
        <span className="field-helper">{t("It is read on this phone or computer. We never get the text, only the details you choose to use.")}</span>
      </label>
      <FormBar onBack={() => navigate(from)}>
        <button className="button button--secondary" type="button" onClick={() => navigate(from)}>{t("Fill it in")}</button>
        <button className="button button--primary" type="submit" disabled={!text.trim()}>{t("Read it")}</button>
      </FormBar>
    </form>
  );
}

const KEEP = "keep";
/** "use:0" picks the first meaning. Undefined is a question without an answer yet. */
type Choice = string | undefined;

type ChoiceRowProps = { name: string; legend: string; note?: string; value: Choice; options: Array<{ value: string; label: string }>; onChange: (value: string) => void };

function ChoiceRow({ name, legend, note, value, options, onChange }: ChoiceRowProps) {
  return (
    <fieldset className="share-amount paste-question">
      <legend>{legend}</legend>
      {note ? <p className="field-helper">{note}</p> : null}
      {options.map((option) => (
        <label key={option.value} className={value === option.value ? "share-amount__option share-amount__option--active" : "share-amount__option"}>
          <input type="radio" name={name} checked={value === option.value} onChange={() => onChange(option.value)} />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}

function CheckRow({ label, value, checked, onChange }: { label: string; value: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="paste-found">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>
        <span className="paste-found__label">{label}</span>
        <strong>{value}</strong>
      </span>
    </label>
  );
}

function Review({ reading, onBack }: { reading: Reading; onBack: () => void }) {
  const t = useText();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const bioData = useAppSelector((state) => state.bioData);
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [added, setAdded] = useState<number[]>([]);
  const choose = (name: string, value: string) => setChoices((current) => ({ ...current, [name]: value }));

  const rows = useMemo(
    () =>
      reading.fields.flatMap(({ key, options }) => {
        const saved = getSavedValue(bioData, key);
        const isSame = options.length === 1 && options[0].toLowerCase() === saved.toLowerCase();
        return isSame ? [] : [{ key, options, saved, isQuestion: Boolean(saved) || options.length > 1 }];
      }),
    [reading, bioData]
  );
  const savedSiblings = hasSiblings(bioData);
  const siblingText = describeSiblings(reading.siblings.map((sibling, index) => ({ ...sibling, id: String(index) })), t);
  const saysSameSiblings = savedSiblings && siblingText === describeSiblings(bioData.family.siblings, t);
  const showsSiblings = reading.siblings.length > 0 && !saysSameSiblings;
  const otherDetails = bioData.personalDetails.otherDetails ?? "";
  const leftovers = reading.leftovers.filter(({ text }) => !otherDetails.split("\n").some((line) => line.trim() === text));

  /** Clear details are ticked. Something already filled in stays unless the family says otherwise. */
  const choiceFor = (name: string, saved: boolean, isQuestion: boolean): Choice => choices[name] ?? (saved ? KEEP : isQuestion ? undefined : "use:0");

  const chosenLines = leftovers.filter((_, index) => added.includes(index)).map(({ text }) => text);
  const fits = (lines: string[]) => joinOtherDetails(otherDetails, lines).length <= OTHER_DETAILS_MAX_CHARS;
  const canAdd = leftovers.map(({ hasNumber }, index) => ({ hasNumber, index })).filter(({ hasNumber, index }) => !hasNumber && !added.includes(index));
  const allLines = leftovers.filter((item, index) => !item.hasNumber || added.includes(index)).map(({ text }) => text);

  const unanswered =
    rows.filter(({ key, saved, isQuestion }) => choiceFor(key, Boolean(saved), isQuestion) === undefined).length +
    reading.whose.filter((_, index) => choices[`whose-${index}`] === undefined).length;
  const isEmpty = !rows.length && !showsSiblings && !reading.whose.length;

  const save = (event: FormEvent) => {
    event.preventDefault();
    const values: Partial<Record<ReadKey, string>> = {};
    rows.forEach(({ key, options, saved, isQuestion }) => {
      const choice = choiceFor(key, Boolean(saved), isQuestion);
      if (choice?.startsWith("use:")) values[key] = options[Number(choice.slice(4))];
    });
    reading.whose.forEach(({ value, targets }, index) => {
      const choice = choices[`whose-${index}`];
      if (choice?.startsWith("use:")) values[targets[Number(choice.slice(4))]] = value;
    });
    const usesSiblings = showsSiblings && choiceFor("siblings", savedSiblings, savedSiblings) === "use:0";
    applyReading(dispatch, bioData, { values, siblings: usesSiblings ? reading.siblings : null, otherLines: chosenLines });
    navigate("/biodata/personal", { state: { pasted: true } });
  };

  const clear = rows.filter(({ isQuestion }) => !isQuestion);
  const questions = rows.filter(({ isQuestion }) => isQuestion);

  return (
    <form className="form-panel paste-review" onSubmit={save}>
      <div className="section-heading">
        <h1>{t("Check what we found")}</h1>
        <p className="muted-text">
          {isEmpty ? t("We found no new details in this text.") : t("Nothing is filled in yet. Take the tick off anything that is wrong. You can change every detail later.")}
        </p>
      </div>

      {questions.length || reading.whose.length || (showsSiblings && savedSiblings) ? (
        <section aria-labelledby="paste-questions">
          <h2 id="paste-questions">{t("Please choose")}</h2>
          {questions.map(({ key, options, saved }) => (
            <ChoiceRow
              key={key}
              name={key}
              legend={t(names[key])}
              note={saved ? t("Your biodata already has this.") : t("This could mean more than one thing.")}
              value={choiceFor(key, Boolean(saved), true)}
              options={[
                ...(saved ? [{ value: KEEP, label: t("Keep: {value}", { value: show(key, saved, t) }) }] : []),
                ...options
                  .map((option, index) => ({ option, value: `use:${index}` }))
                  .filter(({ option }) => option.toLowerCase() !== saved.toLowerCase())
                  .map(({ option, value }) => ({ value, label: saved ? t("Use: {value}", { value: show(key, option, t) }) : show(key, option, t) })),
                ...(saved ? [] : [{ value: "none", label: t("Leave it empty") }])
              ]}
              onChange={(value) => choose(key, value)}
            />
          ))}
          {showsSiblings && savedSiblings ? (
            <ChoiceRow
              name="siblings"
              legend={t("Siblings")}
              note={t("Your biodata already has this.")}
              value={choiceFor("siblings", true, true)}
              options={[
                { value: KEEP, label: t("Keep: {value}", { value: describeSiblings(bioData.family.siblings, t) }) },
                { value: "use:0", label: t("Use: {value}", { value: siblingText }) }
              ]}
              onChange={(value) => choose("siblings", value)}
            />
          ) : null}
          {reading.whose.map(({ value, targets }, index) => (
            <ChoiceRow
              key={`${value}-${index}`}
              name={`whose-${index}`}
              legend={t("What is “{text}”?", { text: value })}
              value={choices[`whose-${index}`]}
              options={[
                ...targets.map((target, place) => {
                  const saved = getSavedValue(bioData, target) || (rows.find(({ key }) => key === target)?.options[0] ?? "");
                  const label = t(names[target]);
                  return { value: `use:${place}`, label: saved ? t("{detail}, instead of {value}", { detail: label, value: saved }) : label };
                }),
                { value: "none", label: t("Something else. Leave it out.") }
              ]}
              onChange={(choice) => choose(`whose-${index}`, choice)}
            />
          ))}
        </section>
      ) : null}

      {clear.length || (showsSiblings && !savedSiblings) ? (
        <section aria-labelledby="paste-clear">
          <h2 id="paste-clear">{t("Found")}</h2>
          {clear.map(({ key, options }) => (
            <CheckRow
              key={key}
              label={t(names[key])}
              value={show(key, options[0], t)}
              checked={choiceFor(key, false, false) === "use:0"}
              onChange={(checked) => choose(key, checked ? "use:0" : "none")}
            />
          ))}
          {showsSiblings && !savedSiblings ? (
            <CheckRow
              label={t("Siblings")}
              value={siblingText}
              checked={choiceFor("siblings", false, false) === "use:0"}
              onChange={(checked) => choose("siblings", checked ? "use:0" : "none")}
            />
          ) : null}
        </section>
      ) : null}

      {leftovers.length ? (
        <section aria-labelledby="paste-leftovers">
          <h2 id="paste-leftovers">{t("Lines we could not place")}</h2>
          <p className="field-helper">{t("Everyone who gets your biodata sees “Other details”.")}</p>
          <ul className="paste-leftovers">
            {leftovers.map(({ text, hasNumber }, index) => (
              <li key={`${text}-${index}`}>
                <span>{text}</span>
                {hasNumber ? (
                  <span className="field-helper">{t("This has a long number, so it cannot go in “Other details”.")}</span>
                ) : added.includes(index) ? (
                  <button className="text-button" type="button" onClick={() => setAdded(added.filter((item) => item !== index))}>
                    {t("Added. Take it out")}
                  </button>
                ) : (
                  <button className="text-button" type="button" disabled={!fits([...chosenLines, text])} onClick={() => setAdded([...added, index])}>
                    {t("Add to “Other details”")}
                  </button>
                )}
              </li>
            ))}
          </ul>
          {canAdd.length > 1 && fits(allLines) ? (
            <button className="button button--secondary" type="button" onClick={() => setAdded([...added, ...canAdd.map(({ index }) => index)])}>
              {t("Add all to “Other details”")}
            </button>
          ) : canAdd.some(({ index }) => !fits([...chosenLines, leftovers[index].text])) ? (
            <p className="field-helper">{t("“Other details” has no room for more lines.")}</p>
          ) : null}
        </section>
      ) : null}

      {unanswered ? (
        <p className="field-helper" role="status">{t("Questions without an answer: {count}. Those details stay empty.", { count: unanswered })}</p>
      ) : null}

      <FormBar onBack={onBack}>
        <button className="button button--primary" type="submit" disabled={isEmpty && !chosenLines.length}>
          {t("Use these details")}
        </button>
      </FormBar>
    </form>
  );
}
