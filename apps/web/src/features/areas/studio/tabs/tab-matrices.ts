import {
  KCAL_PER_KG_BODY_WEIGHT,
  type AlcoholFreeStretchResponse,
  type DaySummary,
} from "@lifeos/contracts";
import { addDays, isoWeekdayOf, toLocalDate } from "../../../../data";
import { studioTabsMatrixWeeks, type Wording } from "../../../../style";
import { ENERGY_SCALE, drinksMarkOf, type MatrixDay } from "../../../../ui";
import {
  amountReading,
  isFree,
  isInCurrentStretch,
  matrixFiguresOf,
  type Amount,
  type MatrixFigures,
  type Reading,
} from "../day-matrices";
import { dailyFigureOf, total } from "../drinks-figures";
import type { DrinksTab } from "./drinks-tabs";

const GRAMS_PER_KILOGRAM = 1000;

const gramsOf = (kilocalories: number): number =>
  (kilocalories / KCAL_PER_KG_BODY_WEIGHT) * GRAMS_PER_KILOGRAM;

function alcoholReading(
  stretch: AlcoholFreeStretchResponse | undefined,
  { formats, messages }: Wording,
): Reading {
  const { matrix, week: words } = messages.studioDrinks;
  const tabWords = messages.studioDrinksTabs.matrix;
  const current = (day: DaySummary): boolean =>
    isInCurrentStretch(day, stretch);
  const detailOf = (day: DaySummary): string | undefined => {
    const parts = [
      ...(current(day) ? [matrix.currentStretch] : []),
      ...(day.waterMl > 0
        ? [words.water(formats.formatVolume(day.waterMl))]
        : []),
      ...(day.coffeeCups > 0 ? [words.coffees(day.coffeeCups)] : []),
    ];
    return parts.length === 0 ? undefined : parts.join(" · ");
  };
  return {
    figureOf: (day) =>
      isFree(day)
        ? {
            mark: current(day) ? "stretch" : "free",
            text: words.free,
            detail: detailOf(day),
          }
        : {
            mark: drinksMarkOf(day.alcoholicDrinks),
            text: words.drinks(day.alcoholicDrinks),
            detail: detailOf(day),
            number: formats.formatFigure(day.alcoholicDrinks),
          },
    legend: [
      { marks: ["stretch"], label: matrix.currentStretch },
      { marks: ["free"], label: words.free },
      {
        marks: ["drinks-one", "drinks-two", "drinks-three"],
        label: tabWords.drinkLevels,
      },
    ],
    summaryOf: (period, logged, notLogged) =>
      messages.studioDrinksTabs.matrix.alcoholSummary(period, {
        drinks: total(logged.map((day) => day.alcoholicDrinks)),
        withDrinks: logged.filter((day) => !isFree(day)).length,
        free: logged.filter(isFree).length,
        stretch: logged.filter(current).length,
        notLogged,
      }),
  };
}

function energyAmount({ formats, messages }: Wording): Amount {
  const { studioDrinks, studioDrinksTabs } = messages;
  const sodaText = ({ sodaMl, sugaryKcal }: DaySummary): string => {
    const energy = formats.formatKilocalories(sugaryKcal);
    return sodaMl > 0
      ? studioDrinksTabs.matrix.volume(energy, formats.formatVolume(sodaMl))
      : energy;
  };
  return {
    value: (day) => day.alcoholicKcal + day.sugaryKcal,
    text: formats.formatKilocalories,
    detail: (day) =>
      studioDrinks.matrix.energyParts(
        formats.formatKilocalories(day.alcoholicKcal),
        sodaText(day),
      ),
  };
}

function weightAmount({ formats, messages }: Wording): Amount {
  const text = (grams: number): string =>
    formats.formatAmount(Math.round(grams), "g");
  return {
    value: (day) => gramsOf(day.alcoholicKcal + day.sugaryKcal),
    text,
    detail: (day) =>
      messages.studioDrinks.matrix.energyParts(
        text(gramsOf(day.alcoholicKcal)),
        text(gramsOf(day.sugaryKcal)),
      ),
  };
}

