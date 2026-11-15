import {
  ALCOHOLIC_DRINK_TYPES,
  type AlcoholicDrinkType,
  type CalendarDateText,
  type DrinkTimes,
  type DrinkType,
  type TimeOfDayText,
} from "@lifeos/contracts";
import { instantOfLogTime, isWithinLogDay, logTimeOf } from "../../data";

export const LATER_THAN_NOW = "Can't be later than now";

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

export function moveLatestDrink(
  times: DrinkTimes,
  type: AlcoholicDrinkType,
  date: CalendarDateText,
  time: TimeOfDayText,
): DrinkTimes {
  const earlier = inTimeOrder(times[type]).slice(0, -1);
  return withTimes(times, type, [
    ...earlier,
    instantOfLogTime(date, time).toISOString(),
  ]);
}

export function lastDrinkTime(
  times: DrinkTimes,
  type: AlcoholicDrinkType,
): TimeOfDayText | null {
  const latest = inTimeOrder(times[type]).at(-1);
  return latest === undefined ? null : logTimeOf(new Date(latest));
}

export function laterThanNow(
  date: CalendarDateText,
  time: TimeOfDayText,
  now: Date,
): string | undefined {
  return instantOfLogTime(date, time).getTime() > now.getTime()
    ? LATER_THAN_NOW
    : undefined;
}
