import {
  SCORE_WINDOW_DAYS,
  type ScoreBuildUp,
  type ScoreCriterion,
  type ScoreCriterionKey,
  type ScoreHistoryResponse,
  type ScorePillar,
  type ScorePillarKey,
  type ScoreResponse,
  type ScoreWeek,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import {
  formatCountChange,
  formatLongDate,
  formatPointsOutOf,
  formatHomeUpkeep,
  formatWeeklyHabit,
  pointsOutOfParts,
} from "../../style";
import type {
  HeroCardProps,
  KpiDelta,
  ProgressBarProps,
  ProgressBreakdown,
  ProgressBreakdownRow,
  TimePoint,
} from "../../ui";
import { NO_VALUE } from "./day-kpis";

export const SCORE_HISTORY_WEEKS = 26;
export const SCORE_LABEL = "Evolution score";
export const SCORE_PERIOD = "last 30 days of habits";
export const SCORE_CHANGE_PERIOD = `over the ${SCORE_PERIOD}`;
export const NOT_TRACKED = "Not tracked yet";
export const NO_DATA_SOURCE = "No data source yet";
export const NO_SCORE_HISTORY = "No score history yet";

export interface HeroSources {
  readonly score: ScoreResponse | undefined;
  readonly history: ScoreHistoryResponse | undefined;
  readonly buildUp?: ScoreBuildUp | null | undefined;
}

export function scoreBuildUpLine(buildUp: ScoreBuildUp): string {
  return `Your score builds up over the ${String(buildUp.days)} days after your fresh start (day ${String(buildUp.day)} of ${String(buildUp.days)}).`;
}

export interface HeroChart {
  readonly summary: string;
  readonly points: readonly TimePoint[];
  readonly emptyMessage: string;
}

export interface Hero {
  readonly card: Omit<HeroCardProps, "children">;
  readonly chart: HeroChart;
}

export interface PillarText {
  readonly label: string;
  readonly description: string;
}

const PILLAR_ORDER: readonly ScorePillarKey[] = [
  "health",
  "learning",
  "social",
];

export const PILLAR_TEXT: Readonly<Record<ScorePillarKey, PillarText>> = {
  health: {
    label: "Health",
    description: "Sleep, alcohol, running, weight, gym, home",
  },
  learning: {
    label: "Learning",
    description: "English, reading, vocabulary",
  },
  social: { label: "Social", description: "People seen" },
};

const CRITERION_LABELS: Readonly<Record<ScoreCriterionKey, string>> = {
  sleep: "Sleep",
  alcohol: "Alcohol",
  running: "Running",
  weight: "Weight plan",
  gym: "Gym",
  homeUpkeep: "Home upkeep",
  englishEpisodes: "English episodes",
  reading: "Reading",
  vocabulary: "Vocabulary",
  outings: "Outings",
};

function criterionRow(criterion: ScoreCriterion): ProgressBreakdownRow {
  const row = {
    label: CRITERION_LABELS[criterion.key],
    value: formatPointsOutOf(criterion.points, criterion.maximum),
  };
  switch (criterion.key) {
    case "gym":
    case "englishEpisodes":
    case "reading":
    case "vocabulary":
    case "outings":
      return {
        ...row,
        detail: formatWeeklyHabit(
          criterion.key,
          criterion.inputs.count,
          criterion.inputs.weeklyTarget,
          SCORE_WINDOW_DAYS,
        ),
      };
    case "homeUpkeep":
      return criterion.inputs.tracked
        ? { ...row, detail: formatHomeUpkeep(criterion.inputs) }
        : { ...row, value: NOT_TRACKED };
    default:
      return row;
  }
}

export function changeDelta(change: number): KpiDelta {
  if (change === 0) {
    return { direction: "neutral", trend: "flat", label: formatCountChange(0) };
  }
  return change > 0
    ? { direction: "positive", trend: "up", label: formatCountChange(change) }
    : {
        direction: "negative",
        trend: "down",
        label: formatCountChange(change),
      };
}

export function breakdownOf(
  pillar: ScorePillar,
  label: string,
): ProgressBreakdown {
  if (pillar.state === "not_tracked") {
    return { title: label, rows: [], note: NO_DATA_SOURCE };
  }
  return {
    title: `${label} · ${SCORE_PERIOD}`,
    rows: pillar.criteria.map(criterionRow),
  };
}

function pillarBar(pillar: ScorePillar): ProgressBarProps {
  const { label, description } = PILLAR_TEXT[pillar.key];
  const bar = {
    label,
    detail: description,
    breakdown: breakdownOf(pillar, label),
  };
  return pillar.state === "not_tracked"
    ? { ...bar, value: NOT_TRACKED, fraction: null, missing: true }
    : {
        ...bar,
        ...pointsOutOfParts(pillar.points, pillar.maximum),
        fraction: pillar.points / pillar.maximum,
      };
}

function loadingBar(key: ScorePillarKey): ProgressBarProps {
  const { label, description } = PILLAR_TEXT[key];
  return { label, detail: description, value: NO_VALUE, fraction: null };
}

function heroCard(score: ScoreResponse | undefined): Hero["card"] {
  if (score === undefined) {
    return {
      label: SCORE_LABEL,
      value: NO_VALUE,
      bars: PILLAR_ORDER.map(loadingBar),
    };
  }
  return {
    label: SCORE_LABEL,
    value: String(score.total),
    unit: `/ ${String(score.maximum)}`,
    delta: changeDelta(score.change),
    comparison: SCORE_CHANGE_PERIOD,
    bars: score.pillars.map(pillarBar),
  };
}

function scoredOn({ date, total }: ScoreWeek): string {
  return `${String(total)} on ${formatLongDate(toLocalDate(date))}`;
}

function heroChart(history: ScoreHistoryResponse | undefined): HeroChart {
  const weeks = history?.weeks ?? [];
  const first = weeks.at(0);
  const latest = weeks.at(-1);
  if (
    first === undefined ||
    latest === undefined ||
    first === latest ||
    weeks.every((week) => week.total === 0)
  ) {
    return {
      points: [],
      summary: "Not enough score history to draw the trend yet.",
      emptyMessage: history === undefined ? NO_VALUE : NO_SCORE_HISTORY,
    };
  }
  return {
    points: weeks.map(({ date, total }) => ({
      date: toLocalDate(date),
      value: total,
    })),
    summary: `Evolution score per week over ${String(weeks.length)} weeks: from ${scoredOn(first)} to ${scoredOn(latest)}.`,
    emptyMessage: NO_SCORE_HISTORY,
  };
}

export function hero(sources: HeroSources): Hero {
  const card = heroCard(sources.score);
  return {
    card:
      sources.buildUp == null
        ? card
        : { ...card, note: scoreBuildUpLine(sources.buildUp) },
    chart: heroChart(sources.history),
  };
}
