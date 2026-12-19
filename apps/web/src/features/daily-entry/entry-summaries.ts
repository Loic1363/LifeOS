import type { CalendarDateText, DrinkType } from "@lifeos/contracts";
import {
  daysBetween,
  isoWeekOf,
  toLocalDate,
  type EarlierWeight,
} from "../../data";
import type { Wording } from "../../style";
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

const DAYS_NAMED_BY_WEEKDAY = 6;
const HUNDREDTHS = 100;

export function dayDistance(
  day: CalendarDateText,
  today: CalendarDateText,
  wording: Wording,
): string {
  const { formatDayDistance } = wording.formats;
  return formatDayDistance(daysBetween(day, today));
}

export function drinkTotal(
  kind: DrinkKind,
  lines: readonly DrinkLine[],
  wording: Wording,
): string | null {
  const { formatCups, formatVolume } = wording.formats;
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

export function drinksSummary(
  lines: readonly DrinkLine[],
  wording: Wording,
): string {
  const words = wording.messages.entry;
  return drinkKinds
    .flatMap((kind) => {
      const total = drinkTotal(kind, lines, wording);
      if (total === null) {
        return [];
      }
      return [words.drinks.amounts[kind.type](total)];
    })
    .join(" · ");
}

function earlierDayName(
  earlier: CalendarDateText,
  day: CalendarDateText,
  wording: Wording,
): string {
  const { formatDayMonth, formatWeekday } = wording.formats;
  const date = toLocalDate(earlier);
  return daysBetween(earlier, day) <= DAYS_NAMED_BY_WEEKDAY
    ? formatWeekday(date)
    : formatDayMonth(date);
}

export function weighInSummary(
  earlier: EarlierWeight | null,
  day: CalendarDateText,
  wording: Wording,
): string {
  const { formatWeight } = wording.formats;
  const words = wording.messages.entry;
  if (earlier === null) {
    return words.body.noEarlierWeighIn;
  }
  return words.body.lastWeighIn(
    earlierDayName(earlier.date, day, wording),
    formatWeight(earlier.weightKg),
  );
}

export function weightDifference(
  weightKg: number | null,
  earlier: EarlierWeight | null,
  day: CalendarDateText,
  wording: Wording,
): string | null {
  const { formatWeightChange } = wording.formats;
  const words = wording.messages.entry;
  if (weightKg === null || earlier === null) {
    return null;
  }
  const change =
    Math.round((weightKg - earlier.weightKg) * HUNDREDTHS) / HUNDREDTHS;
  return words.body.changeSince(
    formatWeightChange(change),
    earlierDayName(earlier.date, day, wording),
  );
}

export function currentPeriod(wording: Wording): AlcoholPeriod {
  const words = wording.messages.entry;
  return { day: words.drinks.today, week: words.drinks.thisWeek };
}

export function alcoholPeriod(
  day: CalendarDateText,
  today: CalendarDateText | undefined,
  wording: Wording,
): AlcoholPeriod {
  const { formatWeekName } = wording.formats;
  const words = wording.messages.entry;
  if (today === undefined || day === today) {
    return currentPeriod(wording);
  }
  return {
    day: words.drinks.thisDay,
    week:
      isoWeekOf(day) === isoWeekOf(today)
        ? words.drinks.thisWeek
        : formatWeekName(isoWeekOf(day)),
  };
}

function weekText(
  week: AlcoholWeek | undefined,
  label: string,
  wording: Wording,
): string {
  const { formatDrinks, formatDrinksOfMax } = wording.formats;
  const words = wording.messages.entry;
  if (week === undefined) {
    return `${label} –`;
  }
  const { drinks, limitDrinks } = week;
  if (limitDrinks === null) {
    return words.drinks.noMax(`${label} ${formatDrinks(drinks)}`);
  }
  const ofMax = `${label} ${formatDrinksOfMax(drinks, limitDrinks)}`;
  return drinks > limitDrinks
    ? words.drinks.overMax(ofMax, drinks - limitDrinks)
    : ofMax;
}

export function alcoholLine(
  day: AlcoholDay | undefined,
  week: AlcoholWeek | undefined,
  period: AlcoholPeriod,
  wording: Wording,
): AlcoholLine {
  const { formatDrinks, formatKilocalories } = wording.formats;
  return {
    dayLabel: period.day,
    dayDrinks: formatDrinks(day?.alcoholicDrinks ?? 0),
    dayEnergy: formatKilocalories(day?.alcoholicKcal ?? 0),
    week: weekText(week, period.week, wording),
  };
}

function withoutCentilitres(volume: string): string {
  return volume.replace(/\scl$/, "");
}

export function sizePillLabel(
  type: DrinkType,
  sizeMl: number,
  wording: Wording,
): { label: string; accessibleLabel: string } {
  const { formatVolume } = wording.formats;
  const sizes = drinkKind(type).sizesMl;
  const full = formatVolume(sizeMl);
  const isLast = sizes.at(-1) === sizeMl;
  return {
    label: isLast ? full : withoutCentilitres(full),
    accessibleLabel: full,
  };
}
