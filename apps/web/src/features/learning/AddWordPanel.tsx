import {
  SENSE_DEFINITION_MAX_LENGTH,
  SENSE_NOTE_MAX_LENGTH,
  SENSE_TRANSLATION_MAX_LENGTH,
  SIGHTING_LINE_MAX_LENGTH,
  SIGHTING_NOTE_MAX_LENGTH,
  VOCABULARY_TERM_MAX_LENGTH,
  type CalendarDateText,
  type LookupSense,
  type Sense,
  type VocabularyLookupResponse,
  type WordDetail,
} from "@lifeos/contracts";
import { useId, useState, type ReactElement } from "react";
import {
  isDictionaryUnavailable,
  useDefaultDay,
  useVocabularyActions,
  useWordLookup,
  useWordMatch,
} from "../../data";
import {
  Button,
  DateField,
  LinkButton,
  PillMenu,
  SidePanel,
  StatusNote,
  TextArea,
  TextField,
} from "../../ui";
import {
  DICTIONARY_PREVIEW_LENGTH,
  draftOfLookupSense,
  draftProblem,
  isAnotherForm,
  isPageText,
  ownDraftFor,
  pageProblem,
  senseInputOf,
  sensesNotStored,
  sightingInputOf,
  type SenseDraft,
  type WordPlace,
} from "./add-word";
import { useDebouncedValue } from "./use-debounced-value";
import { useLearningAction } from "./use-learning-action";
import {
  PART_OF_SPEECH_LABELS,
  PART_OF_SPEECH_OPTIONS,
  TRANSLATION_NOTES,
  quoted,
} from "./vocabulary-view";
import styles from "./vocabulary.module.css";

export interface AddWordPanelProps {
  place: WordPlace;
  day?: CalendarDateText;
  debounceMilliseconds?: number;
  onClose: () => void;
}

export const ADD_WORD_TITLE = "Add a word";
export const TERM_FIELD = "Word or expression";
export const DICTIONARY_UNREACHABLE = "The dictionary can't be reached.";
export const WRITE_OWN = "Write my own meaning";
export const SAME_MEANING = "Same meaning";
export const OTHER_MEANING = "Other meaning";
export const MACHINE_TRANSLATION = "machine translation";
export const NO_FRENCH_YET = "No French yet";

type Meaning = "same" | "other";

const OWN_CHOICE = "own";

function existingChoice(senseId: number): string {
  return `existing:${String(senseId)}`;
}

function dictionaryChoice(index: number): string {
  return `dictionary:${String(index)}`;
}

interface ChoiceProps {
  name: string;
  value: string;
  chosen: string | null;
  onChoose: (value: string) => void;
  children: ReactElement | ReactElement[];
}

function Choice({
  name,
  value,
  chosen,
  onChoose,
  children,
}: ChoiceProps): ReactElement {
  return (
    <label className={styles["choice"]}>
      <input
        className={styles["choiceInput"]}
        type="radio"
        name={name}
        value={value}
        checked={chosen === value}
        onChange={() => {
          onChoose(value);
        }}
      />
      <span className={styles["choiceText"]}>{children}</span>
    </label>
  );
}

function definitionLine(
  partOfSpeech: Sense["partOfSpeech"],
  definition: string | null,
): ReactElement {
  return (
    <span className={styles["definition"]}>
      <span className={styles["partOfSpeech"]}>
        {PART_OF_SPEECH_LABELS[partOfSpeech]}
      </span>
      {definition !== null && ` · ${definition}`}
    </span>
  );
}

function OfferedSense({ sense }: { sense: LookupSense }): ReactElement {
  return (
    <>
      <span
        className={styles["meaning"]}
        data-missing={sense.translation === null}
      >
        {sense.translation ?? NO_FRENCH_YET}
        {sense.translationOrigin === "machine" && (
          <span className={styles["origin"]}>{MACHINE_TRANSLATION}</span>
        )}
      </span>
      {definitionLine(sense.partOfSpeech, sense.definition)}
      {sense.example !== null && (
        <span className={styles["quote"]}>{quoted(sense.example)}</span>
      )}
    </>
  );
}

