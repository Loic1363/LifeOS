import {
  SENSE_DEFINITION_MAX_LENGTH,
  SENSE_EXAMPLE_MAX_LENGTH,
  SENSE_NOTE_MAX_LENGTH,
  SENSE_TRANSLATION_MAX_LENGTH,
  SIGHTING_LINE_MAX_LENGTH,
  SIGHTING_NOTE_MAX_LENGTH,
  type CalendarDateText,
  type Sense,
  type Sighting,
  type SightingPlace,
  type WordDetail,
} from "@lifeos/contracts";
import { Pen2Icon } from "@solar-icons/react/linear/pen-2";
import { PlayIcon } from "@solar-icons/react/linear/play";
import { TrashBinMinimalisticIcon } from "@solar-icons/react/linear/trash-bin-minimalistic";
import { useState, type ReactElement } from "react";
import {
  toLocalDate,
  useDefaultDay,
  useVocabularyActions,
  useWordDetail,
  type VocabularyActions,
} from "../../data";
import {
  formatDayMonthYear,
  formatTimesMet,
  englishWording,
} from "../../style";
import {
  Button,
  DateField,
  Icon,
  IconButton,
  LinkButton,
  PanelSection,
  PillMenu,
  SidePanel,
  StatusNote,
  TextArea,
  TextField,
} from "../../ui";
import { LoadFailure } from "../areas/LoadFailure";
import {
  draftOfSense,
  draftProblem,
  isPageText,
  pageProblem,
  senseUpdateOf,
  type SenseDraft,
} from "./add-word";
import learningStyles from "./learning.module.css";
import { PanelFooter } from "./PanelFooter";
import { playPronunciation } from "./pronunciation";
import {
  draftOfSighting,
  sightingUpdateOf,
  type SightingEditDraft,
} from "./sighting-edit";
import { useLearningAction, type LearningAction } from "./use-learning-action";
import {
  PART_OF_SPEECH_LABELS,
  PART_OF_SPEECH_OPTIONS,
  SENSE_SOURCE_LABELS,
  alsoMetLine,
  lastSenseRemovalQuestion,
  placeLabel,
  placeTitle,
  placesMet,
  quoted,
  senseRemovalQuestion,
  wordRemovalQuestion,
} from "./vocabulary-view";
import styles from "./vocabulary.module.css";

export interface WordPanelProps {
  wordId: number;
  onOpenPlace: (place: SightingPlace) => void;
  onClose: () => void;
}

export const PLAY_PRONUNCIATION = "Play the pronunciation";
export const WIKTIONARY_CREDIT = "Definitions from Wiktionary";
export const FREE_DICTIONARY_API_URL = "https://freedictionaryapi.com/";

interface LastSenseOwner {
  readonly id: number;
  readonly term: string;
}

interface SightingProps {
  sighting: Sighting;
  today: CalendarDateText | undefined;
  actions: VocabularyActions;
  action: LearningAction;
  onOpenPlace: (place: SightingPlace) => void;
}

interface SenseProps extends Omit<SightingProps, "sighting"> {
  sense: Sense;
  lastOfWord: LastSenseOwner | null;
  onWordRemoved: () => void;
}

