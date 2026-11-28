import {
  MEMO_MAX_LENGTH,
  SCORE_MAX,
  SCORE_MIN,
  type CalendarDateText,
  type GymWorkout,
} from "@lifeos/contracts";
import { AltArrowLeftIcon } from "@solar-icons/react/linear/alt-arrow-left";
import { AltArrowRightIcon } from "@solar-icons/react/linear/alt-arrow-right";
import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { toLocalDate, usePeople, type EarlierWeight } from "../../data";
import { SaveStatusNote } from "../autosave/SaveStatusNote";
import { formatDate } from "../../style";
import {
  Button,
  Icon,
  IconButton,
  PanelSection,
  ScoreScale,
  SidePanel,
  TextArea,
  TextField,
} from "../../ui";
import {
  isWeightText,
  parseDecimal,
  withTypedWeight,
  type DayDraft,
} from "./day-draft";
import { DrinksSection } from "./DrinksSection";
import {
  alcoholPeriod,
  dayDistance,
  weighInSummary,
  weightDifference,
  type AlcoholDay,
  type AlcoholWeek,
} from "./entry-summaries";
import { GymEntrySection } from "../gym/GymEntrySection";
import { WorkoutPanel } from "../gym/WorkoutPanel";
import type { WordPlace } from "../learning/add-word";
import { AddWordPanel } from "../learning/AddWordPanel";
import { LearningEntrySection } from "../learning/LearningEntrySection";
import { fieldKeys, type FieldErrors } from "./field-errors";
import { OutingsSection } from "./OutingsSection";
import styles from "./entry-panel.module.css";
import type { DayEntry } from "./use-day-entry";

export type EntrySection =
  "body" | "drinks" | "outings" | "learning" | "gym" | "scores" | "memo";

export type EntryFocus = "lastDrink";

export interface EntryContext {
  readonly today: CalendarDateText | undefined;
  readonly earlierWeight: EarlierWeight | null;
  readonly alcoholDay: AlcoholDay | undefined;
  readonly alcoholWeek: AlcoholWeek | undefined;
}

export interface EntryPanelProps {
  open: boolean;
  entry: DayEntry;
  context: EntryContext;
  startSection?: EntrySection;
  startFocus?: EntryFocus;
  canGoToNextDay: boolean;
  now?: () => Date;
  learningDelayMilliseconds?: number;
  onStartRoutine?: (routineId: number) => void;
  onPreviousDay: () => void;
  onNextDay: () => void;
  onClose: () => void;
}

interface LoggedWorkout {
  readonly workout: GymWorkout | null;
}

const ignoreRoutine = (): void => undefined;

const MEMO_COUNTER_FROM_LENGTH = MEMO_MAX_LENGTH - 200;
const FIRST_CONTROL = ":is(input, textarea, button):not(:disabled)";

function optional(error: string | undefined): { error?: string } {
  return error === undefined ? {} : { error };
}

interface ScoreRowProps {
  label: string;
  score: number | null;
  error: string | undefined;
  onChange: (score: number | null) => void;
}

