import {
  KCAL_PER_KG_BODY_WEIGHT,
  type DaySummary,
  type GoalsResponse,
  type WeekProgressResponse,
} from "@lifeos/contracts";
import { toLocalDate } from "../../../data";
import type { Wording } from "../../../style";
import type { ThinColumn, TrackColumn } from "../../../ui";
import type { PeriodAverage } from "./recent-averages";

const TENTHS = 10;

export function total(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0);
}

export function oneDecimal(value: number): number {
  return Math.round(value * TENTHS) / TENTHS;
}

export interface WeekFigure {
  readonly value: number;
  readonly label: string;
  readonly text: string;
}

export interface WeekChart {
  readonly columns: readonly TrackColumn[];
  readonly summary: string;
}

export function weekColumns(
  weeks: readonly WeekProgressResponse[],
  figureOf: (week: WeekProgressResponse) => WeekFigure,
  { formats }: Wording,
): readonly TrackColumn[] {
  const last = weeks.length - 1;
  return weeks.map((week, index) => {
    const figure = figureOf(week);
    const label = formats.formatWeekNumber(week.isoWeek);
    return {
      key: week.isoWeek,
      label,
      shortLabel: label.slice(1),
      title: `${label} · ${formats.formatDayRange(toLocalDate(week.from), toLocalDate(week.to))}`,
      value: figure.value,
      valueLabel: figure.label,
      valueText: figure.text,
      state:
        index === last
          ? "in-progress"
          : index === last - 1
            ? "highlighted"
            : undefined,
    };
  });
}

function periodOfWeeks(
  weeks: readonly WeekProgressResponse[],
  { formats, messages }: Wording,
): string | null {
  const first = weeks[0];
  const last = weeks.at(-1);
  return first === undefined || last === undefined
    ? null
    : messages.studioDrinks.summaries.weeks(
        weeks.length,
        formats.formatDayMonth(toLocalDate(first.from)),
        formats.formatDayMonth(toLocalDate(last.to)),
      );
}

function averageOverWeeks(
  average: PeriodAverage,
  { formats, messages }: Wording,
): readonly [average: string, over: string] {
  return [
    formats.formatFigure(oneDecimal(average.value)),
    messages.studioWindow.over.weeks(average.periods),
  ];
}

function energyText(kcal: number, { formats, messages }: Wording): string {
  return messages.studioDrinks.charts.equivalent(
    formats.formatKilocalories(kcal),
    formats.formatWeight(kcal / KCAL_PER_KG_BODY_WEIGHT),
  );
}

export function drinksPerWeek(
  weeks: readonly WeekProgressResponse[],
  goals: GoalsResponse | undefined,
  average: PeriodAverage | null,
  wording: Wording,
): WeekChart {
  const { formats, messages } = wording;
  const { charts, summaries } = messages.studioDrinks;
  const limit = goals?.weeklyDrinkLimit ?? null;
  const drinks = weeks.map((week) => week.alcohol.drinks);
  const period = periodOfWeeks(weeks, wording);
  return {
    columns: weekColumns(
      weeks,
      ({ alcohol }) => ({
        value: alcohol.drinks,
        label: formats.formatFigure(alcohol.drinks),
        text:
          alcohol.beerMl > 0
            ? charts.beer(
                formats.formatDrinks(alcohol.drinks),
                formats.formatVolume(alcohol.beerMl),
              )
            : formats.formatDrinks(alcohol.drinks),
      }),
      wording,
    ),
    summary:
      period === null
        ? summaries.none
        : [
            summaries.drinks(period, formats.formatDrinks(drinks.at(-1) ?? 0)),
            ...(average === null
              ? []
              : [
                  summaries.averageDrinks(
                    ...averageOverWeeks(average, wording),
                  ),
                ]),
            limit === null
              ? summaries.noLimit
              : summaries.limit(
                  formats.formatDrinks(limit),
                  drinks.filter((value) => value > limit).length,
                  weeks.length,
                ),
          ].join(" "),
  };
}

