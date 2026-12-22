import {
  KCAL_PER_KG_BODY_WEIGHT,
  type CalendarDateText,
  type DaySummary,
  type WeekProgressResponse,
} from "@lifeos/contracts";
import { isoWeekOf, toLocalDate } from "../../../../data";
import type { Wording } from "../../../../style";
import {
  squaresFor,
  squareStepOf,
  type FigureChip,
  type SquareColumn,
} from "../../../../ui";
import { oneDecimal, total, weekColumns } from "../drinks-figures";
import { recentAverage, type PeriodAverage } from "../recent-averages";
import { averageChip, squareChip } from "./week-chips";

export type WeeklyView = "water" | "coffee" | "weight";

export interface WeeklyChart {
  readonly title: string;
  readonly summary: string;
  readonly columns: readonly SquareColumn[];
  readonly step: number;
  readonly rows: number;
  readonly chips: readonly FigureChip[];
}

interface WeeklyMeasure {
  readonly amount: (day: DaySummary) => number;
  readonly text: (value: number) => string;
  readonly label: (value: number) => string;
  readonly steps: readonly number[];
}

const GRAMS_PER_KILOGRAM = 1000;
const LEAST_ROWS = 4;
const MOST_SQUARES = 10;

export const gramsOfKilocalories = (kilocalories: number): number =>
  (kilocalories / KCAL_PER_KG_BODY_WEIGHT) * GRAMS_PER_KILOGRAM;

function measureOf(view: WeeklyView, { formats }: Wording): WeeklyMeasure {
  const grams = (value: number): string =>
    formats.formatAmount(Math.round(value), "g");
  switch (view) {
    case "water":
      return {
        amount: (day) => day.waterMl,
        text: (value) => formats.formatVolume(Math.round(value)),
        label: () => "",
        steps: [1000, 2000, 5000, 10000],
      };
    case "coffee":
      return {
        amount: (day) => day.coffeeCups,
        text: (value) => formats.formatCups(oneDecimal(value)),
        label: () => "",
        steps: [1, 2, 5, 10],
      };
    case "weight":
      return {
        amount: (day) => gramsOfKilocalories(day.alcoholicKcal),
        text: grams,
        label: (value) => formats.formatFigure(Math.round(value)),
        steps: [10, 20, 50, 100, 200, 500],
      };
  }
}

export interface WeekAmount {
  readonly value: number;
  readonly loggedDays: number;
}

export function weekAmountsOf(
  history: readonly DaySummary[],
  amount: (day: DaySummary) => number,
): ReadonlyMap<string, WeekAmount> {
  const weeks = new Map<string, WeekAmount>();
  for (const day of history) {
    const key = isoWeekOf(day.date);
    const sum = weeks.get(key) ?? { value: 0, loggedDays: 0 };
    weeks.set(key, {
      value: sum.value + amount(day),
      loggedDays: sum.loggedDays + (day.logged ? 1 : 0),
    });
  }
  return weeks;
}

export function completeWeeksAverage(
  amounts: ReadonlyMap<string, WeekAmount>,
  today: CalendarDateText | undefined,
): PeriodAverage | null {
  if (today === undefined) {
    return null;
  }
  const current = isoWeekOf(today);
  return recentAverage(
    [...amounts.entries()]
      .filter(([week, { loggedDays }]) => week < current && loggedDays > 0)
      .sort(([first], [second]) => first.localeCompare(second))
      .map(([, { value }]) => value),
  );
}

export interface WeeklySources {
  readonly weeks: readonly WeekProgressResponse[];
  readonly history: readonly DaySummary[];
  readonly today: CalendarDateText | undefined;
}

export function weeklyChartOf(
  view: WeeklyView,
  { weeks, history, today }: WeeklySources,
  wording: Wording,
): WeeklyChart {
  const { formats, messages } = wording;
  const words = messages.studioDrinksTabs;
  const measure = measureOf(view, wording);
  const amounts = weekAmountsOf(history, measure.amount);
  const amountOf = (week: WeekProgressResponse): WeekAmount =>
    amounts.get(week.isoWeek) ?? { value: 0, loggedDays: 0 };
  const columns = weekColumns(
    weeks,
    (week) => ({
      value: amountOf(week).value,
      label: measure.label(amountOf(week).value),
      text: measure.text(amountOf(week).value),
    }),
    wording,
  ).map((column): SquareColumn => ({
    ...column,
    detail: words.boxes.loggedDays(amounts.get(column.key)?.loggedDays ?? 0),
    mark:
      column.state === "in-progress"
        ? view === "weight"
          ? "energy-three"
          : "stretch"
        : view === "weight"
          ? "energy-two"
          : "met",
  }));
  const highest = Math.max(0, ...columns.map(({ value }) => value));
  const step = squareStepOf(highest, measure.steps, MOST_SQUARES);
  const first = weeks[0];
  const last = weeks.at(-1);
  const values = columns.map(({ value }) => value);
  return {
    title: words.weekly[view],
    summary:
      first === undefined || last === undefined
        ? messages.studioDrinks.summaries.none
        : words.weekly.summary(
            messages.studioDrinks.summaries.weeks(
              weeks.length,
              formats.formatDayMonth(toLocalDate(first.from)),
              formats.formatDayMonth(toLocalDate(last.to)),
            ),
            measure.text(total(values)),
            measure.text(values.at(-1) ?? 0),
          ),
    columns,
    step,
    rows: Math.max(LEAST_ROWS, squaresFor(highest, step)),
    chips: [
      ...averageChip(
        completeWeeksAverage(amounts, today),
        measure.text,
        wording,
      ),
      squareChip(measure.text(step), wording),
    ],
  };
}