function readingOf(
  tab: DrinksTab,
  history: readonly DaySummary[],
  stretch: AlcoholFreeStretchResponse | undefined,
  wording: Wording,
): Reading {
  switch (tab) {
    case "alcohol":
      return alcoholReading(stretch, wording);
    case "water":
    case "coffee":
      return amountReading(dailyFigureOf(tab, wording), history, wording);
    case "energy":
      return amountReading(
        energyAmount(wording),
        history,
        wording,
        ENERGY_SCALE,
      );
    case "weight":
      return amountReading(
        weightAmount(wording),
        history,
        wording,
        ENERGY_SCALE,
      );
  }
}

function titleSinceOf(
  tab: DrinksTab,
  { messages }: Wording,
): (day: string) => string {
  const { studioDrinks, studioDrinksTabs } = messages;
  switch (tab) {
    case "energy":
      return studioDrinksTabs.matrix.energySince;
    case "weight":
      return studioDrinksTabs.matrix.weightSince;
    default:
      return studioDrinks.matrix.since;
  }
}

const DAYS_OF_A_WEEK = 7;

function amountOfTab(
  tab: Exclude<DrinksTab, "alcohol">,
  wording: Wording,
): (day: DaySummary) => number {
  switch (tab) {
    case "water":
    case "coffee":
      return dailyFigureOf(tab, wording).value;
    case "energy":
      return energyAmount(wording).value;
    case "weight":
      return weightAmount(wording).value;
  }
}

export function measuredDaysOf(
  history: readonly DaySummary[],
  amount: (day: DaySummary) => number,
): readonly DaySummary[] {
  const first = history.findIndex((day) => amount(day) > 0);
  return first <= 0 ? history : history.slice(first);
}

export function fewestWeeksStart(last: string): string {
  const monday = addDays(last, 1 - isoWeekdayOf(last));
  return addDays(monday, -(studioTabsMatrixWeeks.least - 1) * DAYS_OF_A_WEEK);
}

function notLoggedDaysBefore(
  first: string,
  last: string,
  { formats, messages }: Wording,
): readonly MatrixDay[] {
  const start = fewestWeeksStart(last);
  const days: MatrixDay[] = [];
  for (let day = start; day < first; day = addDays(day, 1)) {
    const date = toLocalDate(day);
    days.push({
      key: day,
      title: formats.formatDate(date),
      month: formats.formatMonth(date),
      mark: "missing",
      valueText: messages.studioDrinks.week.notLogged,
    });
  }
  return days;
}

function withFewestWeeks(
  figures: MatrixFigures,
  wording: Wording,
): MatrixFigures {
  const first = figures.days[0];
  const last = figures.days.at(-1);
  if (first === undefined || last === undefined) {
    return figures;
  }
  const before = notLoggedDaysBefore(first.key, last.key, wording);
  return before.length === 0
    ? figures
    : {
        ...figures,
        days: [...before, ...figures.days],
        firstRow: 0,
        titleFrom: (firstShown) =>
          figures.titleFrom(
            firstShown !== undefined && firstShown.key > first.key
              ? firstShown
              : first,
          ),
      };
}

export function tabMatrixOf(
  tab: DrinksTab,
  history: readonly DaySummary[],
  stretch: AlcoholFreeStretchResponse | undefined,
  wording: Wording,
): MatrixFigures {
  const shown =
    tab === "alcohol"
      ? history
      : measuredDaysOf(history, amountOfTab(tab, wording));
  const figures = matrixFiguresOf(
    readingOf(tab, shown, stretch, wording),
    titleSinceOf(tab, wording),
    shown,
    wording,
  );
  const placed =
    tab === "alcohol" ? figures : withFewestWeeks(figures, wording);
  return {
    ...placed,
    inTabs: true,
    numbered: tab === "alcohol",
  };
}
