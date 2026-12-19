import { useState, type ReactElement } from "react";
import { toLocalDate } from "../../data";
import { formatWeight, englishWording } from "../../style";
import {
  DangerZone,
  HeroCard,
  LineChart,
  OptionList,
  StatusList,
  TextField,
  type OptionItem,
  type TimePoint,
} from "../../ui";
import {
  ResetConfirmDialog,
  UndoResetDialog,
} from "../settings/FreshStartDialogs";
import { FreshStartForm, LastReset } from "../settings/FreshStartSection";
import {
  AFTER_RESET_STATE,
  EXPIRED_RESET,
  NEVER_RESET_STATE,
  SAMPLE_RESET,
  UNDO_OPERATION,
  WITHOUT_UPDATER_STATE,
} from "../settings/fresh-start-samples";
import {
  EVERY_CATEGORY,
  chosenCategories,
  lastResetAction,
  lastResetStatus,
  type CategoryChoice,
} from "../settings/fresh-start-view";
import { AlcoholFreeTimer } from "../today/AlcoholFreeTimer";
import { scoreBuildUpLine } from "../today/hero";
import { OperationProgress } from "../updates/OperationProgress";
import { GuideGroup, GuideSection } from "./guide-layout";
import styles from "./style-guide.module.css";

const quiet = (): void => undefined;
const NOW = new Date("2026-11-28T10:15:40.000Z");
const TIMER_NOW = (): Date => new Date("2026-11-29T09:25:12.000Z");

const OPTIONS: readonly OptionItem[] = [
  {
    key: "checked",
    title: "A checked option",
    description: "One line that says what choosing it does.",
    checked: true,
  },
  {
    key: "unchecked",
    title: "An option left out",
    description: "Its title is quieter while it is not chosen.",
    checked: false,
  },
];

const REAL_WEIGHTS: readonly (readonly [string, number])[] = [
  ["2026-11-05", 102.3],
  ["2026-11-07", 102.0],
  ["2026-11-09", 101.6],
  ["2026-11-11", 101.8],
  ["2026-11-13", 101.2],
  ["2026-11-15", 101.0],
];

const ESTIMATED_WEIGHTS: readonly (readonly [string, number])[] = [
  ["2026-11-16", 100.9],
  ["2026-11-17", 100.6],
  ["2026-11-18", 100.8],
  ["2026-11-19", 100.3],
  ["2026-11-20", 100.5],
  ["2026-11-21", 100.1],
  ["2026-11-22", 100.2],
  ["2026-11-23", 99.8],
  ["2026-11-24", 100.0],
  ["2026-11-25", 99.7],
  ["2026-11-26", 99.6],
];

function pointsOf(
  weights: readonly (readonly [string, number])[],
): readonly TimePoint[] {
  return weights.map(([date, value]) => ({ date: toLocalDate(date), value }));
}

const WEIGHT_POINTS: readonly TimePoint[] = [
  ...pointsOf(REAL_WEIGHTS),
  ...pointsOf(ESTIMATED_WEIGHTS),
  { date: toLocalDate("2026-11-27"), value: 99.4 },
];