function StoredSense({ sense }: { sense: Sense }): ReactElement {
  return (
    <>
      <span className={styles["meaning"]}>
        {sense.translation ?? sense.ownNote ?? NO_FRENCH_YET}
      </span>
      {definitionLine(sense.partOfSpeech, sense.definition)}
      {sense.translation !== null && sense.ownNote !== null && (
        <span className={styles["definition"]}>{sense.ownNote}</span>
      )}
    </>
  );
}

interface DraftFieldsProps {
  draft: SenseDraft;
  onChange: (draft: SenseDraft) => void;
}

function DraftFields({ draft, onChange }: DraftFieldsProps): ReactElement {
  return (
    <div className={styles["fields"]}>
      {draft.source === "own" && (
        <div>
          <PillMenu
            label="Part of speech"
            value={draft.partOfSpeech}
            options={PART_OF_SPEECH_OPTIONS}
            onChange={(partOfSpeech) => {
              onChange({ ...draft, partOfSpeech });
            }}
          />
        </div>
      )}
      <TextField
        label="French translation"
        value={draft.translation}
        width="full"
        maxLength={SENSE_TRANSLATION_MAX_LENGTH}
        onChange={(translation) => {
          onChange({ ...draft, translation });
        }}
      />
      {draft.source === "own" && (
        <TextArea
          label="English definition (optional)"
          value={draft.definition}
          maxLength={SENSE_DEFINITION_MAX_LENGTH}
          onChange={(definition) => {
            onChange({ ...draft, definition });
          }}
        />
      )}
      <TextArea
        label="Own note (optional)"
        value={draft.ownNote}
        placeholder="When the dictionary meaning is not quite right"
        maxLength={SENSE_NOTE_MAX_LENGTH}
        onChange={(ownNote) => {
          onChange({ ...draft, ownNote });
        }}
      />
    </div>
  );
}

interface MeaningsProps {
  term: string;
  place: WordPlace;
  day: CalendarDateText | undefined;
  today: CalendarDateText | undefined;
  onSaved: (term: string) => void;
}

function lookupNote(
  term: string,
  lookup: VocabularyLookupResponse | undefined,
): string | null {
  if (lookup === undefined) {
    return null;
  }
  if (!lookup.found) {
    return lookup.termTranslation === null
      ? `No dictionary entry for ${quoted(term)}. Write the meaning yourself.`
      : `No dictionary entry for ${quoted(term)}. Machine translation suggests ${quoted(lookup.termTranslation)}.`;
  }
  return isAnotherForm(lookup.term, lookup.headword)
    ? `Showing ${quoted(lookup.headword)}, the base form of ${quoted(lookup.term)}.`
    : null;
}

