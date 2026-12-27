import type { LimitStanding } from "../../../language";

const LEAST_WEEKS_FOR_A_BEST = 3;

export function bestInWeeks(values: readonly number[]): number | null {
  const current = values.at(-1);
  if (current === undefined) {
    return null;
  }
  const earlier = values.slice(0, -1).reverse();
  const matched = earlier.findIndex((value) => value >= current);
  const weeks = (matched === -1 ? earlier.length : matched) + 1;
  return weeks >= LEAST_WEEKS_FOR_A_BEST ? weeks : null;
}

export function limitStandingOf(
  weekDrinks: number,
  limit: number | null,
): LimitStanding {
  if (limit === null) {
    return { kind: "none" };
  }
  if (weekDrinks === limit) {
    return { kind: "at" };
  }
  return weekDrinks < limit
    ? { kind: "under", left: limit - weekDrinks }
    : { kind: "over", over: weekDrinks - limit };
}
