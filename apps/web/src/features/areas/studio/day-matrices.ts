import type { AlcoholFreeStretchResponse, DaySummary } from "@lifeos/contracts";
import { addDays, isoWeekdayOf, toLocalDate } from "../../../data";
import type { Wording } from "../../../style";
import {
  AMOUNT_SCALE,
  amountMarkOf,
  drinksMarkOf,
  type DayMatrixProps,
  type MatrixMark,
  type LegendEntry,
  type MatrixDay,
} from "../../../ui";
import { dailyFigureOf, total } from "./drinks-figures";

export type MatrixView =
  "drinks" | "alcohol-free" | "water" | "coffee" | "soda" | "energy";

export type MatrixFigures = Omit<DayMatrixProps, "emptyMessage">;

export interface DayFigure {
  readonly mark: MatrixMark;
  readonly text: string;
  readonly detail?: string | undefined;
  readonly number?: string;
}

export interface Reading {
  readonly figureOf: (day: DaySummary) => DayFigure;
  readonly legend: readonly LegendEntry[];
  readonly summaryOf: (
    period: string,
    logged: readonly DaySummary[],
    notLogged: number,
  ) => string;
}

const A_MONDAY = "2026-01-05";
const DAYS_AFTER_MONDAY = [0, 1, 2, 3, 4, 5, 6] as const;

export const isFree = (day: DaySummary): boolean =>
  day.logged && day.alcoholicDrinks === 0;

export function isInCurrentStretch(
  day: DaySummary,
  stretch: AlcoholFreeStretchResponse | undefined,
): boolean {
  return (
    stretch?.state === "counting" &&
    isFree(day) &&
    (stretch.lastDrinkDay === null || day.date > stretch.lastDrinkDay)
  );
}

function drinksReading({ messages }: Wording): Reading {
  const { matrix, week } = messages.studioDrinks;
  return {
    figureOf: ({ alcoholicDrinks }) => ({
      mark: drinksMarkOf(alcoholicDrinks),
      text: alcoholicDrinks > 0 ? week.drinks(alcoholicDrinks) : week.free,
    }),
    legend: [
      {
        marks: ["drinks-one", "drinks-two", "drinks-three"],
        label: matrix.drinkLevels,
      },
      { marks: ["free"], label: week.free },
    ],
    summaryOf: (period, logged, notLogged) =>
      matrix.drinksSummary(period, {
        drinks: total(logged.map((day) => day.alcoholicDrinks)),
        withDrinks: logged.filter((day) => !isFree(day)).length,
        free: logged.filter(isFree).length,
        notLogged,
      }),
  };
}

function alcoholFreeReading(
  stretch: AlcoholFreeStretchResponse | undefined,
  { messages }: Wording,
): Reading {
  const { matrix, week } = messages.studioDrinks;
  const current = (day: DaySummary): boolean =>
    isInCurrentStretch(day, stretch);
  return {
    figureOf: (day) =>
      !isFree(day)
        ? { mark: "drank", text: week.drinks(day.alcoholicDrinks) }
        : current(day)
          ? { mark: "stretch", text: week.free, detail: matrix.currentStretch }
          : { mark: "free", text: week.free },
    legend: [
      { marks: ["stretch"], label: matrix.currentStretch },
      { marks: ["free"], label: week.free },
      { marks: ["drank"], label: matrix.withDrinks },
    ],
    summaryOf: (period, logged, notLogged) =>
      matrix.alcoholFreeSummary(period, {
        free: logged.filter(isFree).length,
        stretch: logged.filter(current).length,
        withDrinks: logged.filter((day) => !isFree(day)).length,
        notLogged,
      }),
  };
}

export interface Amount {
  readonly value: (day: DaySummary) => number;
  readonly text: (value: number) => string;
  readonly detail?: (day: DaySummary) => string;
}

function amountOf(
  view: "water" | "coffee" | "soda" | "energy",
  wording: Wording,
): Amount {
  if (view !== "energy") {
    return dailyFigureOf(view, wording);
  }
  const { formatKilocalories } = wording.formats;
  const { energyParts } = wording.messages.studioDrinks.matrix;
  return {
    value: (day) => day.alcoholicKcal + day.sugaryKcal,
    text: formatKilocalories,
    detail: (day) =>
      energyParts(
        formatKilocalories(day.alcoholicKcal),
        formatKilocalories(day.sugaryKcal),
      ),
  };
}

