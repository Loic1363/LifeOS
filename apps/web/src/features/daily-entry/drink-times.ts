import {
  ALCOHOLIC_DRINK_TYPES,
  type AlcoholicDrinkType,
  type CalendarDateText,
  type DrinkTimes,
  type DrinkType,
  type TimeOfDayText,
} from "@lifeos/contracts";
import { instantOfLogTime, isWithinLogDay, logTimeOf } from "../../data";
import type { DrinkLine } from "./drink-lines";
import type { Wording } from "../../style";

export function isAlcoholicType(type: DrinkType): type is AlcoholicDrinkType {
  return (ALCOHOLIC_DRINK_TYPES as readonly DrinkType[]).includes(type);
}

function inTimeOrder(instants: readonly string[]): string[] {
  return [...instants].sort(
    (left, right) => new Date(left).getTime() - new Date(right).getTime(),
  );
}

function withTimes(
  times: DrinkTimes,
  type: AlcoholicDrinkType,
  instants: readonly string[],
): DrinkTimes {
  return { ...times, [type]: inTimeOrder(instants) };
}

export function recordDrink(
  times: DrinkTimes,
  type: DrinkType,
  date: CalendarDateText,
  now: Date,
): DrinkTimes {
  return isAlcoholicType(type) && isWithinLogDay(now, date)
    ? withTimes(times, type, [...times[type], now.toISOString()])
    : times;
}

export function forgetLatestDrink(
  times: DrinkTimes,
  type: DrinkType,
): DrinkTimes {
  return isAlcoholicType(type) && times[type].length > 0
    ? withTimes(times, type, inTimeOrder(times[type]).slice(0, -1))
    : times;
}

interface RecordedDrink {
  readonly type: AlcoholicDrinkType;
  readonly instant: string;
}

function isLater(candidate: string, other: string): boolean {
  return new Date(candidate).getTime() > new Date(other).getTime();
}

function latestRecordedDrink(times: DrinkTimes): RecordedDrink | null {
  return ALCOHOLIC_DRINK_TYPES.reduce<RecordedDrink | null>((latest, type) => {
    const instant = inTimeOrder(times[type]).at(-1);
    return instant !== undefined &&
      (latest === null || isLater(instant, latest.instant))
      ? { type, instant }
      : latest;
  }, null);
}

export function holdsAlcohol(lines: readonly DrinkLine[]): boolean {
  return lines.some((line) => isAlcoholicType(line.type) && line.quantity > 0);
}

function firstTypeWithADrink(
  lines: readonly DrinkLine[],
): AlcoholicDrinkType | undefined {
  return ALCOHOLIC_DRINK_TYPES.find((type) =>
    lines.some((line) => line.type === type && line.quantity > 0),
  );
}

export function lastDrinkOfDay(times: DrinkTimes): TimeOfDayText | null {
  const latest = latestRecordedDrink(times);
  return latest === null ? null : logTimeOf(new Date(latest.instant));
}

export function moveLastDrinkOfDay(
  times: DrinkTimes,
  lines: readonly DrinkLine[],
  date: CalendarDateText,
  time: TimeOfDayText,
): DrinkTimes {
  const latest = latestRecordedDrink(times);
  const type = latest === null ? firstTypeWithADrink(lines) : latest.type;
  if (type === undefined) {
    return times;
  }
  const earlier =
    latest === null ? times[type] : inTimeOrder(times[type]).slice(0, -1);
  return withTimes(times, type, [
    ...earlier,
    instantOfLogTime(date, time).toISOString(),
  ]);
}

export function laterThanNow(
  date: CalendarDateText,
  time: TimeOfDayText,
  now: Date,
  wording: Wording,
): string | undefined {
  const words = wording.messages.entry.drinks;
  return instantOfLogTime(date, time).getTime() > now.getTime()
    ? words.laterThanNow
    : undefined;
}
