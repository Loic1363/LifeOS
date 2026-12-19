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
import { areaNames, type AreaName, type Wording } from "../../../style";
import type {
  KpiCardProps,
  KpiDelta,
  MilestoneCardProps,
  ProgressBreakdown,
  StackedAreaLayer,
  StackedAreaWeek,
} from "../../../ui";
import { NO_VALUE } from "../day-kpis";
import { breakdownOf, changeDelta, scoreBuildUpLine } from "../hero";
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
  wording: Wording,
): ScoreSummary {
  const words = wording.messages.today.score;
  const note = buildUp == null ? null : scoreBuildUpLine(buildUp, wording);
  if (score === undefined) {
    return {
      label: words.label,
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
    label: words.label,
    value: score.total,
    maximumText: `/ ${wording.formats.formatFigure(score.maximum)}`,
    change: changeDelta(score.change, wording),
    period: words.inDays(daysBetween(score.changeSince, score.date)),
    gain:
      gain === null
        ? null
        : {
            label: words.pillars[gain.key].label,
            delta: changeDelta(gain.change, wording),
          },
    note,
  };
}

function loadingRing(key: ScorePillarKey, wording: Wording): PillarRingView {
  const words = wording.messages.today.score;
  const { label } = words.pillars[key];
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

function pillarRing(pillar: ScorePillar, wording: Wording): PillarRingView {
  const { formatShare } = wording.formats;
  const words = wording.messages.today.score;
  const { label } = words.pillars[pillar.key];
  const area = PILLAR_AREAS[pillar.key];
  const breakdown = breakdownOf(pillar, label, wording);
  if (pillar.state === "not_tracked") {
    return {
      key: pillar.key,
      label,
      area,
      fraction: null,
      percentText: NO_VALUE,
      pointsText: words.notTracked,
      description: words.pillarNotTracked(label),
      breakdown,
    };
  }
  const fraction = pillar.points / pillar.maximum;
  const percentText = formatShare(Math.round(fraction * PERCENT));
  return {
    key: pillar.key,
    label,
    area,
    fraction,
    percentText,
    pointsText: `${String(pillar.points)} / ${String(pillar.maximum)}`,
    description: words.pillarPoints(
      label,
      pillar.points,
      pillar.maximum,
      percentText,
    ),
    breakdown,
  };
}

export function pillarRings(
  score: ScoreResponse | undefined,
  wording: Wording,
): readonly PillarRingView[] {
  return SOURCE_PILLAR_ORDER.map((key) => {
    const pillar =
      score === undefined ? undefined : pillarOf(score.pillars, key);
    return pillar === undefined
      ? loadingRing(key, wording)
      : pillarRing(pillar, wording);
  });
}

function pointsOf(week: ScoreWeek, key: ScorePillarKey): number {
  return week.pillars.find((pillar) => pillar.key === key)?.points ?? 0;
}

function scoredOn({ date, total }: ScoreWeek, wording: Wording): string {
  const { formatLongDate } = wording.formats;
  const words = wording.messages.today.score;
  return words.weekOn(total, formatLongDate(toLocalDate(date)));
}

function weekLabel(week: ScoreWeek, wording: Wording): string {
  const { formatDayRange } = wording.formats;
  return formatDayRange(
    toLocalDate(isoWeekStart(week.week)),
    toLocalDate(week.date),
  );
}

export function scoreLayers(
  history: ScoreHistoryResponse | undefined,
  wording: Wording,
): ScoreLayers {
  const words = wording.messages.today.score;
  const weeks = history?.weeks ?? [];
  const first = weeks.at(0);
  const latest = weeks.at(-1);
  const layers = SOURCE_PILLAR_ORDER.map((key) => ({
    key,
    label: words.pillars[key].label,
    area: PILLAR_AREAS[key],
  }));
  return {
    layers,
    weeks: weeks.map((week) => ({
      date: toLocalDate(week.date),
      label: weekLabel(week, wording),
      values: SOURCE_PILLAR_ORDER.map((key) => pointsOf(week, key)),
    })),
    summary:
      first === undefined || latest === undefined || first === latest
        ? words.notEnoughPillars
        : words.stackedHistory(
            weeks.length,
            scoredOn(first, wording),
            scoredOn(latest, wording),
          ),
    emptyMessage: history === undefined ? NO_VALUE : words.noHistory,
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
  wording: Wording,
): MilestoneCardProps {
  const { highlights, fit } = sourceRecords(
    sources.records,
    sources.today,
    span,
    wording,
  );
  return {
    ...milestoneCard(sources, wording),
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