function ScoreRow({
  label,
  score,
  error,
  onChange,
}: ScoreRowProps): ReactElement {
  return (
    <div className={styles["scoreRow"]}>
      <span className={styles["scoreLabel"]}>{label}</span>
      <ScoreScale
        label={label}
        min={SCORE_MIN}
        max={SCORE_MAX}
        value={score}
        onChange={onChange}
      />
      {error !== undefined && (
        <p className={styles["scoreError"]} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface SectionsProps {
  date: CalendarDateText;
  draft: DayDraft;
  errors: FieldErrors;
  edit: DayEntry["edit"];
  context: EntryContext;
  editsLastDrink: boolean;
  now: (() => Date) | undefined;
  learningDelayMilliseconds: number | undefined;
  knownPeople: readonly string[];
  onAddWord: (place: WordPlace) => void;
  onLogWorkout: (workout: GymWorkout | null) => void;
  onStartRoutine: (routineId: number) => void;
}

export const ESTIMATED_WEIGHT_NOTE =
  "Estimated weight. Type your real weight to replace it.";

function BodySection({
  date,
  draft,
  errors,
  edit,
  context,
}: SectionsProps): ReactElement {
  const difference = weightDifference(
    parseDecimal(draft.weight),
    context.earlierWeight,
    date,
  );
  return (
    <PanelSection
      marker="body"
      title="Body"
      summary={weighInSummary(context.earlierWeight, date)}
      anchor="body"
    >
      <div className={styles["weight"]}>
        <TextField
          label="Weight"
          labelHidden
          value={draft.weight}
          width="weight"
          scale="display"
          suffix="kg"
          inputMode="decimal"
          {...optional(errors[fieldKeys.weight])}
          onChange={(weight) => {
            if (isWeightText(weight)) {
              edit((current) => withTypedWeight(current, weight));
            }
          }}
        />
        {draft.weightEstimated === true ? (
          <p className={styles["weightDifference"]}>{ESTIMATED_WEIGHT_NOTE}</p>
        ) : (
          difference !== null && (
            <p className={styles["weightDifference"]}>{difference}</p>
          )
        )}
      </div>
    </PanelSection>
  );
}

function FeelingSection({ draft, errors, edit }: SectionsProps): ReactElement {
  return (
    <PanelSection marker="neutral" title="How do you feel?" anchor="scores">
      <div className={styles["scores"]}>
        <ScoreRow
          label="Mood"
          score={draft.mood}
          error={errors[fieldKeys.mood]}
          onChange={(mood) => {
            edit((current) => ({ ...current, mood }));
          }}
        />
        <ScoreRow
          label="Energy"
          score={draft.energy}
          error={errors[fieldKeys.energy]}
          onChange={(energy) => {
            edit((current) => ({ ...current, energy }));
          }}
        />
        <p className={styles["scaleEnds"]} aria-hidden="true">
          <span>Low</span>
          <span>High</span>
        </p>
      </div>
    </PanelSection>
  );
}

function MemoSection({ draft, errors, edit }: SectionsProps): ReactElement {
  const memoLength = draft.memo.length;
  return (
    <PanelSection marker="neutral" title="Memo" anchor="memo">
      <TextArea
        label="Memo"
        value={draft.memo}
        maxLength={MEMO_MAX_LENGTH}
        labelHidden
        placeholder="Anything worth remembering about today…"
        {...(memoLength >= MEMO_COUNTER_FROM_LENGTH
          ? { counter: `${String(memoLength)}/${String(MEMO_MAX_LENGTH)}` }
          : {})}
        {...optional(errors[fieldKeys.memo])}
        onChange={(memo) => {
          edit((current) => ({ ...current, memo }));
        }}
      />
    </PanelSection>
  );
}

function Sections(props: SectionsProps): ReactElement {
  const { date, draft, errors, edit, context, now, learningDelayMilliseconds } =
    props;
  return (
    <>
      {errors[fieldKeys.day] !== undefined && (
        <p className={styles["dayError"]} role="alert">
          {errors[fieldKeys.day]}
        </p>
      )}
      <BodySection {...props} />
      <DrinksSection
        key={`drinks-${date}`}
        date={date}
        lines={draft.drinks}
        times={draft.drinkTimes}
        errors={errors}
        alcoholDay={context.alcoholDay}
        alcoholWeek={context.alcoholWeek}
        alcoholPeriod={alcoholPeriod(date, context.today)}
        editsLastDrink={props.editsLastDrink}
        {...(now === undefined ? {} : { now })}
        onChange={(drinks, drinkTimes) => {
          edit((current) => ({ ...current, drinks, drinkTimes }));
        }}
      />
      <OutingsSection
        key={`outings-${date}`}
        outings={draft.outings}
        knownPeople={props.knownPeople}
        errors={errors}
        onChange={(outings) => {
          edit((current) => ({ ...current, outings }));
        }}
      />
      <LearningEntrySection
        key={`learning-${date}`}
        date={date}
        onAddWord={props.onAddWord}
        {...(learningDelayMilliseconds === undefined
          ? {}
          : { delayMilliseconds: learningDelayMilliseconds })}
      />
      <GymEntrySection
        key={`gym-${date}`}
        date={date}
        onLogWorkout={props.onLogWorkout}
        onStartRoutine={props.onStartRoutine}
      />
      <FeelingSection {...props} />
      <MemoSection {...props} />
    </>
  );
}

interface PanelContentProps {
  entry: DayEntry;
  context: EntryContext;
  startSection: EntrySection;
  startFocus: EntryFocus | undefined;
  now: (() => Date) | undefined;
  learningDelayMilliseconds: number | undefined;
  onAddWord: (place: WordPlace) => void;
  onLogWorkout: (workout: GymWorkout | null) => void;
  onStartRoutine: (routineId: number) => void;
}

function PanelContent({
  entry,
  context,
  startSection,
  startFocus,
  now,
  learningDelayMilliseconds,
  onAddWord,
  onLogWorkout,
  onStartRoutine,
}: PanelContentProps): ReactElement {
  const content = useRef<HTMLDivElement>(null);
  const people = usePeople();
  const knownPeople = useMemo(
    () => (people.data?.people ?? []).map((person) => person.name),
    [people.data],
  );

  useEffect(() => {
    if (startFocus === undefined) {
      content.current
        ?.querySelector<HTMLElement>(
          `[data-section="${startSection}"] ${FIRST_CONTROL}`,
        )
        ?.focus();
    }
  }, [startSection, startFocus]);

  return (
    <div ref={content} className={styles["cards"]}>
      {entry.draft !== undefined && entry.date !== undefined && (
        <Sections
          date={entry.date}
          draft={entry.draft}
          errors={entry.fieldErrors}
          edit={entry.edit}
          context={context}
          editsLastDrink={startFocus === "lastDrink"}
          now={now}
          learningDelayMilliseconds={learningDelayMilliseconds}
          knownPeople={knownPeople}
          onAddWord={onAddWord}
          onLogWorkout={onLogWorkout}
          onStartRoutine={onStartRoutine}
        />
      )}
    </div>
  );
}

function DayHeading({
  date,
  today,
}: {
  date: CalendarDateText | undefined;
  today: CalendarDateText | undefined;
}): ReactElement {
  return (
    <div className={styles["dayHeading"]}>
      <h2 className={styles["day"]}>
        {date === undefined ? "" : formatDate(toLocalDate(date))}
      </h2>
      {date !== undefined && today !== undefined && (
        <p className={styles["distance"]}>{dayDistance(date, today)}</p>
      )}
    </div>
  );
}

export function EntryPanel({
  open,
  entry,
  context,
  startSection = "body",
  startFocus,
  canGoToNextDay,
  now,
  learningDelayMilliseconds,
  onStartRoutine = ignoreRoutine,
  onPreviousDay,
  onNextDay,
  onClose,
}: EntryPanelProps): ReactElement {
  const [wordPlace, setWordPlace] = useState<WordPlace | null>(null);
  const [loggedWorkout, setLoggedWorkout] = useState<LoggedWorkout | null>(
    null,
  );
  const done = (): void => {
    entry.flush();
    onClose();
  };

  if (open && wordPlace !== null) {
    return (
      <AddWordPanel
        place={wordPlace}
        {...(entry.date === undefined ? {} : { day: entry.date })}
        onClose={() => {
          setWordPlace(null);
        }}
      />
    );
  }

  if (open && loggedWorkout !== null && entry.date !== undefined) {
    return (
      <WorkoutPanel
        open
        day={entry.date}
        workout={loggedWorkout.workout}
        {...(learningDelayMilliseconds === undefined
          ? {}
          : { delayMilliseconds: learningDelayMilliseconds })}
        onClose={() => {
          setLoggedWorkout(null);
        }}
      />
    );
  }

  return (
    <SidePanel
      open={open}
      label="Log day"
      closeLabel="Close the entry panel"
      onClose={onClose}
      header={
        <>
          <IconButton
            icon={<Icon glyph={AltArrowLeftIcon} />}
            label="Previous day"
            onClick={onPreviousDay}
          />
          <DayHeading date={entry.date} today={context.today} />
          <IconButton
            icon={<Icon glyph={AltArrowRightIcon} />}
            label="Next day"
            disabled={!canGoToNextDay}
            onClick={onNextDay}
          />
          <span className={styles["status"]}>
            <SaveStatusNote entry={entry} indicator="dot" />
          </span>
        </>
      }
      footer={
        <>
          <span className={styles["footnote"]}>Changes save automatically</span>
          <Button variant="primary" onClick={done}>
            Done
          </Button>
        </>
      }
    >
      <PanelContent
        entry={entry}
        context={context}
        startSection={startSection}
        startFocus={startFocus}
        now={now}
        learningDelayMilliseconds={learningDelayMilliseconds}
        onAddWord={(place) => {
          entry.flush();
          setWordPlace(place);
        }}
        onLogWorkout={(workout) => {
          entry.flush();
          setLoggedWorkout({ workout });
        }}
        onStartRoutine={(routineId) => {
          entry.flush();
          onStartRoutine(routineId);
        }}
      />
    </SidePanel>
  );
}