function SightingEditor({
  sighting,
  today,
  actions,
  action,
  onDone,
}: Omit<SightingProps, "onOpenPlace"> & { onDone: () => void }): ReactElement {
  const [draft, setDraft] = useState<SightingEditDraft>(() =>
    draftOfSighting(sighting),
  );
  const [problem, setProblem] = useState<string | null>(null);
  const { place } = sighting;
  const change = (changed: Partial<SightingEditDraft>): void => {
    setProblem(null);
    setDraft({ ...draft, ...changed });
  };

  const save = (): void => {
    const refused = pageProblem(place, draft.page, englishWording);
    setProblem(refused);
    if (refused !== null) {
      return;
    }
    void action
      .run(
        () =>
          actions.updateSighting(
            sighting.id,
            sightingUpdateOf(sighting, draft),
          ),
        "The sighting couldn't be saved.",
      )
      .then((saved) => {
        if (saved) {
          onDone();
        }
      });
  };

  return (
    <li className={styles["sighting"]}>
      <div
        className={`${styles["fields"] ?? ""} ${styles["sightingEditor"] ?? ""}`}
        role="group"
        aria-label={`Sighting in ${placeLabel(place)}`}
      >
        <p className={styles["sightingWhere"]}>
          {place.kind === "book" ? place.title : placeTitle(place)}
        </p>
        <div className={styles["fieldRow"]}>
          {place.kind === "book" && (
            <TextField
              label="Page"
              value={draft.page}
              width="md"
              inputMode="numeric"
              onChange={(page) => {
                if (isPageText(page)) {
                  change({ page });
                }
              }}
            />
          )}
          <DateField
            label="Day"
            value={draft.day}
            {...(today === undefined ? {} : { max: today })}
            onChange={(day) => {
              change({ day });
            }}
          />
        </div>
        <TextArea
          label={
            place.kind === "book"
              ? "Line read (optional)"
              : "Line heard (optional)"
          }
          value={draft.line}
          maxLength={SIGHTING_LINE_MAX_LENGTH}
          onChange={(line) => {
            change({ line });
          }}
        />
        <TextArea
          label="Context note (optional)"
          value={draft.contextNote}
          maxLength={SIGHTING_NOTE_MAX_LENGTH}
          onChange={(contextNote) => {
            change({ contextNote });
          }}
        />
        {problem !== null && (
          <p className={styles["problem"]} role="alert">
            {problem}
          </p>
        )}
        <div className={styles["actions"]}>
          <Button variant="primary" disabled={action.pending} onClick={save}>
            Save sighting
          </Button>
          <Button onClick={onDone}>Cancel</Button>
        </div>
      </div>
    </li>
  );
}

function SightingRow({
  sighting,
  today,
  actions,
  action,
  onOpenPlace,
}: SightingProps): ReactElement {
  const [editing, setEditing] = useState(false);
  const day = formatDayMonthYear(toLocalDate(sighting.day));
  const where = placeTitle(sighting.place);
  const named = `the sighting in ${placeLabel(sighting.place)} on ${day}`;
  if (editing) {
    return (
      <SightingEditor
        sighting={sighting}
        today={today}
        actions={actions}
        action={action}
        onDone={() => {
          setEditing(false);
        }}
      />
    );
  }
  return (
    <li className={styles["sighting"]}>
      <div className={styles["sightingText"]}>
        <span className={styles["sightingWhere"]}>
          <button
            type="button"
            className={styles["placeLink"]}
            onClick={() => {
              onOpenPlace(sighting.place);
            }}
          >
            {where}
          </button>
          <span>{day}</span>
        </span>
        {sighting.line !== null && (
          <p className={styles["quote"]}>{quoted(sighting.line)}</p>
        )}
        {sighting.contextNote !== null && (
          <p className={styles["contextNote"]}>{sighting.contextNote}</p>
        )}
      </div>
      <span className={styles["sightingControls"]}>
        <IconButton
          icon={<Icon glyph={Pen2Icon} />}
          label={`Edit ${named}`}
          onClick={() => {
            action.reset();
            setEditing(true);
          }}
        />
        <IconButton
          icon={<Icon glyph={TrashBinMinimalisticIcon} />}
          label={`Delete ${named}`}
          disabled={action.pending}
          onClick={() => {
            void action.run(
              () => actions.removeSighting(sighting.id),
              "The sighting couldn't be deleted.",
            );
          }}
        />
      </span>
    </li>
  );
}

