import { useState, type ReactElement } from "react";
import {
  formatDrinks,
  formatDayMonth,
  formatDuration,
  formatKilocalories,
  formatSteps,
  formatWeight,
} from "../../style";
import {
  AreaMarker,
  BarChart,
  Button,
  ChartLegend,
  DeltaBadge,
  EmptySurface,
  KpiStrip,
  LineChart,
  PageHeader,
  ProgressBar,
  RecordList,
  LINE_PATTERNS,
  OverlayChart,
  SegmentedControl,
  SERIES_STRENGTHS,
  ChartSwatch,
  SeriesChart,
  SeriesSwatch,
  TrendChart,
  type ChartBar,
  type ChartInsight,
  type ChartedSeries,
  type LinePattern,
  type SeriesChartKind,
  type SeriesStrength,
  type ChartLegendItem,
  type KpiDelta,
  type OverlaySeries,
  type SegmentedOption,
} from "../../ui";
import { GuideGroup, GuideSection } from "./guide-layout";
import styles from "./style-guide.module.css";

const SAMPLE_STAGES: readonly ChartLegendItem[] = [
  { label: "Deep", tone: "strongest" },
  { label: "REM", tone: "strong" },
  { label: "Light", tone: "soft" },
  { label: "Awake", tone: "softest" },
];

const SAMPLE_NIGHTS: readonly ChartBar[] = Array.from(
  { length: 10 },
  (_, index) => {
    const deep = 60 + ((index * 7) % 30);
    const rem = 80 + ((index * 11) % 25);
    const light = 220 + ((index * 13) % 40);
    const awake = 10 + ((index * 5) % 15);
    return {
      key: `night-${String(index)}`,
      label: String(index + 1),
      title: `Night ${String(index + 1)}`,
      value: deep + rem + light + awake,
      valueText: `${String(deep + rem + light)} min asleep`,
      segments: [
        { key: "deep", value: deep, tone: "strongest" },
        { key: "rem", value: rem, tone: "strong" },
        { key: "light", value: light, tone: "soft" },
        { key: "awake", value: awake, tone: "softest" },
      ],
    };
  },
);

const SAMPLE_RANGES: readonly ChartBar[] = Array.from(
  { length: 10 },
  (_, index) => {
    const low = 10 + ((index * 7) % 20);
    const high = 70 + ((index * 9) % 30);
    return {
      key: `range-${String(index)}`,
      label: String(index + 1),
      title: `Day ${String(index + 1)}`,
      value: high,
      valueText: `${String(low)}–${String(high)}`,
      low,
    };
  },
);

const SAMPLE_DAYS = 84;
const DAYS_PER_WEEK = 7;
const PLAN_START_KG = 101;
const PLAN_TARGET_KG = 92;
const FIRST_DAY = new Date(2026, 7, 21);

function sampleDay(index: number): Date {
  return new Date(
    FIRST_DAY.getFullYear(),
    FIRST_DAY.getMonth(),
    FIRST_DAY.getDate() + index,
  );
}

function plannedWeight(index: number, bend: number): number {
  const elapsed = index / (SAMPLE_DAYS - 1);
  return PLAN_START_KG - (PLAN_START_KG - PLAN_TARGET_KG) * elapsed ** bend;
}

const sampleDays = Array.from({ length: SAMPLE_DAYS }, (_, index) => index);

const SAMPLE_WEIGHTS = sampleDays.slice(0, 60).map((index) => ({
  date: sampleDay(index),
  value:
    Math.round(
      (plannedWeight(index, 0.9) +
        Math.sin(index / 7) * 1.5 +
        Math.sin(index / 2) * 0.3) *
        10,
    ) / 10,
}));

const SAMPLE_CHART_DAYS = 30;
const SECONDS_PER_HOUR = 3600;

function sampleSeries(
  label: string,
  strength: SeriesStrength,
  pattern: LinePattern,
  hours: number,
): ChartedSeries {
  return {
    key: label,
    label,
    area: "sleep",
    pattern,
    strength,
    values: sampleDays
      .slice(0, SAMPLE_CHART_DAYS)
      .map((index) =>
        index === 12
          ? null
          : Math.round(
              SECONDS_PER_HOUR * hours * (1 + Math.sin(index / 3 + hours) / 5),
            ),
      ),
    averages: null,
    tickUnit: SECONDS_PER_HOUR,
    highestPossible: null,
    formatValue: formatDuration,
    formatTick: formatDuration,
  };
}