export function amountReading(
  { value, text, detail }: Amount,
  history: readonly DaySummary[],
  { messages }: Wording,
  scale: readonly MatrixMark[] = AMOUNT_SCALE,
): Reading {
  const { matrix } = messages.studioDrinks;
  const highest = Math.max(0, ...history.map(value));
  return {
    figureOf: (day) => ({
      mark: amountMarkOf(value(day), highest, scale),
      text: text(value(day)),
      ...(detail === undefined || value(day) === 0
        ? {}
        : { detail: detail(day) }),
    }),
    legend: [{ before: matrix.less, marks: scale, label: matrix.more }],
    summaryOf: (period, logged, notLogged) => {
      const values = logged.map(value);
      return matrix.amountSummary(period, {
        total: text(total(values)),
        highest: text(Math.max(0, ...values)),
        withAmount: values.filter((each) => each > 0).length,
        logged: logged.length,
        notLogged,
      });
    },
  };
}

function readingOf(
  view: MatrixView,
  history: readonly DaySummary[],
  stretch: AlcoholFreeStretchResponse | undefined,
  wording: Wording,
): Reading {
  switch (view) {
    case "drinks":
      return drinksReading(wording);
    case "alcohol-free":
      return alcoholFreeReading(stretch, wording);
    default:
      return amountReading(amountOf(view, wording), history, wording);
  }
}

export function matrixFiguresOf(
  { figureOf, legend, summaryOf }: Reading,
  titleSince: (day: string) => string,
  history: readonly DaySummary[],
  wording: Wording,
): MatrixFigures {
  const { formats, messages } = wording;
  const { matrix, summaries, week } = messages.studioDrinks;
  const first = history[0];
  const last = history.at(-1);
  const byDate = new Map(history.map((day) => [day.date, day]));
  const name = (text: string): string => {
    const date = toLocalDate(text);
    const day = `${formats.formatDayOfMonth(date)} ${formats.formatMonthInFull(date)}`;
    return text.slice(0, 4) === last?.date.slice(0, 4)
      ? day
      : `${day} ${String(date.getFullYear())}`;
  };
  return {
    days: history.map((day): MatrixDay => {
      const date = toLocalDate(day.date);
      const figure: DayFigure = day.logged
        ? figureOf(day)
        : { mark: "missing", text: week.notLogged };
      return {
        key: day.date,
        title: formats.formatDate(date),
        month: formats.formatMonth(date),
        mark: figure.mark,
        valueText: figure.text,
        detail: figure.detail,
        number: figure.number,
      };
    }),
    firstRow: first === undefined ? 0 : isoWeekdayOf(first.date) - 1,
    weekdays: DAYS_AFTER_MONDAY.map((days) =>
      formats.formatWeekday(toLocalDate(addDays(A_MONDAY, days))),
    ),
    legend: {
      label: matrix.legend,
      entries: [...legend, { marks: ["missing"], label: week.notLogged }],
    },
    titleFrom: (firstShown) =>
      firstShown === undefined
        ? matrix.everyDay
        : titleSince(name(firstShown.key)),
    summaryOf: (days) => {
      const shown = days.flatMap(({ key }) => byDate.get(key) ?? []);
      const logged = shown.filter((day) => day.logged);
      const from = shown[0];
      return from === undefined || last === undefined
        ? summaries.none
        : summaryOf(
            summaries.days(shown.length, name(from.date), name(last.date)),
            logged,
            shown.length - logged.length,
          );
    },
  };
}

export function dayMatrixOf(
  view: MatrixView,
  history: readonly DaySummary[],
  stretch: AlcoholFreeStretchResponse | undefined,
  wording: Wording,
): MatrixFigures {
  const { matrix } = wording.messages.studioDrinks;
  return matrixFiguresOf(
    readingOf(view, history, stretch, wording),
    view === "energy" ? matrix.energySince : matrix.since,
    history,
    wording,
  );
}
