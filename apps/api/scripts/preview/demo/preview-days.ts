import type { ReplaceDayInput } from "../../../src/application/day-log/replace-day.ts";
import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
} from "../../../src/domain/calendar/calendar-date.ts";
import { instantOfLocalTime } from "../../../src/domain/calendar/local-day.ts";
import { formatMinuteOfDay } from "../../../src/domain/calendar/time-of-day.ts";
import type { DrinkServingDraft } from "../../../src/domain/day/drink-serving.ts";
import {
  type DrinkTimes,
  NO_DRINK_TIMES,
} from "../../../src/domain/day/drink-times.ts";
import type { OutingDraft } from "../../../src/domain/day/outing.ts";
import {
  type SeededRandom,
  createSeededRandom,
} from "../../../src/domain/numbers/seeded-random.ts";
import { energyLostAfter } from "./preview-links.ts";
import {
  PREVIEW_DAYS,
  PREVIEW_SEED,
  type PreviewDay,
  previewDays,
  rounded,
} from "./preview-period.ts";
import {
  PREVIEW_ALCOHOL_FREE_EVENING,
  PREVIEW_DAYTIMES,
  PREVIEW_EVENINGS,
  PREVIEW_LATE_EVENING,
  PREVIEW_NEWCOMER,
  PREVIEW_LONG_HIKE,
  PREVIEW_MEMOS,
  type PreviewOutingText,
} from "./preview-texts.ts";

export const START_WEIGHT_KG = 103.8;
export const TODAY_WEIGHT_KG = 100.6;
export const LAST_DRINK_DAYS_AGO = 9;
export const LAST_DRINK_MINUTES = [20 * 60 + 40, 21 * 60 + 55] as const;
export const HIKE_DAYS_AGO = 44;
export const ALCOHOL_FREE_EVENING_DAYS_AGO = 2;
export const NEWCOMER_DAYS = 20;
export const LATE_EVENING_DAYS_AGO = 6;
const OPEN_ENDED_EVERY_DAYS = 3;
const OPEN_ENDED_DAY = 1;
export const ALWAYS_LOGGED_RECENT_DAYS = 21;

const DAYS_SEED = PREVIEW_SEED + 1;
const WEIGHT_NOISE_KG = 0.3;
const WEIGHT_CURVE = 1.15;
const UNLOGGED_DAY_CHANCE = 0.04;
const NO_WEIGHT_CHANCE = 0.12;
const WEEKEND_EVENING_CHANCE = 0.32;
const WEEKDAY_EVENING_CHANCE = 0.04;
const WEEKEND_DAYTIME_CHANCE = 0.25;
const WEEKDAY_DAYTIME_CHANCE = 0.05;
const WEEKEND_BEER_CHANCE = 0.45;
const WEEKDAY_BEER_CHANCE = 0.08;
const WINE_CHANCE = 0.06;
const COFFEE_CHANCE = 0.85;
const SODA_CHANCE = 0.12;
const SCORED_DAY_CHANCE = 0.9;
const MEMO_CHANCE = 0.08;
const FRIDAY = 5;
const SATURDAY = 6;
const SUNDAY = 7;
const QUARTER_HOUR = 15;
const WATER_GLASS_ML = 250;
const BEER_ML = 500;
const WINE_GLASS_ML = 125;
const SODA_CAN_ML = 330;

function serving(
  type: DrinkServingDraft["type"],
  quantity: number,
  sizeMl: number | null,
): DrinkServingDraft {
  return { type, sizeMl, quantity, abvPercent: null };
}

function isWeekendNight(day: PreviewDay): boolean {
  return day.weekday === FRIDAY || day.weekday === SATURDAY;
}

function isWeekend(day: PreviewDay): boolean {
  return day.weekday === SATURDAY || day.weekday === SUNDAY;
}

function quarterBetween(
  random: SeededRandom,
  earliestMinute: number,
  latestMinute: number,
): number {
  return (
    earliestMinute +
    random.integer(0, (latestMinute - earliestMinute) / QUARTER_HOUR) *
      QUARTER_HOUR
  );
}

