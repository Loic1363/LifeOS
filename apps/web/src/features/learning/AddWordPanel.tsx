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
  useWording,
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
import styles from "./vocabulary.module.css";
import type { Wording } from "../../style";

export interface AddWordPanelProps {
  place: WordPlace;
  day?: CalendarDateText;
  debounceMilliseconds?: number;
  onClose: () => void;
}

type Meaning = "same" | "other";

const OWN_CHOICE = "own";

const PARTS_OF_SPEECH: readonly Sense["partOfSpeech"][] = [
  "noun",
  "verb",
  "adjective",
  "adverb",
  "pronoun",
  "preposition",
  "conjunction",
  "determiner",
  "interjection",
  "phrase",
  "other",
];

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
  { messages }: Wording,
): ReactElement {
  return (
    <span className={styles["definition"]}>
      <span className={styles["partOfSpeech"]}>
        {messages.entry.words.partsOfSpeech[partOfSpeech]}
      </span>
      {definition !== null && ` · ${definition}`}
    </span>
  );
}

function OfferedSense({ sense }: { sense: LookupSense }): ReactElement {
  const wording = useWording();
  const words = wording.messages.entry.words;
  return (
    <>
      <span
        className={styles["meaning"]}
        data-missing={sense.translation === null}
      >
        {sense.translation ?? words.noFrenchYet}
        {sense.translationOrigin === "machine" && (
          <span className={styles["origin"]}>{words.machineTranslation}</span>
        )}
      </span>
      {definitionLine(sense.partOfSpeech, sense.definition, wording)}
      {sense.example !== null && (
        <span className={styles["quote"]}>{words.quoted(sense.example)}</span>
      )}
    </>
  );
}

function StoredSense({ sense }: { sense: Sense }): ReactElement {
  const wording = useWording();
  const words = wording.messages.entry.words;
  return (
    <>
      <span className={styles["meaning"]}>
        {sense.translation ?? sense.ownNote ?? words.noFrenchYet}
      </span>
      {definitionLine(sense.partOfSpeech, sense.definition, wording)}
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
  const words = useWording().messages.entry.words;
  return (
    <div className={styles["fields"]}>
      {draft.source === "own" && (
        <div>
          <PillMenu
            label={words.partOfSpeech}
            value={draft.partOfSpeech}
            options={PARTS_OF_SPEECH.map((value) => ({
              value,
              label: words.partsOfSpeech[value],
            }))}
            onChange={(partOfSpeech) => {
              onChange({ ...draft, partOfSpeech });
            }}
          />
        </div>
      )}
      <TextField
        label={words.frenchTranslation}
        value={draft.translation}
        width="full"
        maxLength={SENSE_TRANSLATION_MAX_LENGTH}
        onChange={(translation) => {
          onChange({ ...draft, translation });
        }}
      />
      {draft.source === "own" && (
        <TextArea
          label={words.englishDefinition}
          value={draft.definition}
          maxLength={SENSE_DEFINITION_MAX_LENGTH}
          onChange={(definition) => {
            onChange({ ...draft, definition });
          }}
        />
      )}
      <TextArea
        label={words.ownNote}
        value={draft.ownNote}
        placeholder={words.ownNotePlaceholder}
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
  { messages }: Wording,
): string | null {
  const { baseForm, noEntry, noEntrySuggestion, quoted } = messages.entry.words;
  if (lookup === undefined) {
    return null;
  }
  if (!lookup.found) {
    return lookup.termTranslation === null
      ? noEntry(quoted(term))
      : noEntrySuggestion(quoted(term), quoted(lookup.termTranslation));
  }
  return isAnotherForm(lookup.term, lookup.headword)
    ? baseForm(quoted(lookup.headword), quoted(lookup.term))
    : null;
}

function Meanings({
  term,
  place,
  day,
  today,
  onSaved,
}: MeaningsProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.entry.words;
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
    const refused = pageProblem(place, page, wording);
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
            words.sightingFailed,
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
    const missing = draftProblem(draft, wording);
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
        words.wordFailed,
      )
      .then((saved) => {
        if (saved) {
          onSaved(existing?.term ?? headword);
        }
      });
  };

  const note = lookupNote(term, found, wording);
  const dictionaryDown =
    lookup.isError && isDictionaryUnavailable(lookup.error);
  const translationNote =
    found === undefined || found.translation === "complete"
      ? null
      : words.translationNotes[found.translation];
  const canSave = addsSighting ? chosen !== null : draft !== null;

  return (
    <>
      {existing !== null && (
        <fieldset className={styles["choices"]}>
          <legend className={styles["legend"]}>
            {words.alreadyKnown(words.quoted(existing.term))}
          </legend>
          <Choice
            name={`${groupName}-meaning`}
            value="same"
            chosen={meaning}
            onChoose={() => {
              switchMeaning("same");
            }}
          >
            <span className={styles["meaning"]}>{words.sameMeaning}</span>
            <span className={styles["definition"]}>
              {words.sameMeaningHint}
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
            <span className={styles["meaning"]}>{words.otherMeaning}</span>
            <span className={styles["definition"]}>
              {words.otherMeaningHint}
            </span>
          </Choice>
        </fieldset>
      )}
      {addsSighting ? (
        <fieldset className={styles["choices"]}>
          <legend className={styles["legend"]}>{words.yourMeanings}</legend>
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
              {words.lookingUp(words.quoted(term))}
            </p>
          )}
          {lookup.isError && (
            <p className={styles["notice"]} role="alert">
              <span className={styles["problem"]}>
                {dictionaryDown ? words.unreachable : words.lookupFailed}
              </span>
              <LinkButton
                onClick={() => {
                  void lookup.refetch();
                }}
              >
                {wording.messages.common.tryAgain}
              </LinkButton>
              <span>{words.writeYourself}</span>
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
                  ? words.meaning
                  : words.whichMeaning(words.quoted(headword))}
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
                <span className={styles["meaning"]}>{words.writeOwn}</span>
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
                {words.showAll(offered.length)}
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
                label={words.page}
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
                label={words.day}
                value={sightingDay}
                {...(today === undefined ? {} : { max: today })}
                onChange={setChosenDay}
              />
            )}
          </div>
          <TextArea
            label={place.kind === "book" ? words.lineRead : words.lineHeard}
            value={line}
            maxLength={SIGHTING_LINE_MAX_LENGTH}
            onChange={setLine}
          />
          <TextArea
            label={words.contextNote}
            value={contextNote}
            placeholder={words.contextPlaceholder}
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
              ? words.saveSighting
              : existing === null
                ? words.saveWord
                : words.saveMeaning}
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
  const { common, entry } = useWording().messages;
  const { words } = entry;
  const today = useDefaultDay().data?.date;
  const [term, setTerm] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const settled = useDebouncedValue(term.trim(), debounceMilliseconds);

  return (
    <SidePanel
      open
      label={words.title}
      closeLabel={words.closePanel}
      onClose={onClose}
      header={
        <div className={styles["heading"]}>
          <h2 className={styles["legend"]}>{words.title}</h2>
          <p className={styles["place"]} title={place.title}>
            {place.title}
          </p>
        </div>
      }
      footer={
        <>
          <span className={styles["note"]}>{words.savedOnItsOwn}</span>
          <Button onClick={onClose}>{common.done}</Button>
        </>
      }
    >
      <div className={styles["flow"]}>
        <TextField
          label={words.term}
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
            text={words.saved(words.quoted(saved))}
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
