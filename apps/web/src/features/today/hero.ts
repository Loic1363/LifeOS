import {
  SCORE_WINDOW_DAYS,
  type ScoreBuildUp,
  type ScoreCriterion,
  type ScoreHistoryResponse,
  type ScorePillar,
  type ScorePillarKey,
  type ScoreResponse,
  type ScoreWeek,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import type { Wording } from "../../style";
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
export interface HeroSources {
  readonly score: ScoreResponse | undefined;
  readonly history: ScoreHistoryResponse | undefined;
  readonly buildUp?: ScoreBuildUp | null | undefined;
}

export function scoreBuildUpLine(
  buildUp: ScoreBuildUp,
  wording: Wording,
): string {
  const words = wording.messages.today.score;
  return words.buildUp(buildUp.day, buildUp.days);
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

const PILLAR_ORDER: readonly ScorePillarKey[] = [
  "health",
  "learning",
  "social",
];

function criterionRow(
  criterion: ScoreCriterion,
  wording: Wording,
): ProgressBreakdownRow {
  const { formatPointsOutOf, formatHomeUpkeep, formatWeeklyHabit } =
    wording.formats;
  const words = wording.messages.today.score;
  const row = {
    label: words.criteria[criterion.key],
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
        : { ...row, value: words.notTracked };
    default:
      return row;
  }
}

export function changeDelta(change: number, wording: Wording): KpiDelta {
  const { formatCountChange } = wording.formats;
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
  wording: Wording,
): ProgressBreakdown {
  const words = wording.messages.today.score;
  if (pillar.state === "not_tracked") {
    return { title: label, rows: [], note: words.noDataSource };
  }
  return {
    title: `${label} · ${words.period}`,
    rows: pillar.criteria.map((criterion) => criterionRow(criterion, wording)),
  };
}

function pillarBar(pillar: ScorePillar, wording: Wording): ProgressBarProps {
  const { pointsOutOfParts } = wording.formats;
  const words = wording.messages.today.score;
  const { label, description } = words.pillars[pillar.key];
  const bar = {
    label,
    detail: description,
    breakdown: breakdownOf(pillar, label, wording),
  };
  return pillar.state === "not_tracked"
    ? { ...bar, value: words.notTracked, fraction: null, missing: true }
    : {
        ...bar,
        ...pointsOutOfParts(pillar.points, pillar.maximum),
        fraction: pillar.points / pillar.maximum,
      };
}

function loadingBar(key: ScorePillarKey, wording: Wording): ProgressBarProps {
  const words = wording.messages.today.score;
  const { label, description } = words.pillars[key];
  return { label, detail: description, value: NO_VALUE, fraction: null };
}

function heroCard(
  score: ScoreResponse | undefined,
  wording: Wording,
): Hero["card"] {
  const words = wording.messages.today.score;
  if (score === undefined) {
    return {
      label: words.label,
      value: NO_VALUE,
      bars: PILLAR_ORDER.map((key) => loadingBar(key, wording)),
    };
  }
  return {
    label: words.label,
    value: wording.formats.formatFigure(score.total),
    unit: `/ ${wording.formats.formatFigure(score.maximum)}`,
    delta: changeDelta(score.change, wording),
    comparison: words.changePeriod,
    bars: score.pillars.map((pillar) => pillarBar(pillar, wording)),
  };
}

function scoredOn({ date, total }: ScoreWeek, wording: Wording): string {
  const { formatLongDate } = wording.formats;
  const words = wording.messages.today.score;
  return words.weekOn(total, formatLongDate(toLocalDate(date)));
}

function heroChart(
  history: ScoreHistoryResponse | undefined,
  wording: Wording,
): HeroChart {
  const words = wording.messages.today.score;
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
      summary: words.notEnoughHistory,
      emptyMessage: history === undefined ? NO_VALUE : words.noHistory,
    };
  }
  return {
    points: weeks.map(({ date, total }) => ({
      date: toLocalDate(date),
      value: total,
    })),
    summary: words.history(
      weeks.length,
      scoredOn(first, wording),
      scoredOn(latest, wording),
    ),
    emptyMessage: words.noHistory,
  };
}

export function hero(sources: HeroSources, wording: Wording): Hero {
  const card = heroCard(sources.score, wording);
  return {
    card:
      sources.buildUp == null
        ? card
        : { ...card, note: scoreBuildUpLine(sources.buildUp, wording) },
    chart: heroChart(sources.history, wording),
  };
}
