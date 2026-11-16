import type { ReactElement } from "react";
import type { AreaName } from "../../style";
import {
  DayTile,
  EntryCard,
  HeroCard,
  type DayTileProps,
  HighlightList,
  KpiCard,
  MilestoneCard,
  TrendChart,
  type EntryCardProps,
  type HighlightItem,
  type KpiCardProps,
  type Milestone,
  type ProgressBarProps,
  type TimePoint,
} from "../../ui";
import { PlanStatusStrip } from "../areas/PlanStatusStrip";
import type { BodyStatus } from "../areas/body-view";
import { GuideGroup, GuideSection } from "./guide-layout";
import styles from "./style-guide.module.css";

const TEXT_DELTA_SAMPLE: KpiCardProps = {
  label: "Alcohol this month",
  marker: "drinks",
  value: "6",
  unit: "drinks",
  delta: {
    direction: "positive",
    trend: "down",
    label: "−5 drinks · −45.5 %",
  },
  deltaStyle: "text",
  comparison: "11 drinks by 13 Oct",
};

const HEADLINE_SAMPLES: readonly BodyStatus[] = [
  {
    headline: "On track",
    headlineTone: "positive",
    rows: [{ label: "Current pace", value: "−0.64 kg/week" }],
    needsGoals: false,
  },
  {
    headline: "Catching up",
    headlineTone: "neutral",
    rows: [{ label: "Current pace", value: "−0.85 kg/week" }],
    needsGoals: false,
  },
  {
    headline: "Behind plan",
    headlineTone: "negative",
    rows: [{ label: "Current pace", value: "−0.12 kg/week" }],
    needsGoals: false,
  },
];

const SAMPLE_LINK = { label: "See details", href: "#entry-cards" };

const ENTRY_SAMPLES: Readonly<Record<AreaName, EntryCardProps>> = {
  body: {
    area: "body",
    title: "Weight",
    secondary: "78.4 kg at 07:15",
    link: SAMPLE_LINK,
  },
  sleep: {
    area: "sleep",
    title: "Night sleep",
    secondary: "23:10–06:52",
    link: SAMPLE_LINK,
  },
  activity: {
    area: "activity",
    title: "Morning run",
    secondary: "8.2 km in 46 min",
  },
  heart: {
    area: "heart",
    title: "Resting heart rate",
    secondary: "52 bpm",
  },
  drinks: {
    area: "drinks",
    title: "Water and coffee",
    secondary: "1.8 L, 2 coffees",
    link: SAMPLE_LINK,
  },
  social: {
    area: "social",
    title: "Social",
    secondary: "Shopping at Rive Gauche, 13:00–16:00 · with Romain",
  },
  learning: {
    area: "learning",
    title: "Learning",
    secondary: "2 episodes in English · 30 pages",
  },
  gym: {
    area: "gym",
    title: "Gym",
    secondary: "3 exercises · 9 sets",
  },
};

const DAY_TILE_SAMPLES: readonly DayTileProps[] = [
  { area: "body", title: "Weight", value: "101 kg" },
  {
    area: "sleep",
    title: "Sleep",
    value: "6 h 11 min",
    detail: "01:30 to 07:51",
  },
  {
    area: "activity",
    title: "Run",
    value: "10 km · 5:26 /km",
    detail: "09:00 to 09:54",
  },
  {
    area: "heart",
    title: "Heart",
    value: "52 to 176 bpm",
    detail: "lowest and highest",
  },
  {
    area: "drinks",
    title: "Drinks",
    value: "1 beer · 33 cl",
    detail: "Water 2.25 L · coffee 2 cups",
  },
  { area: "social", title: "Social", value: "No outing" },
  { area: "learning", title: "Learning", empty: "Not logged" },
  {
    area: "gym",
    title: "Gym",
    value: "Core and legs",
    detail: "19:15 · 9 sets · 20 min",
  },
  { title: "Mood and energy", value: "Mood 4/5 · Energy 2/5" },
];

const KPI_SAMPLES: readonly KpiCardProps[] = [
  {
    label: "Average sleep",
    marker: "sleep",
    value: "7.6",
    unit: "h",
    delta: { direction: "positive", label: "+4%" },
    comparison: "vs last week",
  },
  {
    label: "Daily steps",
    marker: "activity",
    value: "8,412",
    unit: "steps",
    delta: { direction: "negative", label: "−12%" },
    comparison: "vs last week",
  },
  {
    label: "Resting heart rate",
    marker: "heart",
    value: "52",
    unit: "bpm",
    delta: { direction: "neutral", label: "0%" },
    comparison: "vs last week",
  },
];

