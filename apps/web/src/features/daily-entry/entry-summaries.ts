import type { CalendarDateText, DrinkType } from "@lifeos/contracts";
import {
  daysBetween,
  isoWeekOf,
  toLocalDate,
  type EarlierWeight,
} from "../../data";
import {
  formatCups,
  formatDayDistance,
  formatDayMonth,
  formatDrinks,
  formatDrinksOfMax,
  formatKilocalories,
  formatVolume,
  formatWeekName,
  formatWeekday,
  formatWeight,
  formatWeightChange,
} from "../../style";
import { drinkKind, drinkKinds, type DrinkKind } from "./drink-catalog";
import { linesOfType, type DrinkLine } from "./drink-lines";

export interface AlcoholDay {
  readonly alcoholicDrinks: number;
  readonly alcoholicKcal: number;
}

export interface AlcoholWeek {
  readonly drinks: number;
  readonly limitDrinks: number | null;
}

export interface AlcoholPeriod {
  readonly day: string;
  readonly week: string;
}

export interface AlcoholLine {
  readonly dayLabel: string;
  readonly dayDrinks: string;
  readonly dayEnergy: string;
  readonly week: string;
}

export const CURRENT_PERIOD: AlcoholPeriod = {
  day: "Today",
  week: "This week",
};

const DAYS_NAMED_BY_WEEKDAY = 6;
const HUNDREDTHS = 100;

const SUMMARY_NAMES: Readonly<Record<DrinkType, string>> = {
  water: "water",
  coffee: "",
  soda: "soda",
  beer: "beer",
  wine: "wine",
  spirits: "spirits",
};

export function dayDistance(
  day: CalendarDateText,
  today: CalendarDateText,
): string {
  return formatDayDistance(daysBetween(day, today));
}

export function drinkTotal(
  kind: DrinkKind,
  lines: readonly DrinkLine[],
): string | null {
  const ownLines = linesOfType(lines, kind.type);
  const servings = ownLines.reduce((sum, line) => sum + line.quantity, 0);
  if (servings === 0) {
    return null;
  }
  if (kind.defaultSizeMl === null) {
    return formatCups(servings);
  }
  return formatVolume(
    ownLines.reduce((sum, line) => sum + (line.sizeMl ?? 0) * line.quantity, 0),
  );
}

export function drinksSummary(lines: readonly DrinkLine[]): string {
  return drinkKinds
    .flatMap((kind) => {
      const total = drinkTotal(kind, lines);
      if (total === null) {
        return [];
      }
      const name = SUMMARY_NAMES[kind.type];
      return [name === "" ? total : `${total} ${name}`];
    })
    .join(" · ");
}

function earlierDayName(
  earlier: CalendarDateText,
  day: CalendarDateText,
): string {
  const date = toLocalDate(earlier);
  return daysBetween(earlier, day) <= DAYS_NAMED_BY_WEEKDAY
    ? formatWeekday(date)
    : formatDayMonth(date);
}

export function weighInSummary(
  earlier: EarlierWeight | null,
  day: CalendarDateText,
): string {
  if (earlier === null) {
    return "No earlier weigh-in";
  }
  return `Last weigh-in ${earlierDayName(earlier.date, day)} · ${formatWeight(earlier.weightKg)}`;
}

export function weightDifference(
  weightKg: number | null,
  earlier: EarlierWeight | null,
  day: CalendarDateText,
): string | null {
  if (weightKg === null || earlier === null) {
    return null;
  }
  const change =
    Math.round((weightKg - earlier.weightKg) * HUNDREDTHS) / HUNDREDTHS;
  return `${formatWeightChange(change)} since ${earlierDayName(earlier.date, day)}`;
}

export function alcoholPeriod(
  day: CalendarDateText,
  today: CalendarDateText | undefined,
): AlcoholPeriod {
  if (today === undefined || day === today) {
    return CURRENT_PERIOD;
  }
  return {
    day: "This day",
    week:
      isoWeekOf(day) === isoWeekOf(today)
        ? CURRENT_PERIOD.week
        : formatWeekName(isoWeekOf(day)),
  };
}

function weekText(week: AlcoholWeek | undefined, label: string): string {
  if (week === undefined) {
    return `${label} –`;
  }
  const { drinks, limitDrinks } = week;
  if (limitDrinks === null) {
    return `${label} ${formatDrinks(drinks)} · No max set`;
  }
  const ofMax = `${label} ${formatDrinksOfMax(drinks, limitDrinks)}`;
  return drinks > limitDrinks
    ? `${ofMax} · ${String(drinks - limitDrinks)} over your max`
    : ofMax;
}

export function alcoholLine(
  day: AlcoholDay | undefined,
  week: AlcoholWeek | undefined,
  period: AlcoholPeriod = CURRENT_PERIOD,
): AlcoholLine {
  return {
    dayLabel: period.day,
    dayDrinks: formatDrinks(day?.alcoholicDrinks ?? 0),
    dayEnergy: formatKilocalories(day?.alcoholicKcal ?? 0),
    week: weekText(week, period.week),
  };
}

export function sizePillLabel(
  type: DrinkType,
  sizeMl: number,
): { label: string; accessibleLabel: string } {
  const sizes = drinkKind(type).sizesMl;
  const full = formatVolume(sizeMl);
  const isLast = sizes.at(-1) === sizeMl;
  return {
    label: isLast ? full : full.replace(/ cl$/, ""),
    accessibleLabel: full,
  };
}
