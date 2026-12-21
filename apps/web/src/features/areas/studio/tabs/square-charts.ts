import type {
  DaySummary,
  GoalsResponse,
  WeekProgressResponse,
} from "@lifeos/contracts";
import { toLocalDate } from "../../../../data";
import type { Wording } from "../../../../style";
import {
  squaresFor,
  squareStepOf,
  type MatrixMark,
  type SquareColumn,
} from "../../../../ui";
import {
  alcoholFreePerWeek,
  dailyFigureOf,
  energyPerWeek,
  type WeekChart,
} from "../drinks-figures";
import type { PeriodAverage } from "../recent-averages";

export interface SquareChart {
  readonly columns: readonly SquareColumn[];
  readonly step: number;
  readonly rows: number;
}

const DAYS_OF_A_WEEK = 7;
const LEAST_ROWS = 4;
const ENERGY_STEPS = [100, 250, 500, 1000, 2000, 5000] as const;
const MOST_ENERGY_SQUARES = 8;
const DAILY_STEPS = {
  water: [250, 500, 1000],
  coffee: [1, 2, 5],
  soda: [250, 500, 1000],
} as const;
const MOST_DAILY_SQUARES = 12;

function sizesOf(
  columns: readonly { readonly value: number }[],
  steps: readonly number[],
  most: number,
): Pick<SquareChart, "step" | "rows"> {
  const highest = Math.max(0, ...columns.map(({ value }) => value));
  const step = squareStepOf(highest, steps, most);
  return { step, rows: Math.max(LEAST_ROWS, squaresFor(highest, step)) };
}

export function freeDaysSquares(
  weeks: readonly WeekProgressResponse[],
  goals: GoalsResponse | undefined,
  average: PeriodAverage | null,
  wording: Wording,
): SquareChart & Pick<WeekChart, "summary"> {
  const { columns, summary } = alcoholFreePerWeek(
    weeks,
    goals,
    average,
    wording,
  );
  const target = goals?.weeklyAlcoholFreeDays ?? null;
  const markOf = (days: number, inProgress: boolean): MatrixMark => {
    if (inProgress) {
      return "stretch";
    }
    return target !== null && days >= target ? "met" : "free";
  };
  return {
    step: 1,
    rows: DAYS_OF_A_WEEK,
    columns: columns.map((column) => ({
      ...column,
      mark: markOf(column.value, column.state === "in-progress"),
    })),
    summary,
  };
}

export function energySquares(
  weeks: readonly WeekProgressResponse[],
  wording: Wording,
): SquareChart & Pick<WeekChart, "summary"> {
  const { columns, summary } = energyPerWeek(weeks, wording);
  return {
    ...sizesOf(columns, ENERGY_STEPS, MOST_ENERGY_SQUARES),
    columns: columns.map((column) => ({
      ...column,
      mark: column.state === undefined ? "energy-two" : "energy-three",
    })),
    summary,
  };
}

export function dailySquares(
  view: "water" | "coffee" | "soda",
  days: readonly DaySummary[],
  wording: Wording,
): SquareChart {
  const { formats } = wording;
  const { value, text } = dailyFigureOf(view, wording);
  const columns = days.map((day, index): SquareColumn => {
    const date = toLocalDate(day.date);
    return {
      key: day.date,
      label: formats.formatDayMonth(date),
      title: formats.formatDate(date),
      value: value(day),
      valueLabel: "",
      valueText: text(value(day)),
      mark: index === days.length - 1 ? "stretch" : "met",
    };
  });
  return {
    ...sizesOf(columns, DAILY_STEPS[view], MOST_DAILY_SQUARES),
    columns,
  };
}

export function dailyPartsOf(
  view: "water" | "coffee",
  day: DaySummary | undefined,
  { formats }: Wording,
): { readonly value: string; readonly unit: string } {
  return view === "water"
    ? formats.volumeParts(day?.waterMl ?? 0)
    : formats.cupsParts(day?.coffeeCups ?? 0);
}