const DAY_KPI_SAMPLES: readonly KpiCardProps[] = [
  {
    label: "Weight",
    marker: "body",
    value: "101.7",
    unit: "kg",
    delta: { direction: "positive", label: "−0.8 kg", trend: "down" },
    comparison: "this week",
  },
  {
    label: "Steps",
    marker: "activity",
    value: "3,120",
    delta: { direction: "neutral", label: "so far today", trend: "none" },
  },
  {
    label: "Alcohol this week",
    marker: "drinks",
    value: "3",
    unit: "drinks",
    delta: {
      direction: "positive",
      label: "2 fewer than last week",
      trend: "down",
    },
    comparison: "4 of 5 alcohol-free days",
  },
  {
    label: "Streak",
    marker: "neutral",
    value: "5",
    unit: "days",
    comparison: "5 days logged this week",
  },
  {
    label: "Deep · REM",
    marker: "sleep",
    value: "1.4",
    unit: "h deep",
    secondFigure: { value: "1.6", unit: "h REM" },
  },
];

const NOT_LOGGED_SAMPLES: readonly KpiCardProps[] = [
  { label: "Weight", marker: "body", value: "–", placeholder: "Not logged" },
  {
    label: "Sleep score",
    marker: "sleep",
    value: "–",
    placeholder: "No data",
  },
];

const SCORE_PERIOD = "last 30 days of habits";

