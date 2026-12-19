import {
  STATISTICS_ADJUSTMENT_MINIMUM_DAYS,
  STATISTICS_AREA_OF_SERIES,
  STATISTICS_COMPARISON_MINIMUM_DAYS,
  STATISTICS_PROGRESS_MINIMUM_DAYS,
  STATISTICS_UNIT_OF_SERIES,
  type StatisticsAftermathCell,
  type StatisticsAftermathRow,
  type StatisticsBestDaysResponse,
  type StatisticsDifference,
  type StatisticsDriversResponse,
  type StatisticsGroup,
  type StatisticsProgressResponse,
  type StatisticsSeriesKey,
  type StatisticsVerdict,
} from "@lifeos/contracts";
import type { Wording } from "../../style";
import type { OverlayArea } from "../../ui";
import type { AnsweredPeriod } from "./insights-period";
import { areaGroupLabel, seriesLabel } from "./series-catalogue";
import { toolsOf, type Messages } from "../../language";

export const NO_AVERAGE = "–";
export interface GroupView {
  readonly average: string;
  readonly days: string;
}

export interface BarView {
  readonly from: number;
  readonly size: number;
  readonly low: number;
  readonly high: number;
}

export interface ComparisonView {
  readonly key: string;
  readonly label: string;
  readonly area: OverlayArea;
  readonly moment: string | null;
  readonly text: string;
  readonly detail: string | null;
  readonly clear: boolean;
  readonly verdict: StatisticsVerdict | null;
  readonly verdictLabel: string | null;
  readonly first: GroupView;
  readonly second: GroupView;
  readonly bar: BarView | null;
}

export interface ComparisonGroup {
  readonly key: string;
  readonly label: string | null;
  readonly area: OverlayArea | null;
  readonly lines: readonly ComparisonView[];
}

export type CountedPeriod = Pick<
  StatisticsDriversResponse,
  "start" | "to" | "days"
>;

export function sinceStart({ start, to, days }: CountedPeriod): AnsweredPeriod {
  return { asked: null, start, from: start, to, days };
}

