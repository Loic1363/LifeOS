import type { ReactElement } from "react";
import {
  AMOUNT_SCALE,
  DayMatrix,
  DayStrip,
  DotColumns,
  FactList,
  KeyFigure,
  KeyFigures,
  MiniColumns,
  NightBars,
  PillSentence,
  ProgressRing,
  RingBeside,
  SquareBar,
  SquareColumns,
  StudioNote,
  StudioScope,
  ThinColumns,
  TrackColumns,
  type MatrixDay,
  type NightBar,
  type SquareColumn,
  type StageName,
  type StripDay,
  type ThinColumn,
  type TrackColumn,
} from "../../ui";
import { GuideGroup, GuideSection } from "./guide-layout";
import styles from "./style-guide.module.css";

const ignore = (): void => undefined;

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const DRINKS_OF_DAYS = [0, 2, null, 0, 1, 0, 0] as const;

const SAMPLE_DAYS: readonly StripDay[] = WEEKDAYS.map((weekday, index) => {
  const drinks = DRINKS_OF_DAYS[index] ?? null;
  return {
    key: weekday,
    weekday,
    number: String(index + 14),
    mark:
      drinks === null
        ? { kind: "none" }
        : drinks === 0
          ? { kind: "dash" }
          : { kind: "dots", count: drinks },
    reading: `${weekday} ${String(index + 14)}`,
  };
});

const SAMPLE_WEEKS = [2, 5, 1, 4, 7, 5, 1] as const;

const SAMPLE_COLUMNS: readonly TrackColumn[] = SAMPLE_WEEKS.map(
  (value, index) => ({
    key: `W${String(index + 45)}`,
    label: `W${String(index + 45)}`,
    title: `W${String(index + 45)}`,
    value,
    valueLabel: String(value),
    valueText: `${String(value)} drinks`,
    state:
      index === SAMPLE_WEEKS.length - 1
        ? "in-progress"
        : index === SAMPLE_WEEKS.length - 2
          ? "highlighted"
          : undefined,
  }),
);

const SAMPLE_SQUARES: readonly SquareColumn[] = SAMPLE_COLUMNS.map(
  (column, index) => ({
    ...column,
    mark:
      index === SAMPLE_COLUMNS.length - 1
        ? "stretch"
        : column.value >= 5
          ? "met"
          : "free",
  }),
);

const SAMPLE_MATRIX: readonly MatrixDay[] = Array.from(
  { length: 60 },
  (_, index) => ({
    key: String(index),
    title: `Day ${String(index + 1)}`,
    month: index < 30 ? "Nov" : "Dec",
    mark:
      index % 13 === 4
        ? "missing"
        : (AMOUNT_SCALE[(index * 3) % AMOUNT_SCALE.length] ?? "zero"),
    valueText: index % 13 === 4 ? "Not logged" : "A sample amount",
  }),
);

const THIN_VALUES = [4, 6, 5, null, 7, 3, 6, 8, 5, 6, 7, 6] as const;

const SAMPLE_THIN: readonly ThinColumn[] = THIN_VALUES.map((value, index) => ({
  key: String(index),
  title: `Day ${String(index + 1)}`,
  value,
  valueText: value === null ? "No value" : String(value),
  highlighted: index === THIN_VALUES.length - 1,
}));

const STAGES: readonly { readonly stage: StageName; readonly label: string }[] =
  [
    { stage: "deep", label: "Deep" },
    { stage: "rem", label: "REM" },
    { stage: "light", label: "Light" },
    { stage: "awake", label: "Awake" },
  ];

const SAMPLE_STAGES = [
  { stage: "deep", seconds: 4600 },
  { stage: "rem", seconds: 5500 },
  { stage: "light", seconds: 16_200 },
  { stage: "awake", seconds: 840 },
] as const;

const SAMPLE_NIGHTS: readonly NightBar[] = [
  {
    key: "full",
    name: "Last night",
    title: "Last night",
    score: "83",
    asleep: "7 h 20 min",
    span: { from: -75, to: 379 },
    withoutSpan: "",
    stages: SAMPLE_STAGES,
    valueText: "7 h 20 min",
    current: true,
  },
  {
    key: "stages",
    name: "Fri 18 Dec",
    title: "Fri 18 Dec, without stages",
    score: "75",
    asleep: "5 h 55 min",
    span: { from: 50, to: 420 },
    withoutSpan: "",
    stages: [],
    valueText: "5 h 55 min",
    current: false,
  },
  {
    key: "times",
    name: "Thu 17 Dec",
    title: "Thu 17 Dec, without times",
    score: "–",
    asleep: "7 h 27 min",
    span: null,
    withoutSpan: "Times not recorded",
    stages: SAMPLE_STAGES,
    valueText: "7 h 27 min",
    current: false,
  },
];

