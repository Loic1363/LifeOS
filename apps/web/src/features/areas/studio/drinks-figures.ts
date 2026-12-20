import {
  KCAL_PER_KG_BODY_WEIGHT,
  type CalendarDateText,
  type DaySummary,
  type DrinkStatisticsResponse,
  type GoalsResponse,
  type WeekProgressResponse,
} from "@lifeos/contracts";
import { toLocalDate } from "../../../data";
import type { Wording } from "../../../style";
import type { Fact, ThinColumn, TrackColumn } from "../../../ui";
import type { DrinksAverages, PeriodAverage } from "./recent-averages";

const TENTHS = 10;
const HUNDREDTHS = 100;

export function total(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0);
}

export function oneDecimal(value: number): number {
  return Math.round(value * TENTHS) / TENTHS;
}

function twoDecimals(value: number): number {
  return Math.round(value * HUNDREDTHS) / HUNDREDTHS;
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

export function averageOverWeeks(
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

export function weekFacts(
  view: "drinks" | "alcoholFree" | "energy",
  weeks: readonly WeekProgressResponse[],
  goals: GoalsResponse | undefined,
  averages: DrinksAverages,
  wording: Wording,
): readonly Fact[] {
  const { formats, messages } = wording;
  const words = messages.studioDrinks.period;
  const overWeeksShown = messages.studioWindow.over.weeks(weeks.length);
  const averageFacts = (average: PeriodAverage | null): readonly Fact[] => {
    if (average === null) {
      return [];
    }
    const [value, over] = averageOverWeeks(average, wording);
    return [
      {
        key: "average",
        label: words.average,
        value: words.perWeek(value),
        note: over,
      },
    ];
  };
  const goalNotSet = (key: string, label: string): readonly Fact[] =>
    goals === undefined ? [] : [{ key, label, value: words.notSet }];
  if (view === "energy") {
    const kcal = weeks.map((week) => week.drinksEnergy.alcoholicKcal);
    return [
      {
        key: "total",
        label: words.total,
        value: formats.formatKilocalories(total(kcal)),
        note: `${formats.formatWeight(total(kcal) / KCAL_PER_KG_BODY_WEIGHT)} · ${overWeeksShown}`,
      },
      {
        key: "week",
        label: words.thisWeek,
        value: formats.formatKilocalories(kcal.at(-1) ?? 0),
        note: formats.formatWeight(
          (kcal.at(-1) ?? 0) / KCAL_PER_KG_BODY_WEIGHT,
        ),
      },
    ];
  }
  if (view === "drinks") {
    const drinks = weeks.map((week) => week.alcohol.drinks);
    const limit = goals?.weeklyDrinkLimit ?? null;
    return [
      ...averageFacts(averages.drinks),
      {
        key: "week",
        label: words.thisWeek,
        value: formats.formatDrinks(drinks.at(-1) ?? 0),
      },
      ...(limit === null
        ? goalNotSet("limit", words.limit)
        : [
            {
              key: "limit",
              label: words.limit,
              value: formats.formatDrinks(limit),
            },
            {
              key: "over",
              label: words.overLimit,
              value: words.ofWeeks(
                drinks.filter((value) => value > limit).length,
                weeks.length,
              ),
            },
          ]),
    ];
  }
  const days = weeks.map((week) => week.alcohol.alcoholFreeDays);
  const target = goals?.weeklyAlcoholFreeDays ?? null;
  return [
    ...averageFacts(averages.alcoholFreeDays),
    {
      key: "week",
      label: words.thisWeek,
      value: formats.formatDays(days.at(-1) ?? 0),
    },
    ...(target === null
      ? goalNotSet("target", words.target)
      : [
          {
            key: "target",
            label: words.target,
            value: formats.formatDays(target),
          },
          {
            key: "reached",
            label: words.atTarget,
            value: words.ofWeeks(
              days.filter((value) => value >= target).length,
              weeks.length,
            ),
          },
        ]),
  ];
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

export function dailyFacts(
  view: "water" | "coffee" | "soda",
  chart: DailyChart,
  { messages }: Wording,
): readonly Fact[] {
  const words = messages.studioDrinks.period;
  return [
    { key: "today", label: words.today, value: chart.today },
    ...(chart.average === null
      ? []
      : [
          {
            key: "average",
            label: words.average,
            value: words.perDay(chart.average.text),
            note: chart.average.over,
          },
        ]),
    { key: "highest", label: words.highest, value: chart.highest },
    ...(view === "water"
      ? []
      : [
          {
            key: "total",
            label: words.total,
            value: chart.total,
            note: chart.overDaysShown,
          },
        ]),
  ];
}

export function bodyWeightText(
  kilograms: number,
  { formats, messages }: Wording,
): string {
  return messages.studioDrinks.month.bodyWeight(
    formats.formatWeight(twoDecimals(kilograms)),
  );
}

export interface MonthFacts {
  readonly drinks: Fact;
  readonly alcoholFree: Fact;
  readonly energy: Fact;
  readonly units: Fact;
  readonly sugary: Fact;
}

const NO_VALUE = "–";

export function monthFactsOf(
  statistics: DrinkStatisticsResponse | undefined,
  wording: Wording,
): MonthFacts {
  const { formats, messages } = wording;
  const words = messages.studioDrinks.month;
  const pending = (key: string, label: string): Fact => ({
    key,
    label,
    value: NO_VALUE,
  });
  if (statistics === undefined) {
    return {
      drinks: pending("drinks", words.drinks),
      alcoholFree: pending("alcohol-free", words.alcoholFree),
      energy: pending("energy", words.energy),
      units: pending("units", words.units),
      sugary: pending("sugary", words.sugary),
    };
  }
  const { month, previousMonth, changes } = statistics;
  const percent =
    changes.alcoholicDrinksFraction === null || changes.alcoholicDrinks === 0
      ? ""
      : ` · ${formats.formatPercentageChange(changes.alcoholicDrinksFraction)}`;
  return {
    drinks: {
      key: "drinks",
      label: words.drinks,
      value: formats.formatFigure(month.alcoholicDrinks),
      note: words.change(
        `${formats.formatDrinksChange(changes.alcoholicDrinks)}${percent}`,
        formats.formatFigure(previousMonth.alcoholicDrinks),
        formats.formatDayMonth(toLocalDate(previousMonth.to)),
      ),
    },
    alcoholFree: {
      key: "alcohol-free",
      label: words.alcoholFree,
      value: formats.formatFigure(month.alcoholFreeDays),
      note: words.ofLogged(formats.formatDays(month.loggedDays)),
    },
    energy: {
      key: "energy",
      label: words.energy,
      value: formats.formatKilocalories(month.alcoholicKcal),
      note: bodyWeightText(month.alcoholicBodyWeightKg, wording),
    },
    units: {
      key: "units",
      label: words.units,
      value: formats.formatFigure(oneDecimal(month.alcoholUnits)),
    },
    sugary: {
      key: "sugary",
      label: words.sugary,
      value: formats.formatKilocalories(month.sugaryKcal),
      note: bodyWeightText(month.sugaryBodyWeightKg, wording),
    },
  };
}

export interface ImpactFacts {
  readonly facts: readonly Fact[];
  readonly complete: boolean;
}

export function impactFactsOf(
  statistics: DrinkStatisticsResponse | undefined,
  { formats, messages }: Wording,
): ImpactFacts {
  const words = messages.studioDrinks.impact;
  if (statistics === undefined) {
    return {
      facts: [{ key: "month", label: words.month, value: NO_VALUE }],
      complete: true,
    };
  }
  const { monthKg, withoutAlcohol, nextMonth } = statistics.weightImpact;
  const without = monthKg <= 0 ? null : withoutAlcohol;
  return {
    facts: [
      {
        key: "month",
        label: words.month,
        value: formats.formatWeightImpact(monthKg),
        tone: monthKg > 0 ? "plain" : "good",
      },
      ...(without === null
        ? []
        : [
            {
              key: "without",
              label: words.without,
              value: formats.formatWeightImpactChange(
                without.withoutAlcoholChangeKg,
              ),
              note: words.insteadOf(
                formats.formatWeightImpactChange(without.actualChangeKg),
              ),
            },
          ]),
      ...(nextMonth === null
        ? []
        : [
            {
              key: "next",
              label: words.pace,
              value: formats.formatWeightImpactChange(nextMonth.kg),
              note: words.nextMonth,
              tone: nextMonth.kg > 0 ? ("bad" as const) : ("plain" as const),
            },
          ]),
    ],
    complete: monthKg <= 0 || (without !== null && nextMonth !== null),
  };
}

export function daysOfWeek(
  days: readonly DaySummary[],
  from: CalendarDateText,
  to: CalendarDateText,
): readonly DaySummary[] {
  return days.filter(({ date }) => date >= from && date <= to).reverse();
}
