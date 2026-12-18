import {
  STATISTICS_ADJUSTMENT_MINIMUM_DAYS,
  STATISTICS_AREA_OF_SERIES,
  STATISTICS_COMPARISON_MINIMUM_DAYS,
  STATISTICS_PROGRESS_MINIMUM_DAYS,
  STATISTICS_PROGRESS_WINDOW_DAYS,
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
import { formatStatisticAverage } from "../../style";
import type { OverlayArea } from "../../ui";
import { daysText, type AnsweredPeriod } from "./insights-period";
import { HABIT_LABELS } from "./reading-choices";
import { SERIES_GROUPS, SERIES_LABELS } from "./series-catalogue";

export const DRIVERS_QUESTION = "What goes with a better or worse";
export const BEST_DAYS_QUESTION = "What is different on my best days for";
export const AFTERMATH_QUESTION = "What the days look like after";
export const PROGRESS_QUESTION = "What has changed since I started";
export const DRIVERS_TITLE = "Habits compared";
export const BEST_DAYS_TITLE = "Best days against worst days";
export const AFTERMATH_TITLE = "Day by day after the trigger";
export const PROGRESS_TITLE = "First days against last days";
export const ADD_OUTCOME = "Add outcome";
export const UNCERTAIN = "Uncertain";
export const UNCHANGED = "Unchanged";
export const NO_AVERAGE = "–";
export const TOGETHER_LABEL = "Measured together with the sleep score";

export const INTERVAL_NOTE =
  "The range under a difference is its 90 % interval. When it crosses zero, the line reads Uncertain. Even so, about one line in ten can look clear by chance.";
export const ADJUSTED_INTERVAL_NOTE =
  "The range under a difference is its 95 % interval. A line reads Uncertain when its range crosses zero, or when chance alone could give it among all the lines shown together.";
export const ADJUSTED_DIFFERENCE_NOTE =
  "Differences leave out the slow trend and the weekday habit of each series; averages keep them.";
export const DRIVERS_NOTE = `A habit is compared with the night and the day that follow it, from ${String(STATISTICS_COMPARISON_MINIMUM_DAYS)} days on each side.`;
export const BEST_DAYS_NOTE =
  "Best and worst days are the top and the bottom quarter, as near as days with the same value allow. Habits are those of the day before.";
export const AFTERMATH_NOTE =
  "Each difference is against baseline days: no trigger on the day nor on the three days before. Days count from the last trigger. The color fades with the size of the difference.";
export const PROGRESS_NOTE = `The first ${String(STATISTICS_PROGRESS_WINDOW_DAYS)} days against the last ${String(STATISTICS_PROGRESS_WINDOW_DAYS)}, from ${String(STATISTICS_PROGRESS_MINIMUM_DAYS)} values on each side.`;

export const DAY_COLUMNS = [
  "Trigger day",
  "Next day",
  "Day after",
  "Third day",
] as const;

const BEST_DAYS = "Best days";
const WORST_DAYS = "Worst days";

const VERDICT_LABELS: Partial<Record<StatisticsVerdict, string>> = {
  better: "Better",
  worse: "Worse",
  changed: "Changed",
};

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
): GroupView {
  return {
    average:
      average === null
        ? NO_AVERAGE
        : formatStatisticAverage(average, STATISTICS_UNIT_OF_SERIES[key]),
    days: daysText(days),
  };
}

export interface NeededDays {
  readonly group: StatisticsGroup;
  readonly place: string;
}

export function neededText(
  groups: readonly NeededDays[],
  minimumDays = STATISTICS_COMPARISON_MINIMUM_DAYS,
): string {
  const missing = groups
    .map(({ group, place }) => ({ days: minimumDays - group.days, place }))
    .filter(({ days }) => days > 0)
    .map(({ days, place }, index) =>
      index === 0
        ? `${String(days)} more ${days === 1 ? "day" : "days"} ${place}`
        : `${String(days)} ${place}`,
    );
  return missing.length === 0
    ? `Needs ${String(STATISTICS_ADJUSTMENT_MINIMUM_DAYS)} days with a value`
    : `Needs ${missing.join(" and ")}`.trim();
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
): string {
  if (difference === null) {
    return needed;
  }
  if (difference.clear) {
    return difference.text;
  }
  return verdict === "unchanged" ? UNCHANGED : UNCERTAIN;
}

