import type { DaySummary, WeekProgressResponse } from "@lifeos/contracts";
import { stretchParts } from "../../../../data";
import type { Wording } from "../../../../style";
import {
  MINI_ROWS,
  type MiniColumn,
  type StudioTabAccent,
} from "../../../../ui";
import { dailyFigureOf } from "../drinks-figures";
import type { DrinksTab } from "./drinks-tabs";
import { NO_VALUE } from "./month-figures";
import type { StudioDrinksData } from "../studio-drinks-data";

export interface TabSummary {
  readonly value: string;
  readonly unit: string;
  readonly columns: readonly MiniColumn[];
  readonly tone: "amount" | "drinks";
}

const ACCENT_OF_TONE: Readonly<Record<TabSummary["tone"], StudioTabAccent>> = {
  drinks: "coral",
  amount: "slate",
};

export function tabAccentOf(tone: TabSummary["tone"]): StudioTabAccent {
  return ACCENT_OF_TONE[tone];
}

const DAYS_OF_DRINKS = 12;
const DAYS_OF_AMOUNTS = 14;
const DAYS_OF_WEIGHT = 8;
const WEEKS_OF_ENERGY = 8;

function miniColumnsOf(
  items: readonly { readonly key: string; readonly value: number }[],
  countsUnits: boolean,
): readonly MiniColumn[] {
  const highest = Math.max(0, ...items.map(({ value }) => value));
  const scale = countsUnits
    ? 1
    : highest <= 0
      ? 0
      : MINI_ROWS / Math.max(highest, Number.MIN_VALUE);
  return items.map(({ key, value }, index) => ({
    key,
    lit: Math.min(MINI_ROWS, Math.ceil(value * scale)),
    current: index === items.length - 1,
  }));
}

function lastDaysOf(
  days: readonly DaySummary[],
  count: number,
  valueOf: (day: DaySummary) => number,
  countsUnits = false,
): readonly MiniColumn[] {
  return miniColumnsOf(
    days.slice(-count).map((day) => ({ key: day.date, value: valueOf(day) })),
    countsUnits,
  );
}

const energyOfWeeks = (
  weeks: readonly WeekProgressResponse[],
): readonly MiniColumn[] =>
  miniColumnsOf(
    weeks.slice(-WEEKS_OF_ENERGY).map(({ isoWeek, drinksEnergy }) => ({
      key: isoWeek,
      value: drinksEnergy.alcoholicKcal,
    })),
    false,
  );

function alcoholValue(
  { stretch }: StudioDrinksData,
  now: Date,
  { formats, messages }: Wording,
): Pick<TabSummary, "value" | "unit"> {
  const units = messages.studioDrinksTabs.tabUnits;
  if (stretch?.state === "counting") {
    return {
      value: formats.formatLongestStretch(
        stretchParts(new Date(stretch.currentStretchStart), now),
      ),
      unit: units.without,
    };
  }
  return {
    value: NO_VALUE,
    unit: stretch === undefined ? "" : units.noDrink,
  };
}

export function tabSummaryOf(
  tab: DrinksTab,
  data: StudioDrinksData,
  now: Date,
  wording: Wording,
): TabSummary {
  const { formats, messages } = wording;
  const { tabUnits } = messages.studioDrinksTabs;
  const { days, weeks, statistics } = data;
  const today = data.loading ? undefined : days.at(-1);
  switch (tab) {
    case "alcohol":
      return {
        ...alcoholValue(data, now, wording),
        columns: lastDaysOf(
          days,
          DAYS_OF_DRINKS,
          (day) => day.alcoholicDrinks,
          true,
        ),
        tone: "drinks",
      };
    case "water":
    case "coffee": {
      const figure = dailyFigureOf(tab, wording);
      const amount = today === undefined ? undefined : figure.value(today);
      return {
        value:
          amount === undefined
            ? NO_VALUE
            : tab === "coffee"
              ? formats.formatFigure(amount)
              : figure.text(amount),
        unit: tabUnits.today,
        columns: lastDaysOf(days, DAYS_OF_AMOUNTS, figure.value),
        tone: "amount",
      };
    }
    case "energy":
      return {
        value:
          statistics === undefined
            ? NO_VALUE
            : formats.kilocaloriesParts(statistics.month.alcoholicKcal).value,
        unit: tabUnits.kilocalories,
        columns: energyOfWeeks(weeks),
        tone: "drinks",
      };
    case "weight":
      return {
        value:
          statistics === undefined
            ? NO_VALUE
            : formats.formatWeightImpactChange(statistics.weightImpact.monthKg),
        unit: tabUnits.fromAlcohol,
        columns: lastDaysOf(
          days,
          DAYS_OF_WEIGHT,
          (day) => day.alcoholicKcal + day.sugaryKcal,
        ),
        tone: "drinks",
      };
  }
}
