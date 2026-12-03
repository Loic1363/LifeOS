import type {
  CalendarDateText,
  RecordsResponse,
  ScoreBuildUp,
  ScoreHistoryResponse,
  ScorePillar,
  ScorePillarKey,
  ScoreResponse,
  ScoreWeek,
  WeightPlanResponse,
} from "@lifeos/contracts";
import { daysBetween, isoWeekStart, toLocalDate } from "../../../data";
import {
  areaNames,
  formatDayRange,
  formatLongDate,
  type AreaName,
} from "../../../style";
import type {
  KpiCardProps,
  KpiDelta,
  MilestoneCardProps,
  ProgressBreakdown,
  StackedAreaLayer,
  StackedAreaWeek,
} from "../../../ui";
import { NO_VALUE } from "../day-kpis";
import {
  breakdownOf,
  changeDelta,
  NO_SCORE_HISTORY,
  NOT_TRACKED,
  PILLAR_TEXT,
  SCORE_LABEL,
  scoreBuildUpLine,
} from "../hero";
import { milestoneCard } from "../milestone";
import { sourceRecords } from "./source-records";

export const SOURCE_PILLAR_ORDER: readonly ScorePillarKey[] = [
  "health",
  "social",
  "learning",
];

export const PILLAR_AREAS: Readonly<Record<ScorePillarKey, AreaName>> = {
  health: "body",
  social: "social",
  learning: "learning",
};

export const HISTORY_TITLE = "Evolution score per week by pillar";
export const TOTAL_LABEL = "Total";
export const BIGGEST_GAIN = "biggest gain";

const PERCENT = 100;

export interface ScoreGain {
  readonly label: string;
  readonly delta: KpiDelta;
}

export interface ScoreSummary {
  readonly label: string;
  readonly value: number | null;
  readonly maximumText: string | null;
  readonly change: KpiDelta | null;
  readonly period: string;
  readonly gain: ScoreGain | null;
  readonly note: string | null;
}

export interface PillarRingView {
  readonly key: ScorePillarKey;
  readonly label: string;
  readonly area: AreaName;
  readonly fraction: number | null;
  readonly percentText: string;
  readonly pointsText: string;
  readonly description: string;
  readonly breakdown: ProgressBreakdown | null;
}

export interface ScoreLayers {
  readonly layers: readonly StackedAreaLayer[];
  readonly weeks: readonly StackedAreaWeek[];
  readonly summary: string;
  readonly emptyMessage: string;
}

export interface KeyFigure {
  readonly area: AreaName;
  readonly kpi: KpiCardProps;
}

export interface SourceMilestoneSources {
  readonly plan: WeightPlanResponse | undefined;
  readonly records: RecordsResponse | undefined;
  readonly today: CalendarDateText | undefined;
}

function pillarOf(
  pillars: readonly ScorePillar[],
  key: ScorePillarKey,
): ScorePillar | undefined {
  return pillars.find((pillar) => pillar.key === key);
}

export function biggestGain(
  pillars: readonly ScorePillar[],
): ScorePillar | null {
  let best: ScorePillar | null = null;
  for (const key of SOURCE_PILLAR_ORDER) {
    const pillar = pillarOf(pillars, key);
    if (pillar !== undefined && pillar.change > 0) {
      if (best === null || pillar.change > best.change) {
        best = pillar;
      }
    }
  }
  return best;
}

export function scoreSummary(
  score: ScoreResponse | undefined,
  buildUp: ScoreBuildUp | null | undefined,
): ScoreSummary {
  const note = buildUp == null ? null : scoreBuildUpLine(buildUp);
  if (score === undefined) {
    return {
      label: SCORE_LABEL,
      value: null,
      maximumText: null,
      change: null,
      period: "",
      gain: null,
      note,
    };
  }
  const gain = biggestGain(score.pillars);
  return {
    label: SCORE_LABEL,
    value: score.total,
    maximumText: `/ ${String(score.maximum)}`,
    change: changeDelta(score.change),
    period: `in ${String(daysBetween(score.changeSince, score.date))} days`,
    gain:
      gain === null
        ? null
        : {
            label: PILLAR_TEXT[gain.key].label,
            delta: changeDelta(gain.change),
          },
    note,
  };
}