const SAMPLE_SERIES_CHARTS: readonly {
  readonly kind: SeriesChartKind;
  readonly title: string;
  readonly series: readonly ChartedSeries[];
}[] = [
  {
    kind: "lines",
    title: "Sample lines of one unit",
    series: [
      sampleSeries("Sample deep sleep", "first", "solid", 1.5),
      sampleSeries("Sample light sleep", "second", "dashed", 4),
    ],
  },
  {
    kind: "area",
    title: "Sample area",
    series: [sampleSeries("Sample sleep", "first", "solid", 7)],
  },
  {
    kind: "bars",
    title: "Sample bars side by side",
    series: [
      sampleSeries("Sample deep sleep", "first", "solid", 1.5),
      sampleSeries("Sample light sleep", "second", "dashed", 4),
    ],
  },
  {
    kind: "stackedBars",
    title: "Sample stacked bars",
    series: [
      sampleSeries("Sample deep sleep", "first", "solid", 1.5),
      sampleSeries("Sample light sleep", "second", "dashed", 4),
      sampleSeries("Sample REM sleep", "third", "dotted", 1.7),
      sampleSeries("Sample time awake", "fourth", "dashDotted", 0.3),
    ],
  },
];

const SAMPLE_OVERLAY: readonly OverlaySeries[] = [
  {
    key: "steps",
    label: "Steps",
    area: "activity",
    pattern: "solid",
    values: sampleDays.map(
      (index) => 8000 + Math.round(Math.sin(index / 5) * 2400),
    ),
    averages: null,
    formatValue: formatSteps,
  },
  {
    key: "sleepScore",
    label: "Sleep score",
    area: "sleep",
    pattern: "solid",
    values: sampleDays.map((index) =>
      index > 40 && index < 46
        ? null
        : 72 + Math.round(Math.cos(index / 6) * 9),
    ),
    averages: null,
    formatValue: String,
  },
  {
    key: "sleepDuration",
    label: "Sleep duration",
    area: "sleep",
    pattern: "dashed",
    values: sampleDays.map(
      (index) => 25200 + Math.round(Math.sin(index / 9) * 2400),
    ),
    averages: null,
    formatValue: formatDuration,
  },
];

const LAST_SAMPLE = SAMPLE_WEIGHTS.at(-1) ?? {
  date: sampleDay(59),
  value: PLAN_START_KG,
};

const SAMPLE_PROJECTION = [
  { date: sampleDay(32), value: plannedWeight(32, 0.9) + 0.6 },
  { date: LAST_SAMPLE.date, value: LAST_SAMPLE.value },
  { date: sampleDay(SAMPLE_DAYS - 1), value: PLAN_TARGET_KG + 0.8 },
];

const DAILY_WEIGHTS = SAMPLE_WEIGHTS.slice(30, 60).filter(
  (_, index) => index % 3 !== 1,
);

const SAMPLE_BAND = sampleDays
  .filter((index) => index % DAYS_PER_WEEK === 0 || index === SAMPLE_DAYS - 1)
  .map((index) => ({
    date: sampleDay(index),
    low: plannedWeight(index, 0.6),
    high: plannedWeight(index, 1.6),
  }));

const SAMPLE_WEEK_DRINKS = [5, 8, 3, 9, 4, 6, 2, 4];

const SAMPLE_WEEKS: readonly ChartBar[] = SAMPLE_WEEK_DRINKS.map(
  (drinks, index) => {
    const week = `W${String(39 + index)}`;
    return {
      key: week,
      label: week,
      title: `${week} · ${formatDayMonth(sampleDay(index * DAYS_PER_WEEK))}`,
      value: drinks,
      valueText: formatDrinks(drinks),
    };
  },
);

const SAMPLE_ENERGY: readonly ChartBar[] = SAMPLE_WEEKS.map((week) => ({
  ...week,
  value: week.value * 215,
  valueText: formatKilocalories(week.value * 215),
}));

const SAMPLE_BAR_INSIGHT: ChartInsight = {
  parts: [
    { text: "9", figure: true },
    { text: " drinks this week, your most in 8 weeks", figure: false },
  ],
  tone: "bad",
};

const SAMPLE_LINE_INSIGHT: ChartInsight = {
  parts: [
    { text: "5", figure: true },
    { text: " weigh-ins on plan in a row", figure: false },
  ],
  tone: "good",
};

type Period = "30D" | "90D" | "1Y" | "All";

const PERIODS: readonly SegmentedOption<Period>[] = (
  ["30D", "90D", "1Y", "All"] as const
).map((period) => ({ value: period, label: period }));