function SenseEditor({
  sense,
  actions,
  action,
  onDone,
}: Pick<SenseProps, "sense" | "actions" | "action"> & {
  onDone: () => void;
}): ReactElement {
  const [draft, setDraft] = useState<SenseDraft>(() => draftOfSense(sense));
  const [problem, setProblem] = useState<string | null>(null);
  const change = (changed: SenseDraft): void => {
    setProblem(null);
    setDraft(changed);
  };

  const save = (): void => {
    const missing = draftProblem(draft, englishWording);
    setProblem(missing);
    if (missing !== null) {
      return;
    }
    void action
      .run(
        () => actions.updateSense(sense.id, senseUpdateOf(draft)),
        "The meaning couldn't be saved.",
      )
      .then((saved) => {
        if (saved) {
          onDone();
        }
      });
  };

  return (
    <div className={styles["fields"]}>
      <div>
        <PillMenu
          label="Part of speech"
          value={draft.partOfSpeech}
          options={PART_OF_SPEECH_OPTIONS}
          onChange={(partOfSpeech) => {
            change({ ...draft, partOfSpeech });
          }}
        />
      </div>
      <TextField
        label="French translation"
        value={draft.translation}
        width="full"
        maxLength={SENSE_TRANSLATION_MAX_LENGTH}
        onChange={(translation) => {
          change({ ...draft, translation });
        }}
      />
      <TextArea
        label="English definition"
        value={draft.definition}
        maxLength={SENSE_DEFINITION_MAX_LENGTH}
        onChange={(definition) => {
          change({ ...draft, definition });
        }}
      />
      <TextField
        label="Example"
        value={draft.example}
        width="full"
        maxLength={SENSE_EXAMPLE_MAX_LENGTH}
        onChange={(example) => {
          change({ ...draft, example });
        }}
      />
      <TextArea
        label="Own note"
        value={draft.ownNote}
        maxLength={SENSE_NOTE_MAX_LENGTH}
        onChange={(ownNote) => {
          change({ ...draft, ownNote });
        }}
      />
      {problem !== null && (
        <p className={styles["problem"]} role="alert">
          {problem}
        </p>
      )}
      <div className={styles["actions"]}>
        <Button variant="primary" disabled={action.pending} onClick={save}>
          Save meaning
        </Button>
        <Button onClick={onDone}>Cancel</Button>
      </div>
    </div>
  );
}