function Meanings({
  term,
  place,
  day,
  today,
  onSaved,
}: MeaningsProps): ReactElement {
  const groupName = useId();
  const lookup = useWordLookup(term);
  const found = lookup.data;
  const headword = found?.found === true ? found.headword : term;
  const typedMatch = useWordMatch(term);
  const headwordMatch = useWordMatch(
    isAnotherForm(term, headword) ? headword : "",
  );
  const existing: WordDetail | null =
    typedMatch.data?.word ?? headwordMatch.data?.word ?? null;
  const actions = useVocabularyActions();
  const action = useLearningAction();
  const [meaning, setMeaning] = useState<Meaning>("same");
  const [chosen, setChosen] = useState<string | null>(null);
  const [draft, setDraft] = useState<SenseDraft | null>(null);
  const [showsAll, setShowsAll] = useState(false);
  const [page, setPage] = useState("");
  const [chosenDay, setChosenDay] = useState<CalendarDateText | undefined>(day);
  const [line, setLine] = useState("");
  const [contextNote, setContextNote] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  const offered = sensesNotStored(found?.senses ?? [], existing);
  const shown = showsAll
    ? offered
    : offered.slice(0, DICTIONARY_PREVIEW_LENGTH);
  const addsSighting = existing !== null && meaning === "same";
  const sightingDay = chosenDay ?? today;

  const choose = (value: string): void => {
    setProblem(null);
    action.reset();
    setChosen(value);
    if (value === OWN_CHOICE) {
      setDraft(ownDraftFor(headword, found?.termTranslation ?? null));
      return;
    }
    const offeredSense = offered.find(
      (_sense, index) => dictionaryChoice(index) === value,
    );
    setDraft(
      offeredSense === undefined ? null : draftOfLookupSense(offeredSense),
    );
  };

  const switchMeaning = (next: Meaning): void => {
    setMeaning(next);
    setChosen(null);
    setDraft(null);
    setProblem(null);
  };

  const sighting = () =>
    sightingInputOf(place, { page, day: sightingDay, line, contextNote });

  const save = (): void => {
    const refused = pageProblem(place, page);
    if (refused !== null) {
      setProblem(refused);
      return;
    }
    if (addsSighting) {
      const sense = existing.senses.find(
        (candidate) => existingChoice(candidate.id) === chosen,
      );
      if (sense !== undefined) {
        void action
          .run(
            () => actions.addSighting(sense.id, sighting()),
            "The sighting couldn't be saved.",
          )
          .then((saved) => {
            if (saved) {
              onSaved(existing.term);
            }
          });
      }
      return;
    }
    if (draft === null) {
      return;
    }
    const missing = draftProblem(draft);
    if (missing !== null) {
      setProblem(missing);
      return;
    }
    const input = { sense: senseInputOf(draft), sighting: sighting() };
    void action
      .run(
        () =>
          existing === null
            ? actions.addWord({
                term: headword,
                phonetic: found?.phonetic ?? null,
                pronunciationSource: found?.pronunciationSource ?? null,
                sourceUrl: found?.sourceUrl ?? null,
                ...input,
              })
            : actions.addSense(existing.id, input),
        "The word couldn't be saved.",
      )
      .then((saved) => {
        if (saved) {
          onSaved(existing?.term ?? headword);
        }
      });
  };

  const note = lookupNote(term, found);
  const dictionaryDown =
    lookup.isError && isDictionaryUnavailable(lookup.error);
  const translationNote =
    found === undefined || found.translation === "complete"
      ? null
      : TRANSLATION_NOTES[found.translation];
  const canSave = addsSighting ? chosen !== null : draft !== null;

  return (
    <>
      {existing !== null && (
        <fieldset className={styles["choices"]}>
          <legend className={styles["legend"]}>
            {quoted(existing.term)} is already in your vocabulary
          </legend>
          <Choice
            name={`${groupName}-meaning`}
            value="same"
            chosen={meaning}
            onChoose={() => {
              switchMeaning("same");
            }}
          >
            <span className={styles["meaning"]}>{SAME_MEANING}</span>
            <span className={styles["definition"]}>
              Pick the meaning below and add where you met it again
            </span>
          </Choice>
          <Choice
            name={`${groupName}-meaning`}
            value="other"
            chosen={meaning}
            onChoose={() => {
              switchMeaning("other");
            }}
          >
            <span className={styles["meaning"]}>{OTHER_MEANING}</span>
            <span className={styles["definition"]}>
              Add a new meaning, from the dictionary or by hand
            </span>
          </Choice>
        </fieldset>
      )}
      {addsSighting ? (
        <fieldset className={styles["choices"]}>
          <legend className={styles["legend"]}>Your meanings</legend>
          {existing.senses.map((sense) => (
            <Choice
              key={sense.id}
              name={`${groupName}-sense`}
              value={existingChoice(sense.id)}
              chosen={chosen}
              onChoose={choose}
            >
              <StoredSense sense={sense} />
            </Choice>
          ))}
        </fieldset>
      ) : (
        <>
          {lookup.isPending && lookup.fetchStatus !== "idle" && (
            <p className={styles["note"]} role="status">
              Looking up {quoted(term)}…
            </p>
          )}
          {lookup.isError && (
            <p className={styles["notice"]} role="alert">
              <span className={styles["problem"]}>
                {dictionaryDown ? DICTIONARY_UNREACHABLE : "The lookup failed."}
              </span>
              <LinkButton
                onClick={() => {
                  void lookup.refetch();
                }}
              >
                Try again
              </LinkButton>
              <span>You can still write the meaning yourself.</span>
            </p>
          )}
          {note !== null && <p className={styles["note"]}>{note}</p>}
          {translationNote !== null && (
            <p className={styles["note"]} role="status">
              {translationNote}
            </p>
          )}
          {(found !== undefined || lookup.isError) && (
            <fieldset className={styles["choices"]}>
              <legend className={styles["legend"]}>
                {offered.length === 0
                  ? "Meaning"
                  : `Which meaning of ${quoted(headword)}?`}
              </legend>
              {shown.map((sense, index) => (
                <Choice
                  key={sense.definition}
                  name={`${groupName}-sense`}
                  value={dictionaryChoice(index)}
                  chosen={chosen}
                  onChoose={choose}
                >
                  <OfferedSense sense={sense} />
                </Choice>
              ))}
              <Choice
                name={`${groupName}-sense`}
                value={OWN_CHOICE}
                chosen={chosen}
                onChoose={choose}
              >
                <span className={styles["meaning"]}>{WRITE_OWN}</span>
              </Choice>
            </fieldset>
          )}
          {!showsAll && offered.length > shown.length && (
            <div>
              <LinkButton
                onClick={() => {
                  setShowsAll(true);
                }}
              >
                Show all {offered.length} meanings
              </LinkButton>
            </div>
          )}
          {draft !== null && (
            <DraftFields
              draft={draft}
              onChange={(changed) => {
                setProblem(null);
                setDraft(changed);
              }}
            />
          )}
        </>
      )}
      {canSave && (
        <div className={styles["fields"]}>
          <div className={styles["fieldRow"]}>
            {place.kind === "book" && (
              <TextField
                label="Page"
                value={page}
                width="md"
                inputMode="numeric"
                onChange={(text) => {
                  if (isPageText(text)) {
                    setProblem(null);
                    setPage(text);
                  }
                }}
              />
            )}
            {sightingDay !== undefined && (
              <DateField
                label="Day"
                value={sightingDay}
                {...(today === undefined ? {} : { max: today })}
                onChange={setChosenDay}
              />
            )}
          </div>
          <TextArea
            label={
              place.kind === "book"
                ? "Line read (optional)"
                : "Line heard (optional)"
            }
            value={line}
            maxLength={SIGHTING_LINE_MAX_LENGTH}
            onChange={setLine}
          />
          <TextArea
            label="Context note (optional)"
            value={contextNote}
            placeholder="What it meant in that scene"
            maxLength={SIGHTING_NOTE_MAX_LENGTH}
            onChange={setContextNote}
          />
        </div>
      )}
      {(problem ?? action.error) !== null && (
        <p className={styles["problem"]} role="alert">
          {problem ?? action.error}
        </p>
      )}
      {canSave && (
        <div className={styles["actions"]}>
          <Button variant="primary" disabled={action.pending} onClick={save}>
            {addsSighting
              ? "Save sighting"
              : existing === null
                ? "Save word"
                : "Save meaning"}
          </Button>
        </div>
      )}
    </>
  );
}