export function StudioSection(): ReactElement {
  return (
    <GuideSection
      title="Studio"
      description="The parts of the Studio style, on the window color of the theme shown. Their colors and sizes are the Studio tokens (--studio-*), which exist only inside a StudioScope."
    >
      <StudioScope className={styles["studio"]}>
        <GuideGroup label="DayStrip · drinks, alcohol-free, not logged; the chosen day in solid coral">
          <DayStrip
            label="Sample days"
            days={SAMPLE_DAYS}
            chosen="Sun"
            onChoose={ignore}
          />
        </GuideGroup>
        <GuideGroup label="PillSentence · coral, neutral and green pills">
          <PillSentence
            sentence={[
              "You slept ",
              { pill: "7 h 20 min", tone: "coral", sign: "night" },
              " from ",
              { pill: "22:45", tone: "neutral" },
              " and scored ",
              { pill: "83 of 100", tone: "green" },
              ".",
            ]}
          />
        </GuideGroup>
        <GuideGroup label="TrackColumns · a limit, the last complete week in coral, the current one in progress">
          <TrackColumns
            title="Drinks per week"
            summary="Seven sample weeks."
            columns={SAMPLE_COLUMNS}
            limit={{ value: 6, label: "Limit 6" }}
            markedKey="W49"
            inProgressLabel="in progress"
            emptyMessage="Not enough weeks yet"
          />
        </GuideGroup>
        <GuideGroup label="DotColumns · one dot a drink, a full column is the limit, the drinks above it beside">
          <DotColumns
            title="Drinks per week, in dots"
            summary="Seven sample weeks."
            columns={SAMPLE_COLUMNS}
            limit={4}
            legend={{
              label: "Sample dots",
              entries: [
                { marks: ["dot-drink"], label: "One drink" },
                { marks: ["dot-over"], label: "Above the limit of 4" },
              ],
            }}
            inProgressLabel="in progress"
            emptyMessage="Not enough weeks yet"
          />
        </GuideGroup>
        <GuideGroup label="DayMatrix · one square a day, the days not logged outlined, today ringed">
          <DayMatrix
            titleFrom={() => "Every day"}
            summaryOf={() => "Sixty sample days."}
            days={SAMPLE_MATRIX}
            firstRow={2}
            weekdays={WEEKDAYS}
            legend={{
              label: "Sample squares",
              entries: [
                { before: "Less", marks: AMOUNT_SCALE, label: "More" },
                { marks: ["missing"], label: "Not logged" },
              ],
            }}
            emptyMessage="Not enough days yet"
          />
        </GuideGroup>
        <GuideGroup label="ThinColumns · a missing day, today in coral">
          <ThinColumns
            title="Water per day"
            summary="Twelve sample days."
            columns={SAMPLE_THIN}
            firstLabel="8 Dec"
            lastLabel="19 Dec"
            emptyMessage="Not enough days yet"
          />
        </GuideGroup>
        <GuideGroup label="NightBars · a full night, one without stages, one without times">
          <NightBars
            title="Night by night"
            summary="Three sample nights."
            nights={SAMPLE_NIGHTS}
            words={{
              night: "Night",
              score: "Score",
              highestScore: "of 100",
              asleep: "Asleep",
            }}
            legend={{ label: "Sample stages", stages: STAGES }}
            stagesNote="The order of the stages during the night is not recorded."
          />
        </GuideGroup>
        <GuideGroup label="ProgressRing and FactList">
          <RingBeside
            title="Alcohol-free"
            ring={
              <ProgressRing
                fraction={0.8}
                value="8 d"
                detail="20 h 48 min"
                reading="8 days, 80 percent of the longest stretch"
              />
            }
          >
            <StudioNote>
              2 d 3 h to go to match your longest stretch.
            </StudioNote>
          </RingBeside>
          <FactList
            facts={[
              {
                key: "drinks",
                label: "Drinks",
                value: "12",
                note: "this month",
              },
              {
                key: "deep",
                label: "Deep",
                value: "1 h 17 min",
                second: "1 h 18 min",
                stage: "deep",
              },
            ]}
          />
        </GuideGroup>
      </StudioScope>
      <StudioScope className={styles["studio"]} look="tabs">
        <GuideGroup label="Page with tabs · SquareColumns: one square a unit, a target line, the current week in progress">
          <SquareColumns
            title="Alcohol-free days per week"
            summary="Seven sample weeks."
            lines={["One square is one day."]}
            columns={SAMPLE_SQUARES}
            step={1}
            rows={7}
            target={5}
            names="columns"
            inProgressLabel="in progress"
            emptyMessage="Not enough weeks yet"
          />
        </GuideGroup>
        <GuideGroup label="Page with tabs · SquareBar, KeyFigure with its chip, MiniColumns of a tab">
          <SquareBar
            value={8.8}
            step={1}
            squares={11}
            mark="stretch"
            reading="8 of 11 days"
          />
          <KeyFigures>
            <KeyFigure
              label="Drinks in December"
              value="12"
              chips={[{ text: "+2 drinks", tone: "coral", direction: "up" }]}
              note="from 10 by 19 Nov"
            />
          </KeyFigures>
          <MiniColumns
            tone="amount"
            columns={SAMPLE_WEEKS.map((lit, index) => ({
              key: String(index),
              lit,
              current: index === SAMPLE_WEEKS.length - 1,
            }))}
          />
        </GuideGroup>
      </StudioScope>
    </GuideSection>
  );
}