function SenseSection({
  sense,
  lastOfWord,
  today,
  actions,
  action,
  onOpenPlace,
  onWordRemoved,
}: SenseProps): ReactElement {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const title = sense.translation ?? sense.ownNote ?? "Meaning";

  const remove = (): void => {
    const failure = "The meaning couldn't be removed.";
    if (lastOfWord === null) {
      void action
        .run(() => actions.removeSense(sense.id), failure)
        .then(() => {
          setConfirming(false);
        });
      return;
    }
    void action
      .run(() => actions.removeLastSense(lastOfWord.id, sense.id), failure)
      .then((removed) => {
        if (removed) {
          onWordRemoved();
        } else {
          setConfirming(false);
        }
      });
  };

  return (
    <PanelSection
      marker="learning"
      title={title}
      summary={`${PART_OF_SPEECH_LABELS[sense.partOfSpeech]} · ${SENSE_SOURCE_LABELS[sense.source]}`}
    >
      {editing ? (
        <SenseEditor
          sense={sense}
          actions={actions}
          action={action}
          onDone={() => {
            setEditing(false);
          }}
        />
      ) : (
        <div className={styles["sense"]}>
          {sense.definition !== null && (
            <p className={styles["definition"]}>{sense.definition}</p>
          )}
          {sense.example !== null && (
            <p className={styles["quote"]}>{quoted(sense.example)}</p>
          )}
          {sense.ownNote !== null && sense.translation !== null && (
            <p className={styles["contextNote"]}>{sense.ownNote}</p>
          )}
          {confirming ? (
            <div className={styles["confirm"]} role="alert">
              <span>
                {lastOfWord === null
                  ? senseRemovalQuestion(sense.sightings.length)
                  : lastSenseRemovalQuestion(lastOfWord.term)}
              </span>
              <span className={styles["actions"]}>
                <Button
                  onClick={() => {
                    setConfirming(false);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  disabled={action.pending}
                  onClick={remove}
                >
                  Remove
                </Button>
              </span>
            </div>
          ) : (
            <div className={styles["actions"]}>
              <LinkButton
                onClick={() => {
                  action.reset();
                  setEditing(true);
                }}
              >
                Edit meaning
              </LinkButton>
              <LinkButton
                onClick={() => {
                  setConfirming(true);
                }}
              >
                Remove meaning
              </LinkButton>
            </div>
          )}
          {sense.sightings.length === 0 ? (
            <p className={styles["note"]}>No sighting left for this meaning.</p>
          ) : (
            <ul className={styles["sightings"]}>
              {sense.sightings.map((sighting) => (
                <SightingRow
                  key={sighting.id}
                  sighting={sighting}
                  today={today}
                  actions={actions}
                  action={action}
                  onOpenPlace={onOpenPlace}
                />
              ))}
            </ul>
          )}
        </div>
      )}
    </PanelSection>
  );
}

function metLine(word: WordDetail): string {
  const [latest] = placesMet(word);
  const times = formatTimesMet(word.sightingCount);
  return latest === undefined
    ? times
    : `${times} · last in ${placeLabel(latest)}`;
}

interface ContentProps {
  word: WordDetail;
  today: CalendarDateText | undefined;
  actions: VocabularyActions;
  action: LearningAction;
  onOpenPlace: (place: SightingPlace) => void;
  onWordRemoved: () => void;
}

function WordContent({
  word,
  today,
  actions,
  action,
  onOpenPlace,
  onWordRemoved,
}: ContentProps): ReactElement {
  const alsoMet = alsoMetLine(word);
  const { audioUrl } = word;
  return (
    <div className={learningStyles["cards"]}>
      <div className={styles["identity"]}>
        <div className={styles["headword"]}>
          <p className={styles["term"]}>{word.term}</p>
          {word.phonetic !== null && (
            <span className={styles["headwordPhonetic"]}>{word.phonetic}</span>
          )}
          {audioUrl !== null && (
            <IconButton
              icon={<Icon glyph={PlayIcon} />}
              label={PLAY_PRONUNCIATION}
              onClick={() => {
                playPronunciation(audioUrl);
              }}
            />
          )}
        </div>
        <p className={styles["identityLine"]}>{metLine(word)}</p>
        {alsoMet !== null && (
          <p className={styles["identityLine"]}>{alsoMet}</p>
        )}
      </div>
      {word.senses.map((sense) => (
        <SenseSection
          key={sense.id}
          sense={sense}
          lastOfWord={word.senses.length === 1 ? word : null}
          today={today}
          actions={actions}
          action={action}
          onOpenPlace={onOpenPlace}
          onWordRemoved={onWordRemoved}
        />
      ))}
      {word.sourceUrl !== null && (
        <p className={learningStyles["credit"]}>
          <span>
            {WIKTIONARY_CREDIT}:{" "}
            <a
              className={learningStyles["creditLink"]}
              href={word.sourceUrl}
              target="_blank"
              rel="noreferrer"
            >
              {word.term}
            </a>
            , through{" "}
            <a
              className={learningStyles["creditLink"]}
              href={FREE_DICTIONARY_API_URL}
              target="_blank"
              rel="noreferrer"
            >
              FreeDictionaryAPI.com
            </a>
          </span>
        </p>
      )}
    </div>
  );
}

export function WordPanel({
  wordId,
  onOpenPlace,
  onClose,
}: WordPanelProps): ReactElement {
  const detail = useWordDetail(wordId);
  const actions = useVocabularyActions();
  const action = useLearningAction();
  const today = useDefaultDay().data?.date;
  const [confirming, setConfirming] = useState(false);
  const word = detail.data;
  const term = word?.term ?? "Word";

  const remove = (): void => {
    void action
      .run(() => actions.removeWord(wordId), "The word couldn't be removed.")
      .then((removed) => {
        if (removed) {
          onClose();
        } else {
          setConfirming(false);
        }
      });
  };

  return (
    <SidePanel
      open
      label={term}
      closeLabel="Close the word panel"
      onClose={onClose}
      header={
        <>
          <h2 className={learningStyles["panelTitle"]}>{term}</h2>
          <span className={learningStyles["panelStatus"]}>
            {action.error !== null && (
              <StatusNote tone="error" text={action.error} indicator="dot" />
            )}
            {action.error === null && action.pending && (
              <StatusNote tone="progress" text="Saving" indicator="dot" />
            )}
          </span>
        </>
      }
      footer={
        <PanelFooter
          removeLabel="Remove word"
          question={word === undefined ? "" : wordRemovalQuestion(word)}
          confirming={confirming}
          busy={action.pending}
          onAskRemoval={() => {
            setConfirming(true);
          }}
          onCancelRemoval={() => {
            setConfirming(false);
          }}
          onRemove={remove}
          onDone={onClose}
        />
      }
    >
      <LoadFailure queries={[detail]} message="Couldn't load the word" />
      {word !== undefined && (
        <WordContent
          word={word}
          today={today}
          actions={actions}
          action={action}
          onOpenPlace={onOpenPlace}
          onWordRemoved={onClose}
        />
      )}
    </SidePanel>
  );
}
