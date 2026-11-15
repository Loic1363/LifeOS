import { useState, type ReactElement } from "react";
import {
  Button,
  CrossFade,
  DeltaText,
  HeroCard,
  KpiCard,
  MilestoneCard,
  ProgressBar,
  StretchTimer,
  TimeField,
  TrendChart,
  type HighlightItem,
  type KpiCardProps,
  type KpiDelta,
  type Milestone,
  type ProgressBarProps,
  type StretchTimerProps,
  type TimePoint,
} from "../../ui";
import { GuideGroup, GuideSection } from "./guide-layout";
import styles from "./style-guide.module.css";

const COMPACT_TIMER_SAMPLE: StretchTimerProps = {
  label: "7 h 19 min 38 s",
  slots: [
    { value: "7", unit: "h" },
    { value: "19", unit: "min" },
    { value: "38", unit: "s", steady: true },
  ],
};

const SMALL_DELTA_SAMPLE: KpiDelta = {
  direction: "positive",
  trend: "down",
  label: "−5 drinks",
};

const TIMER_SAMPLES: readonly StretchTimerProps[] = [
  {
    label: "5 h 12 min 08 s",
    slots: [
      { value: "5", unit: "h" },
      { value: "12", unit: "min" },
      { value: "08", unit: "s", steady: true },
    ],
  },
  {
    label: "3 d 4 h 12 min",
    slots: [
      { value: "3", unit: "d" },
      { value: "4", unit: "h" },
      { value: "12", unit: "min" },
    ],
  },
  {
    label: "2 mo 3 d 4 h",
    slots: [
      { value: "2", unit: "mo" },
      { value: "3", unit: "d" },
      { value: "4", unit: "h" },
    ],
  },
];

interface DeltaSample {
  readonly delta: KpiDelta;
  readonly rest?: string;
}

const DELTA_SAMPLES: readonly DeltaSample[] = [
  {
    delta: { direction: "positive", label: "0.8 kg", trend: "down" },
    rest: "this week",
  },
  {
    delta: { direction: "negative", label: "3 more", trend: "up" },
    rest: "than last week",
  },
  {
    delta: { direction: "neutral", label: "0", trend: "flat" },
    rest: "vs 7-day average",
  },
  { delta: { direction: "positive", label: "+93", trend: "up" } },
];

const SHEET_PILLARS: readonly ProgressBarProps[] = [
  {
    label: "Health",
    value: "367",
    valueRest: "/ 400",
    fraction: 367 / 400,
    detail: "Sleep, alcohol, running, weight, gym",
    breakdown: {
      title: "Health · last 30 days of habits",
      rows: [
        { label: "Sleep", value: "92 / 100" },
        { label: "Alcohol", value: "85 / 100" },
        { label: "Running", value: "90 / 100" },
        { label: "Weight plan", value: "100 / 100" },
      ],
    },
  },
  {
    label: "Learning",
    value: "172",
    valueRest: "/ 300",
    fraction: 172 / 300,
    detail: "English, reading, vocabulary",
    breakdown: {
      title: "Learning · last 30 days of habits",
      rows: [
        {
          label: "English episodes",
          value: "84 / 120",
          detail: "17 episodes in 30 days · 5 a week",
        },
        {
          label: "Reading",
          value: "60 / 120",
          detail: "214 pages in 30 days · 100 a week",
        },
        {
          label: "Vocabulary",
          value: "28 / 60",
          detail: "60 meanings in 30 days · 30 a week",
        },
      ],
    },
  },
  {
    label: "Social",
    value: "250",
    valueRest: "/ 300",
    fraction: 250 / 300,
    detail: "Outings",
  },
];

const SHEET_WEEKS = 26;
const SHEET_SCORE_START = 430;
const SHEET_SCORE_LATEST = 617;

const SHEET_SCORES: readonly TimePoint[] = Array.from(
  { length: SHEET_WEEKS },
  (_, index) => {
    const elapsed = index / (SHEET_WEEKS - 1);
    return {
      date: new Date(2026, 4, 24 + index * 7),
      value: Math.round(
        SHEET_SCORE_START +
          (SHEET_SCORE_LATEST - SHEET_SCORE_START) * elapsed +
          Math.sin(index / 2) * 40 * (1 - elapsed),
      ),
    };
  },
);

const SHEET_KPIS: readonly KpiCardProps[] = [
  {
    label: "Weight",
    marker: "body",
    value: "101",
    unit: "kg",
    delta: { direction: "positive", label: "0.8 kg", trend: "down" },
    comparison: "this week",
  },
  {
    label: "Steps",
    marker: "activity",
    value: "6,813",
    comparison: "so far today",
  },
  {
    label: "Alcohol this week",
    marker: "drinks",
    value: "3",
    unit: "drinks",
    delta: { direction: "negative", label: "3 more", trend: "up" },
    comparison: "than last week",
    note: "4 of 5 alcohol-free days",
  },
];

const SHEET_MILESTONE: Milestone = {
  marker: "body",
  title: "Under 100 kg",
  fraction: 0.91,
  valueText: "1 kg to go",
  detail: "1 kg to go · about 2 weeks at your pace",
  remaining: {
    figure: "1 kg",
    text: "to go",
    estimate: "about 2 weeks at your pace",
  },
};

const SHEET_RECORDS: readonly HighlightItem[] = [
  {
    key: "longest-run",
    marker: "activity",
    title: "Longest run",
    value: "10 km",
    detail: "Sun 8 Nov",
  },
  {
    key: "longest-streak",
    title: "Longest logging streak",
    value: "39 days",
  },
];