function outingOf(
  text: PreviewOutingText,
  startMinute: number,
  endMinute: number,
): OutingDraft {
  return {
    description: text.description,
    start: formatMinuteOfDay(startMinute),
    end: formatMinuteOfDay(endMinute),
    people: text.people,
  };
}

function withoutEndSometimes(
  outing: OutingDraft,
  day: PreviewDay,
): OutingDraft {
  return day.daysAgo % OPEN_ENDED_EVERY_DAYS === OPEN_ENDED_DAY
    ? { ...outing, end: null }
    : outing;
}

function withNewcomer(outing: OutingDraft, day: PreviewDay): OutingDraft {
  return day.daysAgo < NEWCOMER_DAYS &&
    outing.people.length > 0 &&
    !outing.people.includes(PREVIEW_NEWCOMER)
    ? { ...outing, people: [...outing.people, PREVIEW_NEWCOMER] }
    : outing;
}

function drawnEveningOuting(
  day: PreviewDay,
  random: SeededRandom,
): OutingDraft | null {
  if (day.daysAgo === ALCOHOL_FREE_EVENING_DAYS_AGO) {
    return outingOf(PREVIEW_ALCOHOL_FREE_EVENING, 19 * 60, 23 * 60);
  }
  const chance = isWeekendNight(day)
    ? WEEKEND_EVENING_CHANCE
    : WEEKDAY_EVENING_CHANCE;
  if (day.daysAgo === 0 || !random.chance(chance)) {
    return null;
  }
  const start = quarterBetween(random, 19 * 60, 21 * 60);
  const text = random.pick(PREVIEW_EVENINGS);
  return outingOf(
    text,
    start,
    isWeekendNight(day)
      ? start + random.integer(18, 26) * QUARTER_HOUR
      : Math.min(23 * 60 + 45, start + random.integer(8, 14) * QUARTER_HOUR),
  );
}

function eveningOuting(
  day: PreviewDay,
  random: SeededRandom,
): OutingDraft | null {
  const drawn = drawnEveningOuting(day, random);
  return day.daysAgo === LATE_EVENING_DAYS_AGO
    ? outingOf(PREVIEW_LATE_EVENING, 21 * 60 + 30, 26 * 60 + 30)
    : drawn;
}

function daytimeOuting(
  day: PreviewDay,
  random: SeededRandom,
): OutingDraft | null {
  if (day.daysAgo === HIKE_DAYS_AGO) {
    return outingOf(PREVIEW_LONG_HIKE, 9 * 60, 16 * 60 + 30);
  }
  const chance = isWeekend(day)
    ? WEEKEND_DAYTIME_CHANCE
    : WEEKDAY_DAYTIME_CHANCE;
  if (day.daysAgo === 0 || !random.chance(chance)) {
    return null;
  }
  const start = quarterBetween(random, 10 * 60, 14 * 60);
  return outingOf(
    random.pick(PREVIEW_DAYTIMES),
    start,
    start + random.integer(8, 16) * QUARTER_HOUR,
  );
}

function alcohol(
  day: PreviewDay,
  wentOut: boolean,
  random: SeededRandom,
): DrinkServingDraft[] {
  if (day.daysAgo === LAST_DRINK_DAYS_AGO) {
    return [serving("beer", LAST_DRINK_MINUTES.length, BEER_ML)];
  }
  if (day.daysAgo < LAST_DRINK_DAYS_AGO) {
    return [];
  }
  const servings: DrinkServingDraft[] = [];
  const beerChance = isWeekendNight(day)
    ? WEEKEND_BEER_CHANCE
    : WEEKDAY_BEER_CHANCE;
  if (wentOut) {
    servings.push(serving("beer", random.integer(2, 4), BEER_ML));
  } else if (random.chance(beerChance)) {
    servings.push(serving("beer", random.integer(1, 2), BEER_ML));
  }
  if (random.chance(WINE_CHANCE)) {
    servings.push(serving("wine", random.integer(1, 2), WINE_GLASS_ML));
  }
  return servings;
}

function drinksOf(
  day: PreviewDay,
  wentOut: boolean,
  random: SeededRandom,
): DrinkServingDraft[] {
  const servings = [serving("water", random.integer(5, 10), WATER_GLASS_ML)];
  if (random.chance(COFFEE_CHANCE)) {
    servings.push(serving("coffee", random.integer(1, 3), null));
  }
  if (random.chance(SODA_CHANCE)) {
    servings.push(serving("soda", 1, SODA_CAN_ML));
  }
  return [...servings, ...alcohol(day, wentOut, random)];
}

