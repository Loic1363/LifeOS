import type {
  AlcoholFreeStretchResponse,
  CalendarDateText,
  DaySummary,
  GoalsResponse,
  WeekProgressResponse,
} from "@lifeos/contracts";
import { stretchParts, toLocalDate, type StretchParts } from "../../../data";
import type { DayAmounts, LimitStanding, Sentence } from "../../../language";
import type { Wording } from "../../../style";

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

export function longDurationOf(
  { months, days }: StretchParts,
  { formats }: Wording,
): string {
  if (months === 0) {
    return formats.formatDays(days);
  }
  return formats.formatListed([
    formats.formatMonths(months),
    ...(days === 0 ? [] : [formats.formatDays(days)]),
  ]);
}

function shortDurationOf(
  { hours, minutes }: StretchParts,
  { formats }: Wording,
): string {
  return hours > 0
    ? formats.formatAmount(hours, "h")
    : formats.formatAmount(minutes, "min");
}

function amountsOf(day: DaySummary, { formats }: Wording): DayAmounts {
  return {
    water: day.waterMl > 0 ? formats.formatVolume(day.waterMl) : null,
    coffees: day.coffeeCups,
  };
}

export interface DrinksSentenceSources {
  readonly today: CalendarDateText;
  readonly chosen: CalendarDateText;
  readonly days: readonly DaySummary[];
  readonly weeks: readonly WeekProgressResponse[];
  readonly goals: GoalsResponse | undefined;
  readonly stretch: AlcoholFreeStretchResponse;
  readonly now: Date;
  readonly short: boolean;
}

function pastSentence(
  { chosen, days }: DrinksSentenceSources,
  wording: Wording,
): Sentence {
  const { sentences } = wording.messages.studioDrinks;
  const name = wording.formats.formatDayInFull(toLocalDate(chosen));
  const day = days.find(({ date }) => date === chosen);
  if (day?.logged !== true) {
    return sentences.pastNotLogged(name);
  }
  return day.alcoholicDrinks > 0
    ? sentences.pastDrinks(name, day.alcoholicDrinks, amountsOf(day, wording))
    : sentences.pastFree(name, amountsOf(day, wording));
}

function todaySentence(
  { today, days, weeks, goals, stretch, now, short }: DrinksSentenceSources,
  wording: Wording,
): Sentence {
  const { sentences } = wording.messages.studioDrinks;
  const week = weeks.at(-1)?.alcohol;
  const freeDays = week?.alcoholFreeDays ?? 0;
  if (stretch.state === "no_data") {
    return sentences.noDrinkYet(freeDays);
  }
  const day = days.find(({ date }) => date === today);
  if (day !== undefined && day.alcoholicDrinks > 0) {
    const weekDrinks = week?.drinks ?? day.alcoholicDrinks;
    return sentences.drinksToday(
      day.alcoholicDrinks,
      weekDrinks,
      limitStandingOf(weekDrinks, goals?.weeklyDrinkLimit ?? null),
    );
  }
  const elapsed = stretchParts(new Date(stretch.currentStretchStart), now);
  if (elapsed.months === 0 && elapsed.days === 0) {
    return sentences.recentDrink(shortDurationOf(elapsed, wording), freeDays);
  }
  const duration = longDurationOf(elapsed, wording);
  if (short && day !== undefined) {
    const amounts = amountsOf(day, wording);
    if (amounts.water !== null || amounts.coffees > 0) {
      return sentences.shortStreak(duration, amounts);
    }
  }
  if (stretch.countedFrom === "fresh_start") {
    return sentences.freshStart(duration, freeDays);
  }
  if (stretch.longestStretch.end === null) {
    return sentences.longestStreak(duration, freeDays);
  }
  const best = bestInWeeks(weeks.map(({ alcohol }) => alcohol.alcoholFreeDays));
  return best === null
    ? sentences.streak(duration, freeDays)
    : sentences.bestStreak(duration, freeDays, best);
}

export function drinksSentence(
  sources: DrinksSentenceSources,
  wording: Wording,
): Sentence {
  return sources.chosen === sources.today
    ? todaySentence(sources, wording)
    : pastSentence(sources, wording);
}