export function AddWordPanel({
  place,
  day,
  debounceMilliseconds,
  onClose,
}: AddWordPanelProps): ReactElement {
  const today = useDefaultDay().data?.date;
  const [term, setTerm] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const settled = useDebouncedValue(term.trim(), debounceMilliseconds);

  return (
    <SidePanel
      open
      label={ADD_WORD_TITLE}
      closeLabel="Close the word panel"
      onClose={onClose}
      header={
        <div className={styles["heading"]}>
          <h2 className={styles["legend"]}>{ADD_WORD_TITLE}</h2>
          <p className={styles["place"]} title={place.title}>
            {place.title}
          </p>
        </div>
      }
      footer={
        <>
          <span className={styles["note"]}>Each word is saved on its own</span>
          <Button onClick={onClose}>Done</Button>
        </>
      }
    >
      <div className={styles["flow"]}>
        <TextField
          label={TERM_FIELD}
          value={term}
          width="full"
          scale="display"
          placeholder="work out"
          maxLength={VOCABULARY_TERM_MAX_LENGTH}
          autoFocus
          onChange={(text) => {
            setSaved(null);
            setTerm(text);
          }}
        />
        {saved !== null && term === "" && (
          <StatusNote
            tone="success"
            text={`Saved ${quoted(saved)}. Type the next word, or close.`}
            indicator="dot"
          />
        )}
        {settled !== "" && settled === term.trim() && (
          <Meanings
            key={settled}
            term={settled}
            place={place}
            day={day}
            today={today}
            onSaved={(savedTerm) => {
              setSaved(savedTerm);
              setTerm("");
            }}
          />
        )}
      </div>
    </SidePanel>
  );
}
