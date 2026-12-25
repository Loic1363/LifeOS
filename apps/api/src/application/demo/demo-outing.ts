import { formatMinuteOfDay } from "../../domain/calendar/time-of-day.js";
import type { OutingDraft } from "../../domain/day/outing.js";
import {
  DEMO_DAYTIME_OUTINGS,
  DEMO_EVENINGS,
  type DemoOutingText,
} from "./demo-texts.js";
import type { DemoDay } from "./demo-timeline.js";
import type { SeededRandom } from "../../domain/numbers/seeded-random.js";

export const EARLIEST_START_MINUTE = 19 * 60;
export const LATEST_START_MINUTE = 22 * 60;
export const EARLIEST_DAYTIME_START_MINUTE = 10 * 60;
export const LATEST_DAYTIME_START_MINUTE = 15 * 60;
export const DAYTIME_WEEKEND_CHANCE = 0.3;
export const DAYTIME_WEEKDAY_CHANCE = 0.08;

export const DEMO_NEWCOMER = "Nora";
export const NEWCOMER_DAYS = 25;

const QUARTER_HOUR = 15;
const WEEKEND_NIGHT_CHANCE = 0.38;
const WEEKDAY_CHANCE = 0.04;
const AFTER_MIDNIGHT_CHANCE = 0.5;
const LATEST_NEXT_DAY_END_MINUTE = 3 * 60;
const LATEST_SAME_DAY_END_MINUTE = 23 * 60 + 45;
const SHORTEST_SAME_DAY_QUARTERS = 6;
const DAYTIME_WITHOUT_TIMES_CHANCE = 0.15;
const DAYTIME_WITHOUT_END_CHANCE = 0.1;
const SHORTEST_DAYTIME_QUARTERS = 4;
const LONGEST_DAYTIME_QUARTERS = 12;

export function goesOut(day: DemoDay, random: SeededRandom): boolean {
  return random.chance(
    day.isWeekendNight ? WEEKEND_NIGHT_CHANCE : WEEKDAY_CHANCE,
  );
}

function quarterHours(minutes: number): number {
  return Math.floor(minutes / QUARTER_HOUR);
}

function startMinute(random: SeededRandom): number {
  const quarters = random.integer(
    0,
    quarterHours(LATEST_START_MINUTE - EARLIEST_START_MINUTE),
  );
  return EARLIEST_START_MINUTE + quarters * QUARTER_HOUR;
}

function outingOf(
  text: DemoOutingText,
  start: number | null,
  end: number | null,
): OutingDraft {
  return {
    description: text.description,
    start: start === null ? null : formatMinuteOfDay(start),
    end: end === null ? null : formatMinuteOfDay(end),
    people: text.people,
  };
}

export function demoEvening(random: SeededRandom): OutingDraft {
  const text = random.pick(DEMO_EVENINGS);
  const start = startMinute(random);
  if (random.chance(AFTER_MIDNIGHT_CHANCE)) {
    const end =
      random.integer(1, quarterHours(LATEST_NEXT_DAY_END_MINUTE)) *
      QUARTER_HOUR;
    return outingOf(text, start, end);
  }
  const end =
    start +
    random.integer(
      SHORTEST_SAME_DAY_QUARTERS,
      quarterHours(LATEST_SAME_DAY_END_MINUTE - start),
    ) *
      QUARTER_HOUR;
  return outingOf(text, start, end);
}

export function isDemoEvening(outing: OutingDraft): boolean {
  return DEMO_EVENINGS.some((text) => text.description === outing.description);
}

export function goesOutByDay(
  isWeekend: boolean,
  random: SeededRandom,
): boolean {
  return random.chance(
    isWeekend ? DAYTIME_WEEKEND_CHANCE : DAYTIME_WEEKDAY_CHANCE,
  );
}

export function demoDaytimeOuting(random: SeededRandom): OutingDraft {
  const text = random.pick(DEMO_DAYTIME_OUTINGS);
  const start =
    EARLIEST_DAYTIME_START_MINUTE +
    random.integer(
      0,
      quarterHours(LATEST_DAYTIME_START_MINUTE - EARLIEST_DAYTIME_START_MINUTE),
    ) *
      QUARTER_HOUR;
  const end =
    start +
    random.integer(SHORTEST_DAYTIME_QUARTERS, LONGEST_DAYTIME_QUARTERS) *
      QUARTER_HOUR;
  if (random.chance(DAYTIME_WITHOUT_TIMES_CHANCE)) {
    return outingOf(text, null, null);
  }
  return random.chance(DAYTIME_WITHOUT_END_CHANCE)
    ? outingOf(text, start, null)
    : outingOf(text, start, end);
}

export function withNewcomer(
  outing: OutingDraft,
  daysBeforeToday: number,
): OutingDraft {
  return daysBeforeToday < NEWCOMER_DAYS &&
    outing.people.length > 0 &&
    !outing.people.includes(DEMO_NEWCOMER)
    ? { ...outing, people: [...outing.people, DEMO_NEWCOMER] }
    : outing;
}