export function alcoholFreePerWeek(
  weeks: readonly WeekProgressResponse[],
  goals: GoalsResponse | undefined,
  average: PeriodAverage | null,
  wording: Wording,
): WeekChart {
  const { formats, messages } = wording;
  const { charts, summaries } = messages.studioDrinks;
  const target = goals?.weeklyAlcoholFreeDays ?? null;
  const days = weeks.map((week) => week.alcohol.alcoholFreeDays);
  const period = periodOfWeeks(weeks, wording);
  return {
    columns: weekColumns(
      weeks,
      (week) => ({
        value: week.alcohol.alcoholFreeDays,
        label: formats.formatFigure(week.alcohol.alcoholFreeDays),
        text: charts.freeDays(
          week.alcohol.alcoholFreeDays,
          formats.formatDays(week.loggedDays),
        ),
      }),
      wording,
    ),
    summary:
      period === null
        ? summaries.none
        : [
            summaries.alcoholFree(period, days.at(-1) ?? 0),
            ...(average === null
              ? []
              : [
                  summaries.averageAlcoholFree(
                    ...averageOverWeeks(average, wording),
                  ),
                ]),
            target === null
              ? summaries.noTarget
              : summaries.target(
                  formats.formatDays(target),
                  days.filter((value) => value >= target).length,
                  weeks.length,
                ),
          ].join(" "),
  };
}

export function energyPerWeek(
  weeks: readonly WeekProgressResponse[],
  wording: Wording,
): WeekChart {
  const { formats, messages } = wording;
  const { summaries } = messages.studioDrinks;
  const kcal = weeks.map((week) => week.drinksEnergy.alcoholicKcal);
  const period = periodOfWeeks(weeks, wording);
  return {
    columns: weekColumns(
      weeks,
      ({ drinksEnergy }) => ({
        value: drinksEnergy.alcoholicKcal,
        label: formats.kilocaloriesParts(drinksEnergy.alcoholicKcal).value,
        text: energyText(drinksEnergy.alcoholicKcal, wording),
      }),
      wording,
    ),
    summary:
      period === null
        ? summaries.none
        : summaries.energy(
            period,
            energyText(total(kcal), wording),
            energyText(kcal.at(-1) ?? 0, wording),
          ),
  };
}

export interface DailyFigure {
  readonly value: (day: DaySummary) => number;
  readonly text: (value: number) => string;
}

export function dailyFigureOf(
  view: "water" | "coffee" | "soda",
  { formats }: Wording,
): DailyFigure {
  switch (view) {
    case "water":
      return { value: (day) => day.waterMl, text: formats.formatVolume };
    case "coffee":
      return { value: (day) => day.coffeeCups, text: formats.formatCups };
    case "soda":
      return { value: (day) => day.sodaMl, text: formats.formatVolume };
  }
}

export interface DailyChart {
  readonly columns: readonly ThinColumn[];
  readonly summary: string;
  readonly firstLabel: string;
  readonly lastLabel: string;
  readonly today: string;
  readonly average: { readonly text: string; readonly over: string } | null;
  readonly total: string;
  readonly overDaysShown: string;
  readonly highest: string;
}

export function dailyChartOf(
  view: "water" | "coffee" | "soda",
  days: readonly DaySummary[],
  average: PeriodAverage | null,
  wording: Wording,
): DailyChart {
  const { formats, messages } = wording;
  const words = messages.studioDrinks.summaries;
  const { value, text } = dailyFigureOf(view, wording);
  const values = days.map(value);
  const first = days[0];
  const last = days.at(-1);
  const { over } = messages.studioWindow;
  const averageShown =
    average === null
      ? null
      : {
          text:
            view === "coffee"
              ? formats.formatCups(oneDecimal(average.value))
              : text(Math.round(average.value)),
          over: over.days(average.periods),
        };
  const label = (day: DaySummary | undefined): string =>
    day === undefined ? "" : formats.formatDayMonth(toLocalDate(day.date));
  const period = words.days(days.length, label(first), label(last));
  const summaries = {
    water: () =>
      averageShown === null
        ? period
        : words.water(period, averageShown.text, averageShown.over),
    coffee: () => words.coffee(period, text(total(values))),
    soda: () => words.soda(period, text(total(values))),
  };
  return {
    columns: days.map((day, index) => ({
      key: day.date,
      title: formats.formatDate(toLocalDate(day.date)),
      value: value(day),
      valueText: text(value(day)),
      highlighted: index === days.length - 1,
    })),
    summary: days.length === 0 ? words.none : summaries[view](),
    firstLabel: label(first),
    lastLabel: label(last),
    today: text(values.at(-1) ?? 0),
    average: averageShown,
    total: text(total(values)),
    overDaysShown: over.days(days.length),
    highest: text(Math.max(0, ...values)),
  };
}