const SAMPLE_BADGES: readonly KpiDelta[] = [
  { direction: "positive", label: "+12 %" },
  { direction: "positive", label: "2 fewer than last week", trend: "down" },
  { direction: "negative", label: "+320 kcal", trend: "up" },
  { direction: "neutral", label: "0 kg" },
  { direction: "neutral", label: "Same as last week" },
  { direction: "positive", label: "Alcohol-free week", trend: "none" },
  { direction: "negative", label: "2 over your max", trend: "none" },
];

const ignoreClick = (): void => undefined;

function PeriodSwitch(): ReactElement {
  const [period, setPeriod] = useState<Period>("90D");
  return (
    <SegmentedControl
      options={PERIODS}
      value={period}
      label="Sample period"
      onChange={setPeriod}
    />
  );
}

export function ChartSection(): ReactElement {
  return (
    <GuideSection
      title="Charts"
      description="Thin neutral lines, neutral bars with the most recent one dark, a dashed marker on the current point and light gridlines. Every chart has a title, a summary for screen readers and points reachable with the arrow keys."
    >
      <GuideGroup label="LineChart · hatched corridor, weight outside it in the negative color, dashed projection, target line, annotation, last point">
        <LineChart
          title="Sample weight"
          summary="Sample weights over twelve weeks around a corridor from 101 kg towards 92 kg, leaving it twice, with the projection of the last four weeks."
          series={[
            {
              id: "weight",
              label: "Weight",
              points: SAMPLE_WEIGHTS,
              tone: "strong",
            },
            {
              id: "projection",
              label: "Projection",
              points: SAMPLE_PROJECTION,
              tone: "projection",
            },
          ]}
          band={{ label: "Corridor", points: SAMPLE_BAND }}
          markOutsideBand
          reference={{
            value: PLAN_TARGET_KG,
            label: `Target ${formatWeight(PLAN_TARGET_KG)}`,
            widensScale: true,
          }}
          annotations={[
            {
              date: sampleDay(0),
              value: SAMPLE_WEIGHTS[0]?.value ?? PLAN_START_KG,
              label: "Start",
            },
          ]}
          aside={<PeriodSwitch />}
          formatValue={formatWeight}
        />
      </GuideGroup>
      <GuideGroup label="LineChart · day by day, point markers on measured days, No weigh-in on the others">
        <LineChart
          title="Sample weight, day by day"
          summary="Thirty sample days with a weight on two days out of three."
          series={[
            {
              id: "weight",
              label: "Weight",
              points: DAILY_WEIGHTS,
              tone: "strong",
            },
          ]}
          domain={{ from: sampleDay(30), to: sampleDay(59) }}
          cursor="days"
          missingValueText="No weigh-in"
          size="md"
          formatValue={formatWeight}
        />
      </GuideGroup>
      <GuideGroup label="LineChart · fewer than two points">
        <LineChart
          title="Sample weight, one point"
          summary="One weight only: the chart cannot be drawn yet."
          series={[
            {
              id: "weight",
              label: "Weight",
              points: SAMPLE_WEIGHTS.slice(0, 1),
            },
          ]}
          size="md"
          emptyMessage="Log two weights to see the curve"
          formatValue={formatWeight}
        />
      </GuideGroup>
      <GuideGroup label="OverlayChart · up to four series on one time axis, each on its own scale, two of one area told apart by the line">
        <OverlayChart
          title="Sample series together"
          summary="Eighty-four sample days of steps, sleep score and sleep duration."
          emptyMessage="No value for these series"
          series={SAMPLE_OVERLAY}
          days={sampleDays.map(sampleDay)}
        />
      </GuideGroup>
      <GuideGroup label="SeriesSwatch · the six lines of one area, in order">
        {LINE_PATTERNS.map((pattern) => (
          <SeriesSwatch key={pattern} area="sleep" pattern={pattern} />
        ))}
      </GuideGroup>
      <GuideGroup label="ChartSwatch · the four strengths of one area, in order">
        {SERIES_STRENGTHS.map((strength) => (
          <ChartSwatch
            key={strength}
            kind="stackedBars"
            series={{ area: "sleep", pattern: "solid", strength }}
          />
        ))}
      </GuideGroup>
      {SAMPLE_SERIES_CHARTS.map(({ kind, title, series }) => (
        <GuideGroup key={kind} label={`SeriesChart · ${kind}`}>
          <SeriesChart
            title={title}
            summary={`${title}, thirty sample days.`}
            emptyMessage="No value for these series"
            kind={kind}
            series={series}
            days={sampleDays.slice(0, SAMPLE_CHART_DAYS).map(sampleDay)}
            sharesScale
            totalLabel="Total"
            span="regular"
            noteAt={(step) => `One mark per ${step}.`}
          />
        </GuideGroup>
      ))}
      <GuideGroup label="BarChart · large, limit line, last bar emphasized">
        <BarChart
          title="Sample alcoholic drinks per week · last 8 weeks"
          summary="Eight sample weeks of alcoholic drinks against a max of 7 drinks."
          bars={SAMPLE_WEEKS}
          size="lg"
          limit={{ value: 7, label: "Max 7" }}
        />
      </GuideGroup>
      <GuideGroup label="Insight · one sentence in the caption, only its number colored · tick above the bar, ring on the point">
        <div className={styles["chartPair"]}>
          <BarChart
            title="Sample alcoholic drinks per week"
            summary="Eight sample weeks of alcoholic drinks, with the sentence about the last one."
            bars={SAMPLE_WEEKS}
            size="sm"
            insight={SAMPLE_BAR_INSIGHT}
            markedKey={SAMPLE_WEEKS.at(-1)?.key}
          />
          <LineChart
            title="Sample weigh-ins"
            summary="Thirty sample days with a weight on two days out of three, with the sentence about the latest one."
            series={[
              {
                id: "weight",
                label: "Weight",
                points: DAILY_WEIGHTS,
                tone: "strong",
              },
            ]}
            domain={{ from: sampleDay(30), to: sampleDay(59) }}
            cursor="days"
            missingValueText="No weigh-in"
            size="md"
            insight={SAMPLE_LINE_INSIGHT}
            markedDate={DAILY_WEIGHTS.at(-1)?.date}
            formatValue={formatWeight}
          />
        </div>
      </GuideGroup>
      <GuideGroup label="BarChart · small, without a limit · empty">
        <div className={styles["chartPair"]}>
          <BarChart
            title="Sample alcohol energy per week"
            summary="Eight sample weeks of kilocalories from alcohol."
            bars={SAMPLE_ENERGY}
            size="sm"
          />
          <BarChart
            title="Sample bars, one period"
            summary="One period only: the chart cannot be drawn yet."
            bars={SAMPLE_WEEKS.slice(0, 1)}
            size="sm"
          />
        </div>
      </GuideGroup>
      <GuideGroup label="BarChart · small, limit line and a note under the plot">
        <div className={styles["chartPair"]}>
          <BarChart
            title="Sample · 8 weeks"
            summary="Eight sample weeks of alcoholic drinks against a max of 7 drinks."
            bars={SAMPLE_WEEKS}
            size="sm"
            limit={{ value: 7, label: "Max 7" }}
            note="5.1 drinks a week on average · max kept in 6 of 8 weeks"
          />
        </div>
      </GuideGroup>
      <GuideGroup label="TrendChart · compact line without value axis, dashed marker on the latest point · fewer than two points">
        <div className={styles["chartPair"]}>
          <TrendChart
            summary="Sample weights over sixty days, from 101 kg to 95.6 kg."
            points={SAMPLE_WEIGHTS}
          />
          <TrendChart
            summary="One sample weight only: the trend cannot be drawn yet."
            points={SAMPLE_WEIGHTS.slice(0, 1)}
            emptyMessage="Log two weights to see the journey"
          />
        </div>
      </GuideGroup>
      <GuideGroup label="BarChart · stacked segments with a legend · floating ranges">
        <div className={styles["chartPair"]}>
          <BarChart
            title="Sample nights by stage"
            summary="Ten sample nights split into deep, REM, light and awake time."
            bars={SAMPLE_NIGHTS}
            size="sm"
            aside={<ChartLegend label="Sample stages" items={SAMPLE_STAGES} />}
          />
          <BarChart
            title="Sample daily ranges"
            summary="Ten sample days, each bar running from the lowest to the highest value."
            bars={SAMPLE_RANGES}
            size="sm"
          />
        </div>
      </GuideGroup>
      <GuideGroup label="ProgressBar · default, over the limit, unknown">
        <div className={styles["controlSample"]}>
          <ProgressBar
            label="Weight journey"
            value="27 %"
            fraction={0.2698}
            detail="111.5 → 103 → 80 kg"
          />
          <ProgressBar
            label="Alcohol this week"
            value="9 of 7 max"
            fraction={9 / 7}
            tone="over"
            detail="4.5 L of beer · 3 of 5 alcohol-free days"
            badges={[
              {
                direction: "negative",
                label: "2 over your max",
                trend: "none",
              },
            ]}
          />
          <ProgressBar
            label="Weight journey"
            value="–"
            fraction={null}
            detail="No target weight"
          />
        </div>
      </GuideGroup>
      <GuideGroup label="ProgressBar · badges before the detail: neutral below the max, good news stated">
        <div className={styles["controlSample"]}>
          <ProgressBar
            label="Alcohol this week"
            value="3 of 7 max"
            fraction={3 / 7}
            detail="1.5 L of beer · 4 of 5 alcohol-free days"
            badges={[
              {
                direction: "positive",
                label: "Fewer drinks than last week",
                trend: "none",
              },
            ]}
          />
          <ProgressBar
            label="Alcohol in Week 45"
            value="0 of 7 max"
            fraction={0}
            badges={[
              {
                direction: "positive",
                label: "2nd alcohol-free week in a row",
                trend: "none",
              },
              {
                direction: "positive",
                label: "7 alcohol-free days",
                trend: "none",
              },
            ]}
          />
        </div>
      </GuideGroup>
      <GuideGroup label="ProgressBar · inline detail beside the label · muted">
        <div className={styles["controlSample"]}>
          <ProgressBar
            label="Running this week"
            value="18.4 of 20 km"
            fraction={0.92}
            detail="3 runs · 1.6 km left"
            layout="inline"
          />
          <ProgressBar
            label="Alcohol energy this week"
            value="645 kcal · 0.08 kg"
            fraction={0.4}
            tone="muted"
            detail="vs same days last week · Water instead of beer this year: −6 kg"
          />
        </div>
      </GuideGroup>
      <GuideGroup label="ProgressBar · text in place of the track · criteria panel on hover or focus">
        <div className={styles["controlSample"]}>
          <ProgressBar
            label="Sample pillar"
            value="0 / 300"
            fraction={null}
            detail="No data source yet"
            layout="inline"
            placeholder="Not tracked yet"
          />
          <ProgressBar
            label="Health"
            value="236 / 400"
            fraction={236 / 400}
            detail="Sleep, alcohol, running, weight, gym"
            layout="inline"
            breakdown={{
              title: "Health · last 30 days of habits",
              rows: [
                { label: "Sleep", value: "78 / 100" },
                { label: "Alcohol", value: "68 / 100" },
                { label: "Running", value: "40 / 100" },
                { label: "Weight plan", value: "50 / 100" },
              ],
            }}
          />
        </div>
      </GuideGroup>
      <GuideGroup label="DeltaBadge · every color and arrow">
        <div className={styles["row"]}>
          {SAMPLE_BADGES.map((delta) => (
            <DeltaBadge key={delta.label} delta={delta} />
          ))}
        </div>
      </GuideGroup>
      <GuideGroup label="KpiStrip">
        <KpiStrip
          label="Sample week against the previous one"
          items={[
            {
              label: "Alcohol",
              value: "4",
              unit: "drinks",
              delta: {
                direction: "positive",
                label: "−2 drinks · −33.3 %",
                trend: "down",
              },
              comparison: "6 drinks last week",
            },
            {
              label: "Alcohol energy",
              value: "1,760",
              unit: "kcal",
              secondary: "· 0.23 kg",
              delta: {
                direction: "negative",
                label: "+320 kcal",
                trend: "up",
              },
              comparison: "1,440 kcal last week",
            },
            {
              label: "Weight change",
              value: "−0.6",
              unit: "kg",
              tone: "positive",
              comparison: "−0.4 kg last week",
            },
            { label: "Logged days", value: "4", unit: "days" },
          ]}
        />
      </GuideGroup>
      <GuideGroup label="PageHeader">
        <PageHeader
          icon={<AreaMarker area="body" size="md" />}
          title="Sample area"
          actions={
            <Button variant="secondary" onClick={ignoreClick}>
              Edit goals
            </Button>
          }
        >
          <span>97.2 kg</span>
          <DeltaBadge
            delta={{ direction: "positive", label: "−0.3 kg", trend: "down" }}
          />
        </PageHeader>
      </GuideGroup>
      <GuideGroup label="EmptySurface">
        <EmptySurface
          message="No Garmin data yet. Sync Garmin to import it."
          size="sm"
        />
      </GuideGroup>
      <GuideGroup label="RecordList">
        <RecordList
          label="Sample records"
          items={[
            {
              key: "birthday",
              lead: "Sat 7 Nov",
              title: "Birthday at Lea's",
              detail: "22:00–02:30, ends next day",
            },
            {
              key: "concert",
              lead: "Fri 30 Oct",
              title: "Concert",
              detail: "From 20:00",
            },
            { key: "dinner", lead: "Sat 17 Oct", title: "Dinner with friends" },
          ]}
        />
      </GuideGroup>
    </GuideSection>
  );
}
