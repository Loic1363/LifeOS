import {
  SCORE_HIGHEST_LEVEL,
  type CalendarDateText,
  type ScoreBuildUp,
  type ScoreHistoryResponse,
  type ScoreLevel,
  type ScoreResponse,
  type WeightPlanResponse,
} from "@lifeos/contracts";
import { daysBetween } from "../../../data";
import { formatCountChange, type AreaName } from "../../../style";
import type { KpiDelta, MarkerArea, RadarAxis } from "../../../ui";
import { NO_VALUE } from "../day-kpis";
import {
  changeDelta,
  hero,
  PILLAR_TEXT,
  SCORE_LABEL,
  scoreBuildUpLine,
} from "../hero";
import { nextMilestone } from "../milestone";
import { biggestGain, PILLAR_AREAS, pillarRings } from "../source/source-hero";

export const LEVEL_WORD = "Level";
export const HIGHEST_LEVEL_TEXT = "Highest level";
export const SAME_LEVEL_TEXT = "same level as a month ago";
export const BIGGEST_GAIN_TEXT = "Biggest gain this month:";
export const NEXT_MILESTONE_TEXT = "Next milestone:";
export const PILLARS_SUMMARY = "Pillars of the evolution score";
export const SCORE_SEGMENTS = SCORE_HIGHEST_LEVEL;

export interface LevelProgress {
  readonly figure: string;
  readonly rest: string | null;
}

export interface PillarGain {
  readonly pillar: string;
  readonly area: AreaName;
  readonly change: string;
}

export interface LevelView {
  readonly label: string;
  readonly level: string;
  readonly score: string;
  readonly maximum: string | null;
  readonly comparison: string | null;
  readonly progress: LevelProgress | null;
  readonly change: KpiDelta | null;
  readonly gain: PillarGain | null;
  readonly note: string | null;
  readonly meter: {
    readonly value: number | null;
    readonly maximum: number;
    readonly valueText: string | null;
  };
}

export interface ScoreTrend {
  readonly summary: string;
  readonly values: readonly number[];
}

export interface RadarView {
  readonly summary: string;
  readonly axes: readonly RadarAxis[];
}

export interface MilestoneLine {
  readonly title: string;
  readonly marker: MarkerArea;
  readonly fraction: number;
  readonly valueText: string;
  readonly figure: string | null;
  readonly rest: string;
}

export function levelText(level: number): string {
  return `${LEVEL_WORD} ${String(level)}`;
}

export function pointsText(points: number): string {
  return points === 1 ? "1 point" : `${String(points)} points`;
}

export function levelComparison(level: ScoreLevel): string {
  if (level.current === level.earlier) {
    return SAME_LEVEL_TEXT;
  }
  const direction = level.current > level.earlier ? "up" : "down";
  return `${direction} from ${levelText(level.earlier).toLowerCase()} a month ago`;
}

export function levelProgress(level: ScoreLevel): LevelProgress {
  return level.next === null
    ? { figure: HIGHEST_LEVEL_TEXT, rest: null }
    : {
        figure: pointsText(level.next.points),
        rest: `to ${levelText(level.next.level).toLowerCase()}`,
      };
}

function scoreChange(score: ScoreResponse): KpiDelta {
  const days = daysBetween(score.changeSince, score.date);
  const delta = changeDelta(score.change);
  return { ...delta, label: `${delta.label} in ${String(days)} days` };
}

function pillarGain(score: ScoreResponse): PillarGain | null {
  const gain = biggestGain(score.pillars);
  return gain === null
    ? null
    : {
        pillar: PILLAR_TEXT[gain.key].label,
        area: PILLAR_AREAS[gain.key],
        change: formatCountChange(gain.change),
      };
}

export function levelView(
  score: ScoreResponse | undefined,
  buildUp: ScoreBuildUp | null | undefined,
): LevelView {
  const note = buildUp == null ? null : scoreBuildUpLine(buildUp);
  if (score === undefined) {
    return {
      label: SCORE_LABEL,
      level: `${LEVEL_WORD} ${NO_VALUE}`,
      score: NO_VALUE,
      maximum: null,
      comparison: null,
      progress: null,
      change: null,
      gain: null,
      note,
      meter: { value: null, maximum: SCORE_SEGMENTS, valueText: null },
    };
  }
  return {
    label: SCORE_LABEL,
    level: levelText(score.level.current),
    score: String(score.total),
    maximum: `/ ${String(score.maximum)}`,
    comparison: levelComparison(score.level),
    progress: levelProgress(score.level),
    change: scoreChange(score),
    gain: pillarGain(score),
    note,
    meter: {
      value: score.total,
      maximum: score.maximum,
      valueText: `${String(score.total)} of ${String(score.maximum)}, ${levelText(score.level.current).toLowerCase()}`,
    },
  };
}

export function scoreTrend(
  history: ScoreHistoryResponse | undefined,
): ScoreTrend {
  const { chart } = hero({ score: undefined, history });
  return {
    summary: chart.summary,
    values: chart.points.map((point) => point.value),
  };
}

export function radarView(score: ScoreResponse | undefined): RadarView {
  const rings = pillarRings(score);
  return {
    summary: `${PILLARS_SUMMARY}: ${rings.map((ring) => ring.description).join("; ")}`,
    axes: rings.map((ring) => ({
      key: ring.key,
      label: ring.label,
      area: ring.area,
      fraction: ring.fraction,
      valueText: ring.percentText,
      detailText: ring.pointsText,
    })),
  };
}

export function milestoneLine(
  plan: WeightPlanResponse | undefined,
  today: CalendarDateText | undefined,
): MilestoneLine | null {
  const milestone = nextMilestone(plan, today);
  if (milestone === undefined) {
    return null;
  }
  const remaining = milestone.remaining ?? { text: milestone.detail };
  return {
    title: milestone.title,
    marker: milestone.marker ?? "neutral",
    fraction: milestone.fraction,
    valueText: milestone.valueText,
    figure: remaining.figure ?? null,
    rest:
      remaining.estimate === undefined
        ? remaining.text
        : `${remaining.text}, ${remaining.estimate}`,
  };
}