function comparisonView(line: ComparedLine): ComparisonView {
  const { key, label, area, measure, difference } = line;
  const verdict = line.verdict ?? null;
  return {
    key,
    label,
    area,
    moment: line.moment === undefined ? null : withCapital(line.moment),
    text: differenceText(line, verdict),
    detail: difference?.intervalText ?? null,
    clear: difference?.clear === true,
    verdict,
    verdictLabel: verdict === null ? null : (VERDICT_LABELS[verdict] ?? null),
    first: groupView(measure, line.first),
    second: groupView(measure, line.second),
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

export function driversGroups({
  habits,
  measure,
}: StatisticsDriversResponse): readonly ComparisonGroup[] {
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
        comparisonView({
          key: habit,
          label: HABIT_LABELS[habit],
          area,
          measure,
          difference,
          first: after,
          second: without,
          needed: neededText([
            { group: after, place: "with it" },
            { group: without, place: "without it" },
          ]),
          bar: difference === null ? null : barView(difference, farthest),
        }),
      ),
    ),
  ];
}

export function skippedText({
  skipped,
  measure,
}: Pick<StatisticsDriversResponse, "skipped" | "measure">): string | null {
  return skipped.length === 0
    ? null
    : `Not compared, as measured together with ${SERIES_LABELS[measure]}: ${skipped.map((habit) => HABIT_LABELS[habit]).join(", ")}.`;
}

export function bestDaysGroups({
  series,
}: StatisticsBestDaysResponse): readonly ComparisonGroup[] {
  const linesOf = (together: boolean): readonly ComparisonView[] =>
    series
      .filter(({ measuredTogether }) => measuredTogether === together)
      .map(({ key, momentText, best, worst, difference }) =>
        comparisonView({
          key,
          label: SERIES_LABELS[key],
          area: STATISTICS_AREA_OF_SERIES[key],
          measure: key,
          moment: momentText,
          difference,
          first: best,
          second: worst,
          needed: neededText([
            { group: best, place: "among the best" },
            { group: worst, place: "among the worst" },
          ]),
        }),
      );
  const together = linesOf(true);
  return [
    ungrouped(linesOf(false)),
    ...(together.length === 0
      ? []
      : [
          {
            key: "together",
            label: TOGETHER_LABEL,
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

function limitTexts({ measure, best, worst }: BestDayGroups): {
  readonly best: string;
  readonly worst: string;
} | null {
  const name = SERIES_LABELS[measure].toLowerCase();
  return best === null || worst === null
    ? null
    : {
        best: `${name} ${String(best.limit)} or more`,
        worst: `${name} ${String(worst.limit)} or less`,
      };
}

export function bestDaysHeadings(
  groups: BestDayGroups | undefined,
): BestDaysHeadings {
  const limits = groups === undefined ? null : limitTexts(groups);
  return {
    first: limits === null ? BEST_DAYS : `${BEST_DAYS}, ${limits.best}`,
    second: limits === null ? WORST_DAYS : `${WORST_DAYS}, ${limits.worst}`,
    shortFirst: BEST_DAYS,
    shortSecond: WORST_DAYS,
  };
}

export function bestDaysCounts(groups: BestDayGroups): string | null {
  const limits = limitTexts(groups);
  return limits === null
    ? null
    : `${BEST_DAYS}: ${limits.best}, ${daysText(groups.best?.days ?? 0)}. ${WORST_DAYS}: ${limits.worst}, ${daysText(groups.worst?.days ?? 0)}.`;
}

export function progressGroups({
  areas,
}: StatisticsProgressResponse): readonly ComparisonGroup[] {
  return areas.map(({ area, series }) => ({
    key: area,
    label: SERIES_GROUPS.find((group) => group.area === area)?.label ?? null,
    area,
    lines: series.map(({ key, first, last, difference, verdict }) =>
      comparisonView({
        key,
        label: SERIES_LABELS[key],
        area,
        measure: key,
        difference,
        first,
        second: last,
        verdict,
        needed: neededText(
          [
            { group: first, place: "in the first 14" },
            { group: last, place: "in the last 14" },
          ],
          STATISTICS_PROGRESS_MINIMUM_DAYS,
        ),
      }),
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
): string {
  if (difference !== null) {
    return difference.clear ? difference.text : UNCERTAIN;
  }
  return neededText(
    after.days < STATISTICS_COMPARISON_MINIMUM_DAYS
      ? [{ group: after, place: "" }]
      : [{ group: baseline, place: "in the baseline" }],
  );
}

export function aftermathCells({
  baseline,
  cells,
}: StatisticsAftermathRow): readonly AftermathCellView[] {
  return cells.map((cell) => ({
    key: cell.momentText,
    moment: withCapital(cell.momentText),
    text: cellText(cell, baseline),
    detail: cell.difference?.intervalText ?? null,
    days: daysText(cell.after.days),
    clear: cell.difference?.clear === true,
    strength: cell.strength,
  }));
}

export function baselineText({
  outcome,
  baseline,
}: Pick<StatisticsAftermathRow, "outcome" | "baseline">): string {
  const { average, days } = groupView(outcome, baseline);
  return `Baseline ${average}, ${days}`;
}

export function triggerDaysText(days: number): string {
  return `Trigger found on ${daysText(days)}.`;
}

export function measuredTogetherText(label: string): string {
  return `Not compared: measured together with "${label}".`;
}
