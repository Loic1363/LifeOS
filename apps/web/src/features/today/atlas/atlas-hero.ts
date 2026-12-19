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
import type { AreaName, Wording } from "../../../style";
import type { KpiDelta, MarkerArea, RadarAxis } from "../../../ui";
import { NO_VALUE } from "../day-kpis";
import { changeDelta, hero, scoreBuildUpLine } from "../hero";
import { nextMilestone } from "../milestone";
import { biggestGain, PILLAR_AREAS, pillarRings } from "../source/source-hero";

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

export function levelComparison(level: ScoreLevel, wording: Wording): string {
  const words = wording.messages.today.score;
  if (level.current === level.earlier) {
    return words.sameLevel;
  }
  const earlier = words.levelInSentence(String(level.earlier));
  return level.current > level.earlier
    ? words.upFrom(earlier)
    : words.downFrom(earlier);
}

export function levelProgress(
  level: ScoreLevel,
  wording: Wording,
): LevelProgress {
  const words = wording.messages.today.score;
  return level.next === null
    ? { figure: words.highestLevel, rest: null }
    : {
        figure: words.points(level.next.points),
        rest: words.toLevel(words.levelInSentence(String(level.next.level))),
      };
}

function scoreChange(score: ScoreResponse, wording: Wording): KpiDelta {
  const words = wording.messages.today.score;
  const days = daysBetween(score.changeSince, score.date);
  const delta = changeDelta(score.change, wording);
  return { ...delta, label: words.changeInDays(delta.label, days) };
}

function pillarGain(score: ScoreResponse, wording: Wording): PillarGain | null {
  const { formatCountChange } = wording.formats;
  const words = wording.messages.today.score;
  const gain = biggestGain(score.pillars);
  return gain === null
    ? null
    : {
        pillar: words.pillars[gain.key].label,
        area: PILLAR_AREAS[gain.key],
        change: formatCountChange(gain.change),
      };
}

export function levelView(
  score: ScoreResponse | undefined,
  buildUp: ScoreBuildUp | null | undefined,
  wording: Wording,
): LevelView {
  const words = wording.messages.today.score;
  const note = buildUp == null ? null : scoreBuildUpLine(buildUp, wording);
  if (score === undefined) {
    return {
      label: words.label,
      level: words.level(NO_VALUE),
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
    label: words.label,
    level: words.level(String(score.level.current)),
    score: wording.formats.formatFigure(score.total),
    maximum: `/ ${wording.formats.formatFigure(score.maximum)}`,
    comparison: levelComparison(score.level, wording),
    progress: levelProgress(score.level, wording),
    change: scoreChange(score, wording),
    gain: pillarGain(score, wording),
    note,
    meter: {
      value: score.total,
      maximum: score.maximum,
      valueText: words.meter(
        score.total,
        score.maximum,
        words.levelInSentence(String(score.level.current)),
      ),
    },
  };
}

export function scoreTrend(
  history: ScoreHistoryResponse | undefined,
  wording: Wording,
): ScoreTrend {
  const { chart } = hero({ score: undefined, history }, wording);
  return {
    summary: chart.summary,
    values: chart.points.map((point) => point.value),
  };
}

export function radarView(
  score: ScoreResponse | undefined,
  wording: Wording,
): RadarView {
  const words = wording.messages.today.score;
  const rings = pillarRings(score, wording);
  return {
    summary: words.pillarsSummary(rings.map((ring) => ring.description)),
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
  wording: Wording,
): MilestoneLine | null {
  const milestone = nextMilestone(plan, today, wording);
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