export function FreshStartGuideSection(): ReactElement {
  const [choice, setChoice] = useState<CategoryChoice>(EVERY_CATEGORY);
  const [weight, setWeight] = useState("99.4");
  const [options, setOptions] = useState(OPTIONS);
  const [date, setDate] = useState("2026-11-25");
  return (
    <GuideSection
      title="Fresh start"
      description="The danger zone of Settings → General and what a fresh start shows elsewhere: the options, the confirmation, the result with its undo, estimated weights on a chart, and the lines on Today and in System status."
    >
      <GuideGroup label="Danger zone · the form">
        <DangerZone
          title={englishWording.messages.freshStart.title}
          description={englishWording.messages.freshStart.description}
        >
          <FreshStartForm
            state={NEVER_RESET_STATE}
            choice={choice}
            weight={weight}
            onChoice={setChoice}
            onWeight={setWeight}
            onContinue={quiet}
          />
        </DangerZone>
      </GuideGroup>
      <GuideGroup label="Danger zone · after a fresh start, and without an updater">
        <DangerZone
          title={englishWording.messages.freshStart.title}
          description={englishWording.messages.freshStart.description}
        >
          <LastReset reset={SAMPLE_RESET} justDone onUndo={quiet} />
          <LastReset reset={SAMPLE_RESET} justDone={false} onUndo={quiet} />
          <LastReset reset={EXPIRED_RESET} justDone={false} />
          <FreshStartForm
            state={WITHOUT_UPDATER_STATE}
            choice={EVERY_CATEGORY}
            weight=""
            onChoice={quiet}
            onWeight={quiet}
            onContinue={quiet}
          />
        </DangerZone>
      </GuideGroup>
      <GuideGroup label="OptionList">
        <OptionList
          label="Sample options"
          items={options}
          onToggle={(key, checked) => {
            setOptions(
              options.map((option) =>
                option.key === key ? { ...option, checked } : option,
              ),
            );
          }}
        />
      </GuideGroup>
      <GuideGroup label="Confirmation, then the undo warning">
        <div className={styles["row"]}>
          <ResetConfirmDialog
            state={NEVER_RESET_STATE}
            categories={chosenCategories(choice)}
            weightKg={99.4}
            presentation="inline"
            busy={false}
            error={null}
            onConfirm={quiet}
            onClose={quiet}
          />
          <UndoResetDialog
            reset={SAMPLE_RESET}
            presentation="inline"
            busy={false}
            error={null}
            onConfirm={quiet}
            onClose={quiet}
          />
        </div>
      </GuideGroup>
      <GuideGroup label="Undo in progress">
        <OperationProgress
          operation={UNDO_OPERATION}
          reconnecting
          presentation="inline"
          now={NOW}
          onDetails={quiet}
          onReload={quiet}
          onClose={quiet}
        />
      </GuideGroup>
      <GuideGroup label="LineChart · estimated points lighter, the fresh start marked">
        <LineChart
          title="Sample weight with estimates"
          summary="Sample weights over three weeks: six recorded, eleven estimated from 16 to 26 November, and the weight of 27 November, the day of the fresh start."
          series={[
            {
              id: "weight",
              label: "Weight",
              points: WEIGHT_POINTS,
              tone: "strong",
            },
          ]}
          softDates={pointsOf(ESTIMATED_WEIGHTS).map((point) => point.date)}
          softNote="Estimated"
          markers={[{ date: toLocalDate("2026-11-27"), label: "Fresh start" }]}
          cursor="days"
          missingValueText="No weigh-in"
          formatValue={formatWeight}
        />
      </GuideGroup>
      <GuideGroup label="Score building up, and the timer counting from the fresh start">
        <div className={styles["row"]}>
          <HeroCard
            label="Evolution score"
            value="84"
            unit="/ 1000"
            comparison="over the last 30 days of habits"
            note={scoreBuildUpLine({ day: 3, days: 30 }, englishWording)}
            bars={[]}
            surface="plain"
          />
          <AlcoholFreeTimer
            stretch={{
              state: "counting",
              currentStretchStart: SAMPLE_RESET.performedAt,
              countedFrom: "fresh_start",
              lastDrinkDay: null,
              longestStretch: { start: SAMPLE_RESET.performedAt, end: null },
            }}
            now={TIMER_NOW}
          />
        </div>
      </GuideGroup>
      <GuideGroup label="System status · the last fresh start">
        <StatusList
          label="Sample fresh start checks"
          items={[
            {
              key: "available",
              state: "ok",
              title: "Last fresh start",
              detail: lastResetStatus(
                AFTER_RESET_STATE.lastReset,
                englishWording,
              ),
              action:
                lastResetAction(AFTER_RESET_STATE.lastReset, englishWording) ??
                "",
            },
            {
              key: "none",
              state: "ok",
              title: "Last fresh start",
              detail: lastResetStatus(null, englishWording),
            },
          ]}
        />
      </GuideGroup>
      <GuideGroup label="Date field · wide enough for a whole date">
        <TextField
          label="Registry token expires on"
          type="date"
          width="date"
          value={date}
          onChange={setDate}
        />
      </GuideGroup>
    </GuideSection>
  );
}
