import {
  type ScoreHistoryResponse,
  type ScoreResponse,
  scoreHistoryResponseSchema,
  scoreResponseSchema,
} from "@lifeos/contracts";
import type { ScoreView } from "../../application/score/get-score.js";
import type { WeekScore } from "../../application/score/list-score-history.js";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import { formatIsoWeek } from "../../domain/calendar/iso-week.js";
import type {
  ScoreCriterion,
  ScorePillar,
} from "../../domain/score/evolution-score.js";
import { scoreLevel } from "../../domain/score/score-level.js";
import { wholePoints, wholeTotal } from "../../domain/score/whole-score.js";
import {
  optionalQuantityValue,
  optionalWeightValue,
  quantityValue,
} from "../precision/response-precision.js";

interface WholeCriterion {
  readonly key: ScoreCriterion["key"];
  readonly points: number;
  readonly maximum: number;
  readonly inputs: unknown;
}

interface WholePillar {
  readonly key: ScorePillar["key"];
  readonly points: number;
  readonly maximum: number;
  readonly state: ScorePillar["state"];
  readonly criteria: readonly WholeCriterion[];
}

function inputFields(criterion: ScoreCriterion): unknown {
  switch (criterion.key) {
    case "sleep":
      return {
        nights: criterion.inputs.nights,
        averageScore: optionalQuantityValue(criterion.inputs.averageScore),
      };
    case "alcohol":
      return {
        ...criterion.inputs,
        alcoholFreeDaysPerWeek: optionalQuantityValue(
          criterion.inputs.alcoholFreeDaysPerWeek,
        ),
      };
    case "running":
      return {
        distanceKm: quantityValue(criterion.inputs.distanceKm),
        runs: criterion.inputs.runs,
        weeklyGoalKm: optionalQuantityValue(criterion.inputs.weeklyGoalKm),
        targetKm: quantityValue(criterion.inputs.targetKm),
      };
    case "weight":
      return {
        headline: criterion.inputs.headline,
        weightKg: optionalWeightValue(criterion.inputs.weightKg),
        weightDate:
          criterion.inputs.weightDate === null
            ? null
            : formatCalendarDate(criterion.inputs.weightDate),
      };
    case "homeUpkeep":
      return criterion.inputs;
    case "gym":
    case "englishEpisodes":
    case "reading":
    case "vocabulary":
    case "outings":
      return {
        count: Math.round(criterion.inputs.count),
        weeklyTarget: criterion.inputs.weeklyTarget,
        cappedCount: quantityValue(criterion.inputs.cappedCount),
        windowTarget: quantityValue(criterion.inputs.windowTarget),
      };
  }
}

function wholeCriterion(criterion: ScoreCriterion): WholeCriterion {
  return {
    key: criterion.key,
    points: wholePoints(criterion.points),
    maximum: criterion.maximum,
    inputs: inputFields(criterion),
  };
}

function wholePillar(pillar: ScorePillar): WholePillar {
  const criteria = pillar.criteria.map(wholeCriterion);
  return {
    key: pillar.key,
    points: criteria.reduce((total, criterion) => total + criterion.points, 0),
    maximum: pillar.maximum,
    state: pillar.state,
    criteria,
  };
}

function totalOf(pillars: readonly WholePillar[]): number {
  return pillars.reduce((total, pillar) => total + pillar.points, 0);
}

function earlierPoints(
  earlier: readonly WholePillar[],
  key: ScorePillar["key"],
): number {
  return earlier.find((pillar) => pillar.key === key)?.points ?? 0;
}

export function toScoreResponse({ score, earlier }: ScoreView): ScoreResponse {
  const pillars = score.pillars.map(wholePillar);
  const earlierPillars = earlier.pillars.map(wholePillar);
  const total = totalOf(pillars);
  const earlierTotal = wholeTotal(earlier);
  return scoreResponseSchema.parse({
    date: formatCalendarDate(score.date),
    windowFrom: formatCalendarDate(score.window.from),
    total,
    maximum: score.maximum,
    change: total - earlierTotal,
    changeSince: formatCalendarDate(earlier.date),
    level: scoreLevel(total, earlierTotal),
    pillars: pillars.map((pillar) => ({
      ...pillar,
      change: pillar.points - earlierPoints(earlierPillars, pillar.key),
    })),
  });
}

export function toScoreHistoryResponse(
  weeks: readonly WeekScore[],
): ScoreHistoryResponse {
  return scoreHistoryResponseSchema.parse({
    weeks: weeks.map(({ week, date, score }) => ({
      week: formatIsoWeek(week),
      date: formatCalendarDate(date),
      total: wholeTotal(score),
      pillars: score.pillars
        .map(wholePillar)
        .map(({ key, points }) => ({ key, points })),
    })),
  });
}
