import type {
  AlcoholFreeStretchResponse,
  CalendarDateText,
  RecordsResponse,
  ScoreHistoryResponse,
  ScorePillar,
  ScoreResponse,
  WeightPlanResponse,
} from "@lifeos/contracts";
import { addDays, isoWeekOf } from "../../data";
import type { KpiCardProps } from "../../ui";
import type { TodayHeroProps } from "../today/today-hero";

export const HERO_SAMPLE_TODAY: CalendarDateText = "2026-11-29";
const HERO_SAMPLE_WEEKS = 26;
const DAYS_PER_WEEK = 7;
const SAMPLE_NOW = new Date("2026-11-29T20:40:00.000Z");

function samplePillar(
  key: ScorePillar["key"],
  points: number,
  maximum: number,
  change: number,
): ScorePillar {
  return { key, points, maximum, state: "tracked", change, criteria: [] };
}

export const HERO_SAMPLE_SCORE: ScoreResponse = {
  date: HERO_SAMPLE_TODAY,
  windowFrom: "2026-10-31",
  total: 307,
  maximum: 1000,
  change: 141,
  changeSince: "2026-10-30",
  level: { current: 3, earlier: 1, next: { level: 4, points: 93 } },
  pillars: [
    samplePillar("health", 159, 400, 63),
    samplePillar("learning", 8, 300, 18),
    samplePillar("social", 140, 300, 60),
  ],
};

function rising(start: number, end: number, index: number): number {
  const share = index / (HERO_SAMPLE_WEEKS - 1);
  return Math.round(start + (end - start) * share * share);
}

export const HERO_SAMPLE_HISTORY: ScoreHistoryResponse = {
  weeks: Array.from({ length: HERO_SAMPLE_WEEKS }, (_, index) => {
    const date = addDays(
      HERO_SAMPLE_TODAY,
      (index - HERO_SAMPLE_WEEKS + 1) * DAYS_PER_WEEK,
    );
    const health = rising(80, 159, index);
    const social = rising(50, 140, index);
    const learning = rising(5, 8, index);
    return {
      week: isoWeekOf(date),
      date,
      total: health + social + learning,
      pillars: [
        { key: "health", points: health },
        { key: "learning", points: learning },
        { key: "social", points: social },
      ],
    };
  }),
};

export const HERO_SAMPLE_STRETCH: AlcoholFreeStretchResponse = {
  state: "counting",
  currentStretchStart: "2026-11-29T18:56:24.000Z",
  countedFrom: "last_drink",
  lastDrinkDay: HERO_SAMPLE_TODAY,
  longestStretch: {
    start: "2026-11-19T19:00:00.000Z",
    end: "2026-11-24T23:00:00.000Z",
  },
};

export const HERO_SAMPLE_PLAN: WeightPlanResponse = {
  plan: null,
  headline: null,
  points: [],
  journey: {
    startDate: "2026-06-01",
    startWeightKg: 111.5,
    latestDate: HERO_SAMPLE_TODAY,
    latestWeightKg: 99.7,
    targetWeightKg: 80,
    progress: 0.37,
  },
  status: null,
  corridorToday: null,
  trend: {
    position: null,
    kgPerWeek: null,
    projectedDate: null,
    daysFromTargetDate: null,
    points: [],
  },
  nextThreshold: {
    thresholdKg: 95,
    fromKg: 102,
    remainingKg: 4.7,
    progress: 0.33,
    estimatedDate: "2027-07-29",
  },
};

export const HERO_SAMPLE_RECORDS: RecordsResponse = {
  longestRun: { activityId: 1, date: "2026-05-01", distanceM: 10000 },
  bestSleep: { date: "2026-11-27", score: 87 },
  longestStreak: { days: 55 },
  lowestWeight: { date: "2026-11-24", weightKg: 99.4 },
  mostSteps: { date: "2026-10-18", steps: 21430 },
  bestRunningWeek: { date: "2026-11-15", distanceM: 24600 },
  mostGymSessions: { date: "2026-11-08", sessions: 4 },
};

export const HERO_SAMPLE_KPIS: readonly KpiCardProps[] = [
  {
    label: "Weight",
    marker: "body",
    value: "99.7",
    unit: "kg",
    delta: { direction: "positive", trend: "down", label: "2.1 kg" },
    comparison: "this week",
  },
  {
    label: "Sleep score",
    marker: "sleep",
    value: "62",
    delta: { direction: "negative", trend: "down", label: "5" },
    comparison: "vs 7-day average",
  },
  {
    label: "Steps",
    marker: "activity",
    value: "5,254",
    comparison: "so far today",
  },
  {
    label: "Resting heart rate",
    marker: "heart",
    value: "58",
    unit: "bpm",
    delta: { direction: "neutral", trend: "flat", label: "0" },
    comparison: "vs last month",
  },
  {
    label: "Alcohol this week",
    marker: "drinks",
    value: "6",
    unit: "drinks",
    delta: { direction: "negative", trend: "up", label: "1 more" },
    comparison: "than last week",
  },
  {
    label: "Streak",
    marker: "neutral",
    value: "21",
    unit: "days",
    comparison: "7 days logged this week",
  },
];

const ignore = (): void => undefined;

export const HERO_SAMPLE: TodayHeroProps = {
  score: HERO_SAMPLE_SCORE,
  history: HERO_SAMPLE_HISTORY,
  buildUp: null,
  stretch: HERO_SAMPLE_STRETCH,
  plan: HERO_SAMPLE_PLAN,
  records: HERO_SAMPLE_RECORDS,
  today: HERO_SAMPLE_TODAY,
  kpis: HERO_SAMPLE_KPIS,
  entrance: "rest",
  now: () => SAMPLE_NOW,
  onEditLastDrink: ignore,
  onOpenArea: ignore,
};