const FADING_FIGURES = ["101", "100.4", "99.8"] as const;
const LATEST_SAMPLE_TIME = "21:40";

function notAfterSampleTime(time: string): string | undefined {
  return time > LATEST_SAMPLE_TIME
    ? `Not after ${LATEST_SAMPLE_TIME}`
    : undefined;
}

function CrossFadeSample(): ReactElement {
  const [step, setStep] = useState(0);
  const figure = FADING_FIGURES[step % FADING_FIGURES.length] ?? "";
  return (
    <div className={styles["row"]}>
      <span className={styles["figureSample"]}>
        <CrossFade value={figure} />
      </span>
      <span className={styles["figureSample"]}>
        <CrossFade value={figure} speed="timer" />
      </span>
      <Button
        onClick={() => {
          setStep(step + 1);
        }}
      >
        Change the sample figure
      </Button>
    </div>
  );
}

function TimeFieldSamples(): ReactElement {
  const [filled, setFilled] = useState<string | null>("16:28");
  const [empty, setEmpty] = useState<string | null>(null);
  return (
    <div className={styles["row"]}>
      <TimeField
        label="Sample last drink"
        value={filled}
        validate={notAfterSampleTime}
        onCommit={setFilled}
      />
      <TimeField
        label="Sample time not set"
        value={empty}
        onCommit={setEmpty}
      />
    </div>
  );
}

export function SheetSection(): ReactElement {
  return (
    <GuideSection
      title="Sheet"
      description="Today sets its cards on one white sheet divided by hairlines. A change is plain text whose number alone takes a colour, missing data is hatched, and only the timer keeps tabular figures."
    >
      <GuideGroup label="Plain surface · HeroCard with the tall trend, KpiCard and MilestoneCard without their own border, on one sheet">
        <div className={styles["sheetSample"]}>
          <div className={styles["sheetPart"]}>
            <HeroCard
              label="Sample evolution score"
              value="617"
              unit="/ 1000"
              delta={{ direction: "positive", label: "+93", trend: "up" }}
              comparison="over the last 30 days of habits"
              bars={SHEET_PILLARS}
              surface="plain"
            >
              <TrendChart
                summary="Sample evolution scores from 430 up to 617 over 26 weeks."
                points={SHEET_SCORES}
                size="tall"
              />
            </HeroCard>
          </div>
          <div className={styles["sheetPart"]}>
            <div className={styles["sheetRow"]}>
              {SHEET_KPIS.map((sample) => (
                <KpiCard key={sample.label} {...sample} surface="plain" />
              ))}
            </div>
          </div>
          <div className={styles["sheetPart"]}>
            <MilestoneCard
              label="Sample milestone"
              milestone={SHEET_MILESTONE}
              highlightsLabel="Sample sheet records"
              highlights={SHEET_RECORDS}
              empty="No milestone or record yet"
              surface="plain"
            />
          </div>
        </div>
      </GuideGroup>
      <GuideGroup label="StretchTimer · always three units, each in its slot: under one day, from one day, from one month">
        <div className={styles["column"]}>
          {TIMER_SAMPLES.map((sample) => (
            <StretchTimer key={sample.label} {...sample} />
          ))}
        </div>
      </GuideGroup>
      <GuideGroup label="StretchTimer · compact size, for a card">
        <div className={styles["column"]}>
          <StretchTimer {...COMPACT_TIMER_SAMPLE} size="compact" />
        </div>
      </GuideGroup>
      <GuideGroup label="DeltaText · plain text, only the number is coloured: good, bad, neutral, alone">
        <div className={styles["column"]}>
          {DELTA_SAMPLES.map(({ delta, rest }) => (
            <p key={delta.label} className={styles["sampleNote"]}>
              <DeltaText delta={delta}>{rest}</DeltaText>
            </p>
          ))}
        </div>
      </GuideGroup>
      <GuideGroup label="DeltaText · small size, for the foot of a card">
        <div className={styles["column"]}>
          <p className={styles["sampleNote"]}>
            <DeltaText delta={SMALL_DELTA_SAMPLE} size="sm">
              11 drinks by 13 Oct
            </DeltaText>
          </p>
        </div>
      </GuideGroup>
      <GuideGroup label="CrossFade · a figure fades into the next one in 120 ms, in 150 ms in the timer">
        <CrossFadeSample />
      </GuideGroup>
      <GuideGroup label="TimeField · 24-hour time typed as HH:MM, refused after 21:40 · empty until a time is typed">
        <TimeFieldSamples />
      </GuideGroup>
      <GuideGroup label="ProgressBar on a plain surface · figure and rest, number in the negative colour over the max, hatched track for missing data">
        <div className={styles["controlSample"]} data-surface="plain">
          <ProgressBar
            label="Sample running this week"
            value="11.9"
            valueRest="of 20 km"
            fraction={11.9 / 20}
            detail="2 runs"
          />
          <ProgressBar
            label="Sample alcohol this week"
            value="8"
            valueRest="of 7 max"
            valueTone="negative"
            fraction={8 / 7}
            detail="2 of 5 alcohol-free days"
          />
          <ProgressBar
            label="Sample pillar"
            value="Not tracked yet"
            fraction={null}
            missing
          />
        </div>
      </GuideGroup>
    </GuideSection>
  );
}