function drinkTimesOf(day: PreviewDay): DrinkTimes {
  if (day.daysAgo !== LAST_DRINK_DAYS_AGO) {
    return NO_DRINK_TIMES;
  }
  return {
    ...NO_DRINK_TIMES,
    beer: LAST_DRINK_MINUTES.map((minute) =>
      instantOfLocalTime(day.date, minute),
    ),
  };
}

export function lastDrinkInstant(today: CalendarDate): Date {
  const day = previewDays(today).find(
    (candidate) => candidate.daysAgo === LAST_DRINK_DAYS_AGO,
  );
  if (day === undefined) {
    throw new Error("The preview period has no last drink day");
  }
  return instantOfLocalTime(day.date, LAST_DRINK_MINUTES.at(-1) ?? 0);
}

function weightOf(day: PreviewDay, random: SeededRandom): number | null {
  if (day.daysAgo === 0) {
    return TODAY_WEIGHT_KG;
  }
  if (random.chance(NO_WEIGHT_CHANCE)) {
    return null;
  }
  const share = (day.daysAgo / (PREVIEW_DAYS - 1)) ** WEIGHT_CURVE;
  const trend = TODAY_WEIGHT_KG + (START_WEIGHT_KG - TODAY_WEIGHT_KG) * share;
  return rounded(
    trend + random.between(-WEIGHT_NOISE_KG, WEIGHT_NOISE_KG) + 0.1,
    1,
  );
}

function score(value: number): number {
  return Math.min(5, Math.max(1, Math.round(value)));
}

function isUnlogged(day: PreviewDay, random: SeededRandom): boolean {
  return (
    day.daysAgo < PREVIEW_DAYS - 1 &&
    day.daysAgo >= ALWAYS_LOGGED_RECENT_DAYS &&
    day.daysAgo !== HIKE_DAYS_AGO &&
    day.daysAgo !== LAST_DRINK_DAYS_AGO &&
    random.chance(UNLOGGED_DAY_CHANCE)
  );
}

function dayLogOf(
  day: PreviewDay,
  dayBefore: ReplaceDayInput | undefined,
  random: SeededRandom,
): ReplaceDayInput {
  const evening = eveningOuting(day, random);
  const daytime = daytimeOuting(day, random);
  const wentOut =
    evening !== null && day.daysAgo !== ALCOHOL_FREE_EVENING_DAYS_AGO;
  const scored = day.daysAgo === 0 || random.chance(SCORED_DAY_CHANCE);
  const lift = evening === null ? 0 : 0.6;
  return {
    date: formatCalendarDate(day.date),
    weightKg: weightOf(day, random),
    drinks: drinksOf(day, wentOut, random),
    drinkTimes: drinkTimesOf(day),
    outings: [
      ...(daytime === null
        ? []
        : [withNewcomer(withoutEndSometimes(daytime, day), day)]),
      ...(evening === null ? [] : [withNewcomer(evening, day)]),
    ],
    mood: scored ? score(random.between(2.8, 4.4) + lift) : null,
    energy: scored
      ? score(random.between(2.8, 4.4) - energyLostAfter(dayBefore))
      : null,
    memo: random.chance(MEMO_CHANCE) ? random.pick(PREVIEW_MEMOS) : null,
  };
}

export function generatePreviewDays(
  today: CalendarDate,
): readonly ReplaceDayInput[] {
  const random = createSeededRandom(DAYS_SEED);
  const logged: ReplaceDayInput[] = [];
  for (const day of previewDays(today)) {
    if (!isUnlogged(day, random)) {
      const yesterday = formatCalendarDate(addDays(day.date, -1));
      const last = logged.at(-1);
      logged.push(
        dayLogOf(day, last?.date === yesterday ? last : undefined, random),
      );
    }
  }
  return logged;
}

export function wentOutInTheEvening(day: ReplaceDayInput): boolean {
  return day.outings.some(
    (outing) => outing.start !== null && outing.start >= "19:00",
  );
}