export function withCapital(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

export function groupView(
  key: StatisticsSeriesKey,
  { average, days }: StatisticsGroup,
  wording: Wording,
): GroupView {
  const { formatStatisticAverage } = wording.formats;
  const words = wording.messages.statistics;
  return {
    average:
      average === null
        ? NO_AVERAGE
        : formatStatisticAverage(average, STATISTICS_UNIT_OF_SERIES[key]),
    days: words.days(days),
  };
}

type NeededPlace = Parameters<
  Messages["statistics"]["readings"]["needs"]
>[0][number]["place"];

export interface NeededDays {
  readonly group: StatisticsGroup;
  readonly place: NeededPlace;
}

export function neededText(
  groups: readonly NeededDays[],
  minimumDays: number,
  wording: Wording,
): string {
  const words = wording.messages.statistics;
  const missing = groups
    .map(({ group, place }) => ({ days: minimumDays - group.days, place }))
    .filter(({ days }) => days > 0);
  return missing.length === 0
    ? words.readings.needsValues(STATISTICS_ADJUSTMENT_MINIMUM_DAYS)
    : words.readings.needs(missing);
}

interface ComparedLine {
  readonly key: string;
  readonly label: string;
  readonly area: OverlayArea;
  readonly measure: StatisticsSeriesKey;
  readonly moment?: string;
  readonly difference: StatisticsDifference | null;
  readonly first: StatisticsGroup;
  readonly second: StatisticsGroup;
  readonly needed: string;
  readonly verdict?: StatisticsVerdict;
  readonly bar?: BarView | null;
}

function differenceText(
  { difference, needed }: Pick<ComparedLine, "difference" | "needed">,
  verdict: StatisticsVerdict | null,
  wording: Wording,
): string {
  const words = wording.messages.statistics;
  if (difference === null) {
    return needed;
  }
  if (difference.clear) {
    return difference.text;
  }
  return verdict === "unchanged"
    ? words.readings.unchanged
    : words.readings.uncertain;
}

function verdictLabel(
  verdict: StatisticsVerdict | null,
  wording: Wording,
): string | null {
  const words = wording.messages.statistics;
  const labels: Partial<Record<StatisticsVerdict, string>> =
    words.readings.verdicts;
  return verdict === null ? null : (labels[verdict] ?? null);
}

function comparisonView(line: ComparedLine, wording: Wording): ComparisonView {
  const { key, label, area, measure, difference } = line;
  const verdict = line.verdict ?? null;
  return {
    key,
    label,
    area,
    moment: line.moment === undefined ? null : withCapital(line.moment),
    text: differenceText(line, verdict, wording),
    detail: difference?.intervalText ?? null,
    clear: difference?.clear === true,
    verdict,
    verdictLabel: verdictLabel(verdict, wording),
    first: groupView(measure, line.first, wording),
    second: groupView(measure, line.second, wording),
    bar: line.bar ?? null,
  };
}

function ungrouped(lines: readonly ComparisonView[]): ComparisonGroup {
  return { key: "all", label: null, area: null, lines };
}

export function barView(
  { value, low, high }: Pick<StatisticsDifference, "value" | "low" | "high">,
  farthest: number,
): BarView {
  const placeOf = (amount: number): number =>
    farthest === 0 ? 0.5 : 0.5 + amount / farthest / 2;
  return {
    from: Math.min(placeOf(0), placeOf(value)),
    size: Math.abs(placeOf(value) - placeOf(0)),
    low: placeOf(low),
    high: placeOf(high),
  };
}

export function driversGroups(
  { habits, measure }: StatisticsDriversResponse,
  wording: Wording,
): readonly ComparisonGroup[] {
  const words = wording.messages.statistics;
  const farthest = Math.max(
    0,
    ...habits.flatMap(({ difference }) =>
      difference === null
        ? []
        : [difference.value, difference.low, difference.high].map(Math.abs),
    ),
  );
  return [
    ungrouped(
      habits.map(({ habit, area, after, without, difference }) =>
        comparisonView(
          {
            key: habit,
            label: words.habits[habit],
            area,
            measure,
            difference,
            first: after,
            second: without,
            needed: neededText(
              [
                { group: after, place: "withIt" },
                { group: without, place: "withoutIt" },
              ],
              STATISTICS_COMPARISON_MINIMUM_DAYS,
              wording,
            ),
            bar: difference === null ? null : barView(difference, farthest),
          },
          wording,
        ),
      ),
    ),
  ];
}

export function skippedText(
  { skipped, measure }: Pick<StatisticsDriversResponse, "skipped" | "measure">,
  wording: Wording,
): string | null {
  const words = wording.messages.statistics;
  return skipped.length === 0
    ? null
    : words.drivers.skipped(
        seriesLabel(measure, wording),
        skipped.map((habit) => words.habits[habit]),
      );
}

export function bestDaysGroups(
  { series }: StatisticsBestDaysResponse,
  wording: Wording,
): readonly ComparisonGroup[] {
  const words = wording.messages.statistics;
  const linesOf = (together: boolean): readonly ComparisonView[] =>
    series
      .filter(({ measuredTogether }) => measuredTogether === together)
      .map(({ key, momentText, best, worst, difference }) =>
        comparisonView(
          {
            key,
            label: seriesLabel(key, wording),
            area: STATISTICS_AREA_OF_SERIES[key],
            measure: key,
            moment: momentText,
            difference,
            first: best,
            second: worst,
            needed: neededText(
              [
                { group: best, place: "amongBest" },
                { group: worst, place: "amongWorst" },
              ],
              STATISTICS_COMPARISON_MINIMUM_DAYS,
              wording,
            ),
          },
          wording,
        ),
      );
  const together = linesOf(true);
  return [
    ungrouped(linesOf(false)),
    ...(together.length === 0
      ? []
      : [
          {
            key: "together",
            label: words.bestDays.together,
            area: null,
            lines: together,
          },
        ]),
  ];
}

type BestDayGroups = Pick<
  StatisticsBestDaysResponse,
  "measure" | "best" | "worst"
>;

interface BestDaysHeadings {
  readonly first: string;
  readonly second: string;
  readonly shortFirst: string;
  readonly shortSecond: string;
}

function limitTexts(
  { measure, best, worst }: BestDayGroups,
  wording: Wording,
): {
  readonly best: string;
  readonly worst: string;
} | null {
  const { figure } = toolsOf(wording.language);
  const words = wording.messages.statistics;
  const name = seriesLabel(measure, wording);
  return best === null || worst === null
    ? null
    : {
        best: words.bestDays.atLeast(name, figure(best.limit)),
        worst: words.bestDays.atMost(name, figure(worst.limit)),
      };
}

export function bestDaysHeadings(
  groups: BestDayGroups | undefined,
  wording: Wording,
): BestDaysHeadings {
  const {
    best: bestTitle,
    worst: worstTitle,
    heading,
  } = wording.messages.statistics.bestDays;
  const limits = groups === undefined ? null : limitTexts(groups, wording);
  return {
    first: limits === null ? bestTitle : heading(bestTitle, limits.best),
    second: limits === null ? worstTitle : heading(worstTitle, limits.worst),
    shortFirst: bestTitle,
    shortSecond: worstTitle,
  };
}

export function bestDaysCounts(
  groups: BestDayGroups,
  wording: Wording,
): string | null {
  const words = wording.messages.statistics;
  const limits = limitTexts(groups, wording);
  return limits === null
    ? null
    : words.bestDays.counts(
        limits.best,
        groups.best?.days ?? 0,
        limits.worst,
        groups.worst?.days ?? 0,
      );
}

export function progressGroups(
  { areas }: StatisticsProgressResponse,
  wording: Wording,
): readonly ComparisonGroup[] {
  return areas.map(({ area, series }) => ({
    key: area,
    label: areaGroupLabel(area, wording),
    area,
    lines: series.map(({ key, first, last, difference, verdict }) =>
      comparisonView(
        {
          key,
          label: seriesLabel(key, wording),
          area,
          measure: key,
          difference,
          first,
          second: last,
          verdict,
          needed: neededText(
            [
              { group: first, place: "inFirstDays" },
              { group: last, place: "inLastDays" },
            ],
            STATISTICS_PROGRESS_MINIMUM_DAYS,
            wording,
          ),
        },
        wording,
      ),
    ),
  }));
}

export interface AftermathCellView {
  readonly key: string;
  readonly moment: string;
  readonly text: string;
  readonly detail: string | null;
  readonly days: string;
  readonly clear: boolean;
  readonly strength: number;
}

function cellText(
  { after, difference }: StatisticsAftermathCell,
  baseline: StatisticsGroup,
  wording: Wording,
): string {
  const words = wording.messages.statistics;
  if (difference !== null) {
    return difference.clear ? difference.text : words.readings.uncertain;
  }
  return neededText(
    after.days < STATISTICS_COMPARISON_MINIMUM_DAYS
      ? [{ group: after, place: "inAll" }]
      : [{ group: baseline, place: "inBaseline" }],
    STATISTICS_COMPARISON_MINIMUM_DAYS,
    wording,
  );
}

export function aftermathCells(
  { baseline, cells }: StatisticsAftermathRow,
  wording: Wording,
): readonly AftermathCellView[] {
  const words = wording.messages.statistics;
  return cells.map((cell) => ({
    key: cell.momentText,
    moment: withCapital(cell.momentText),
    text: cellText(cell, baseline, wording),
    detail: cell.difference?.intervalText ?? null,
    days: words.days(cell.after.days),
    clear: cell.difference?.clear === true,
    strength: cell.strength,
  }));
}

export function baselineText(
  { outcome, baseline }: Pick<StatisticsAftermathRow, "outcome" | "baseline">,
  wording: Wording,
): string {
  const words = wording.messages.statistics;
  const { average } = groupView(outcome, baseline, wording);
  return words.aftermath.baseline(average, baseline.days);
}
