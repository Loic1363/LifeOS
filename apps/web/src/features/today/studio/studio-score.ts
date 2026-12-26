import type {
  ScorePillar,
  ScorePillarKey,
  ScoreResponse,
} from "@lifeos/contracts";
import { daysBetween } from "../../../data";
import type { AreaName, Wording } from "../../../style";
import { NO_VALUE } from "../day-kpis";
import { PILLAR_AREAS, SOURCE_PILLAR_ORDER } from "../source/source-hero";

const PERCENT = 100;

export interface PillarRow {
  readonly key: ScorePillarKey;
  readonly label: string;
  readonly area: AreaName;
  readonly fraction: number | null;
  readonly points: string;
  readonly share: string;
  readonly change: string | null;
  readonly summary: string;
}

export interface ScoreCentre {
  readonly score: number | null;
  readonly scoreText: string;
  readonly line: string;
  readonly summary: string;
}

function changeDaysOf(score: ScoreResponse): number {
  return daysBetween(score.changeSince, score.date);
}

function rowOf(
  key: ScorePillarKey,
  pillar: ScorePillar | undefined,
  days: number,
  wording: Wording,
): PillarRow {
  const { formatCountChange, formatFigure, formatShare } = wording.formats;
  const words = wording.messages.studioToday.score;
  const label = wording.messages.today.score.pillars[key].label;
  const area = PILLAR_AREAS[key];
  if (pillar === undefined || pillar.state === "not_tracked") {
    const notTracked = wording.messages.today.score.notTracked;
    return {
      key,
      label,
      area,
      fraction: null,
      points: pillar === undefined ? NO_VALUE : notTracked,
      share: NO_VALUE,
      change: null,
      summary: pillar === undefined ? label : `${label}: ${notTracked}`,
    };
  }
  const fraction = pillar.maximum <= 0 ? 0 : pillar.points / pillar.maximum;
  const share = formatShare(Math.round(fraction * PERCENT));
  const change = formatCountChange(pillar.change);
  const points = formatFigure(pillar.points);
  const maximum = formatFigure(pillar.maximum);
  return {
    key,
    label,
    area,
    fraction,
    points: words.points(points, maximum),
    share,
    change,
    summary: words.rowSummary(label, points, maximum, share, change, days),
  };
}

export function pillarRows(
  score: ScoreResponse | undefined,
  wording: Wording,
): readonly PillarRow[] {
  const days = score === undefined ? 0 : changeDaysOf(score);
  return SOURCE_PILLAR_ORDER.map((key) =>
    rowOf(
      key,
      score?.pillars.find((pillar) => pillar.key === key),
      days,
      wording,
    ),
  );
}

export function scoreCentre(
  score: ScoreResponse | undefined,
  rows: readonly PillarRow[],
  wording: Wording,
): ScoreCentre {
  const { formatCountChange, formatFigure } = wording.formats;
  const words = wording.messages.studioToday.score;
  if (score === undefined) {
    return {
      score: null,
      scoreText: NO_VALUE,
      line: words.centreWithoutChange(NO_VALUE),
      summary: wording.messages.today.score.label,
    };
  }
  const level = formatFigure(score.level.current);
  const scoreText = formatFigure(score.total);
  return {
    score: score.total,
    scoreText,
    line: words.centre(
      level,
      formatCountChange(score.change),
      changeDaysOf(score),
    ),
    summary: words.ringsSummary(
      scoreText,
      formatFigure(score.maximum),
      rows.map((row) => row.summary),
    ),
  };
}