function loadingRing(key: ScorePillarKey): PillarRingView {
  const { label } = PILLAR_TEXT[key];
  return {
    key,
    label,
    area: PILLAR_AREAS[key],
    fraction: null,
    percentText: NO_VALUE,
    pointsText: NO_VALUE,
    description: label,
    breakdown: null,
  };
}

function pillarRing(pillar: ScorePillar): PillarRingView {
  const { label } = PILLAR_TEXT[pillar.key];
  const area = PILLAR_AREAS[pillar.key];
  const breakdown = breakdownOf(pillar, label);
  if (pillar.state === "not_tracked") {
    return {
      key: pillar.key,
      label,
      area,
      fraction: null,
      percentText: NO_VALUE,
      pointsText: NOT_TRACKED,
      description: `${label}, ${NOT_TRACKED.toLowerCase()}`,
      breakdown,
    };
  }
  const fraction = pillar.points / pillar.maximum;
  const percent = Math.round(fraction * PERCENT);
  return {
    key: pillar.key,
    label,
    area,
    fraction,
    percentText: `${String(percent)}%`,
    pointsText: `${String(pillar.points)} / ${String(pillar.maximum)}`,
    description: `${label}, ${String(pillar.points)} of ${String(pillar.maximum)} points, ${String(percent)}%`,
    breakdown,
  };
}

export function pillarRings(
  score: ScoreResponse | undefined,
): readonly PillarRingView[] {
  return SOURCE_PILLAR_ORDER.map((key) => {
    const pillar =
      score === undefined ? undefined : pillarOf(score.pillars, key);
    return pillar === undefined ? loadingRing(key) : pillarRing(pillar);
  });
}

function pointsOf(week: ScoreWeek, key: ScorePillarKey): number {
  return week.pillars.find((pillar) => pillar.key === key)?.points ?? 0;
}

function weekLabel(week: ScoreWeek): string {
  return formatDayRange(
    toLocalDate(isoWeekStart(week.week)),
    toLocalDate(week.date),
  );
}

export function scoreLayers(
  history: ScoreHistoryResponse | undefined,
): ScoreLayers {
  const weeks = history?.weeks ?? [];
  const first = weeks.at(0);
  const latest = weeks.at(-1);
  const layers = SOURCE_PILLAR_ORDER.map((key) => ({
    key,
    label: PILLAR_TEXT[key].label,
    area: PILLAR_AREAS[key],
  }));
  return {
    layers,
    weeks: weeks.map((week) => ({
      date: toLocalDate(week.date),
      label: weekLabel(week),
      values: SOURCE_PILLAR_ORDER.map((key) => pointsOf(week, key)),
    })),
    summary:
      first === undefined || latest === undefined || first === latest
        ? "Not enough score history to draw the pillars yet."
        : `Evolution score per week over ${String(weeks.length)} weeks, Health, Social and Learning stacked: from ${String(first.total)} on ${formatLongDate(toLocalDate(first.date))} to ${String(latest.total)} on ${formatLongDate(toLocalDate(latest.date))}.`,
    emptyMessage: history === undefined ? NO_VALUE : NO_SCORE_HISTORY,
  };
}

function isAreaName(marker: KpiCardProps["marker"]): marker is AreaName {
  return areaNames.some((area) => area === marker);
}

export function withOneContextLine(kpi: KpiCardProps): KpiCardProps {
  if (kpi.note === undefined) {
    return kpi;
  }
  const figure = { ...kpi };
  delete figure.delta;
  delete figure.comparison;
  return figure;
}

export function keyFigures(
  kpis: readonly KpiCardProps[],
): readonly KeyFigure[] {
  return kpis.flatMap((kpi) =>
    isAreaName(kpi.marker)
      ? [{ area: kpi.marker, kpi: withOneContextLine(kpi) }]
      : [],
  );
}

export function sourceMilestoneCard(
  sources: SourceMilestoneSources,
  span: HeroSpan,
): MilestoneCardProps {
  const { highlights, fit } = sourceRecords(
    sources.records,
    sources.today,
    span,
  );
  return {
    ...milestoneCard(sources),
    highlights,
    highlightsFit: fit,
    track: "thick",
    separated: false,
  };
}

export type HeroSpan = "wide" | "regular" | "narrow";

export function heroSpanAt(
  width: number,
  limits: { readonly heroWide: number; readonly heroNarrow: number },
): HeroSpan {
  if (width >= limits.heroWide) {
    return "wide";
  }
  return width > 0 && width < limits.heroNarrow ? "narrow" : "regular";
}