const HERO_PILLARS: readonly ProgressBarProps[] = [
  {
    label: "Health",
    value: "236 / 400",
    fraction: 236 / 400,
    detail: "Sleep, alcohol, running, weight, gym",
    breakdown: {
      title: `Health · ${SCORE_PERIOD}`,
      rows: [
        { label: "Sleep", value: "78 / 100" },
        { label: "Alcohol", value: "68 / 100" },
        { label: "Running", value: "40 / 100" },
        { label: "Weight plan", value: "50 / 100" },
      ],
    },
  },
  {
    label: "Learning",
    value: "172 / 300",
    fraction: 172 / 300,
    detail: "English, reading, vocabulary",
    breakdown: {
      title: `Learning · ${SCORE_PERIOD}`,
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
    value: "200 / 300",
    fraction: 200 / 300,
    detail: "People seen",
    breakdown: {
      title: `Social · ${SCORE_PERIOD}`,
      rows: [
        {
          label: "Outings",
          value: "200 / 300",
          detail: "7 outings in 30 days · 2 a week",
        },
      ],
    },
  },
];

const EMPTY_PILLARS: readonly ProgressBarProps[] = [
  {
    label: "Health",
    value: "0 / 400",
    fraction: 0,
    detail: "Sleep, alcohol, running, weight, gym",
  },
  {
    label: "Learning",
    value: "0 / 300",
    fraction: 0,
    detail: "English, reading, vocabulary",
  },
  {
    label: "Social",
    value: "0 / 300",
    fraction: 0,
    detail: "People seen",
  },
];

const SCORE_WEEKS = 26;
const SCORE_START = 352;
const SCORE_LATEST = 436;

const HERO_SCORES: readonly TimePoint[] = Array.from(
  { length: SCORE_WEEKS },
  (_, index) => {
    const elapsed = index / (SCORE_WEEKS - 1);
    return {
      date: new Date(2026, 4, 24 + index * 7),
      value: Math.round(
        SCORE_START +
          (SCORE_LATEST - SCORE_START) * elapsed +
          Math.sin(index / 2) * 14 * (1 - elapsed),
      ),
    };
  },
);

const SAMPLE_MILESTONE: Milestone = {
  marker: "body",
  title: "Under 100 kg",
  fraction: 0.852,
  valueText: "1.7 kg to go",
  detail: "1.7 kg to go · about 3 weeks at your pace",
};

const SAMPLE_RECORDS: readonly HighlightItem[] = [
  {
    key: "longest-run",
    marker: "activity",
    title: "Longest run · 12.4 km",
    detail: "Sun 8 Nov",
  },
  {
    key: "best-sleep",
    marker: "sleep",
    title: "Best sleep score in 30 nights · 91",
    detail: "Tue 3 Nov",
  },
  {
    key: "longest-streak",
    title: "Longest logging streak · 39 days",
  },
];

const ignoreOpen = (): void => undefined;

export function CardSection(): ReactElement {
  return (
    <GuideSection
      title="Cards"
      description="Entry cards carry the tint and edge of their area. KPI cards compare a number with the previous period."
    >
      <GuideGroup label="EntryCard · one per area, with and without link">
        <div id="entry-cards" className={styles["cardGrid"]}>
          {Object.values(ENTRY_SAMPLES).map((sample) => (
            <EntryCard key={sample.area} {...sample} />
          ))}
        </div>
      </GuideGroup>
      <GuideGroup label="EntryCard · several lines, neutral, opening, empty">
        <div className={styles["cardGrid"]}>
          <EntryCard
            area="drinks"
            title="Drinks"
            lines={["Water 1.5 L", "Coffee 2 cups", "Beer 1.5 L"]}
            openLabel="Sample: log drinks"
            onOpen={ignoreOpen}
          />
          <EntryCard
            title="Mood and energy"
            secondary="Mood 4/5 · Energy 2/5"
          />
          <EntryCard area="social" title="Social" empty="Not logged" />
          <EntryCard area="heart" title="Heart" empty="No Garmin data" />
        </div>
      </GuideGroup>
      <GuideGroup label="DayTile · top line and pale tint per area, value and one detail, plain answer, hatched when not logged, neutral, opening">
        <div className={styles["cardGrid"]}>
          {DAY_TILE_SAMPLES.map((sample) => (
            <DayTile key={sample.title} {...sample} />
          ))}
          <DayTile
            area="drinks"
            title="Drinks"
            value="No alcohol"
            detail="Water 50 cl"
            openLabel="Sample: log drinks"
            onOpen={ignoreOpen}
          />
        </div>
      </GuideGroup>
      <GuideGroup label="KpiCard · area square, positive, negative, neutral delta">
        <div className={styles["cardGrid"]}>
          {KPI_SAMPLES.map((sample) => (
            <KpiCard key={sample.label} {...sample} />
          ))}
        </div>
      </GuideGroup>
      <GuideGroup label="KpiCard · trend arrow, partial day, no arrow, no badge, two figures">
        <div className={styles["cardGrid"]}>
          {DAY_KPI_SAMPLES.map((sample) => (
            <KpiCard key={sample.label} {...sample} />
          ))}
        </div>
      </GuideGroup>
      <GuideGroup label="KpiCard · change as plain text inside a bordered card">
        <div className={styles["cardGrid"]}>
          <KpiCard {...TEXT_DELTA_SAMPLE} />
        </div>
      </GuideGroup>
      <GuideGroup label="Status strip · positive, neutral, negative headline, then its figures divided by hairlines">
        <div className={styles["column"]}>
          {HEADLINE_SAMPLES.map((status) => (
            <PlanStatusStrip
              key={status.headline}
              status={status}
              onEditGoals={ignoreOpen}
            />
          ))}
        </div>
      </GuideGroup>
      <GuideGroup label="KpiCard · not logged, no data">
        <div className={styles["cardGrid"]}>
          {NOT_LOGGED_SAMPLES.map((sample) => (
            <KpiCard key={sample.label} {...sample} />
          ))}
        </div>
      </GuideGroup>
      <GuideGroup label="HeroCard · evolution score out of 1000 with its change, pillars that open their criteria on hover or focus, compact trend">
        <HeroCard
          label="Evolution score"
          value="436"
          unit="/ 1000"
          delta={{ direction: "positive", label: "+38", trend: "up" }}
          comparison={SCORE_PERIOD}
          bars={HERO_PILLARS}
        >
          <TrendChart
            summary="Sample evolution scores from 352 up to 436 over 26 weeks."
            points={HERO_SCORES}
          />
        </HeroCard>
      </GuideGroup>
      <GuideGroup label="HeroCard · nothing logged yet">
        <HeroCard
          label="Evolution score"
          value="0"
          unit="/ 1000"
          delta={{ direction: "neutral", label: "0", trend: "flat" }}
          comparison={SCORE_PERIOD}
          bars={EMPTY_PILLARS}
        >
          <TrendChart
            summary="No sample score: the trend cannot be drawn yet."
            points={[]}
            emptyMessage="No score history yet"
          />
        </HeroCard>
      </GuideGroup>
      <GuideGroup label="MilestoneCard · milestone and records, records only, neither">
        <div className={styles["statusGrid"]}>
          <MilestoneCard
            label="Next milestone"
            milestone={SAMPLE_MILESTONE}
            highlightsLabel="Records"
            highlights={SAMPLE_RECORDS}
            empty="No milestone or record yet"
          />
          <MilestoneCard
            label="Next milestone"
            highlightsLabel="Records"
            highlights={SAMPLE_RECORDS}
            empty="No milestone or record yet"
          />
          <MilestoneCard
            label="Next milestone"
            highlightsLabel="Records"
            highlights={[]}
            empty="No milestone or record yet"
          />
        </div>
      </GuideGroup>
      <GuideGroup label="HighlightList · records with their area square and date">
        <div className={styles["controlSample"]}>
          <HighlightList label="Sample records" items={SAMPLE_RECORDS} />
        </div>
      </GuideGroup>
    </GuideSection>
  );
}
