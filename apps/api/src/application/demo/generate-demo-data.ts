import {
  type CalendarDate,
  daysBetween,
  daysInMonth,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { isoWeekday } from "../../domain/calendar/iso-week.js";
import { alcoholUnits } from "../../domain/day/day-totals.js";
import {
  type DrinkServingDraft,
  createDrinkServings,
} from "../../domain/day/drink-serving.js";
import { NO_DRINK_TIMES } from "../../domain/day/drink-times.js";
import type { GarminRecords } from "../../domain/garmin/garmin-records.js";
import type { Profile } from "../../domain/profile/profile.js";
import {
  type GoalsDraft,
  WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT,
  WEEKLY_DRINK_LIMIT_DEFAULT,
  WEEKLY_ENGLISH_EPISODES_DEFAULT,
  WEEKLY_ENGLISH_HOURS_DEFAULT,
  WEEKLY_GYM_SESSIONS_DEFAULT,
  WEEKLY_NEW_SENSES_DEFAULT,
  WEEKLY_OUTINGS_DEFAULT,
  WEEKLY_PAGES_READ_DEFAULT,
} from "../../domain/goals/goals.js";
import type { ReplaceDayInput } from "../day-log/replace-day.js";
import { type DemoCalendar, generateDemoCalendar } from "./demo-calendar.js";
import { demoDrinks } from "./demo-drinks.js";
import { generateDemoGarmin } from "./demo-garmin.js";
import { type DemoGym, generateDemoGym } from "./demo-gym.js";
import { type DemoLearning, generateDemoLearning } from "./demo-learning.js";
import { type DemoPlan, generateDemoPlans } from "./demo-plans.js";
import { DEMO_PROFILE } from "./demo-profile.js";
import {
  demoDaytimeOuting,
  demoEvening,
  goesOut,
  goesOutByDay,
  withNewcomer,
} from "./demo-outing.js";
import { type DemoWord, generateDemoVocabulary } from "./demo-vocabulary.js";
import { DEMO_MEMOS } from "./demo-texts.js";
import { type DemoDay, createDemoTimeline } from "./demo-timeline.js";
import { DEMO_TODAY_WEIGHT_KG, demoWeightKg } from "./demo-weight.js";
import { HEAVY_EVENING_UNITS, demoScores } from "./demo-wellbeing.js";
import {
  type SeededRandom,
  createSeededRandom,
} from "../../domain/numbers/seeded-random.js";

export const DEMO_SEED = 20251020;
export const DEMO_DAYTIME_SEED = 20251021;
export const UNLOGGED_DAY_CHANCE = 0.05;
export const MEMO_DAY_CHANCE = 0.1;
export const DEMO_WEEKLY_DRINK_LIMIT = WEEKLY_DRINK_LIMIT_DEFAULT;
export const DEMO_WEEKLY_ALCOHOL_FREE_DAYS = WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT;
export const DEMO_WEEKLY_RUNNING_KM = 20;
export const DEMO_TARGET_WEIGHT_KG = 80;
export const DEMO_WEEKLY_WEIGHT_CHANGE_KG = -0.4;

export interface DemoData {
  readonly today: CalendarDate;
  readonly days: readonly ReplaceDayInput[];
  readonly goals: GoalsDraft;
  readonly garmin: GarminRecords;
  readonly calendar: DemoCalendar;
  readonly learning: DemoLearning;
  readonly vocabulary: readonly DemoWord[];
  readonly gym: DemoGym;
  readonly plans: readonly DemoPlan[];
  readonly profile: Profile;
}

function unitsOf(drinks: readonly DrinkServingDraft[]): number {
  const servings = createDrinkServings(drinks);
  if (!servings.ok) {
    throw new Error("The demo generator produced invalid drinks");
  }
  return alcoholUnits(servings.value);
}

const SATURDAY = 6;

function isWeekend(date: CalendarDate): boolean {
  return isoWeekday(date) >= SATURDAY;
}

function isUnlogged(day: DemoDay, random: SeededRandom): boolean {
  return (
    !day.isFirst &&
    !day.inAlwaysLoggedTail &&
    random.chance(UNLOGGED_DAY_CHANCE)
  );
}

export function oneYearAfter(date: CalendarDate): CalendarDate {
  const year = date.year + 1;
  return unsafeCalendarDate(
    year,
    date.month,
    Math.min(date.day, daysInMonth(year, date.month)),
  );
}

export const DEMO_NIGHTLY_SLEEP_MINUTES = 480;
export const DEMO_BEDTIME = "23:30";

export function demoGoals(today: CalendarDate): GoalsDraft {
  return {
    weeklyDrinkLimit: DEMO_WEEKLY_DRINK_LIMIT,
    weeklyAlcoholFreeDays: DEMO_WEEKLY_ALCOHOL_FREE_DAYS,
    weeklyRunningKm: DEMO_WEEKLY_RUNNING_KM,
    weeklyEnglishEpisodes: WEEKLY_ENGLISH_EPISODES_DEFAULT,
    weeklyEnglishHours: WEEKLY_ENGLISH_HOURS_DEFAULT,
    weeklyPagesRead: WEEKLY_PAGES_READ_DEFAULT,
    weeklyNewSenses: WEEKLY_NEW_SENSES_DEFAULT,
    weeklyOutings: WEEKLY_OUTINGS_DEFAULT,
    weeklyGymSessions: WEEKLY_GYM_SESSIONS_DEFAULT,
    nightlySleepMinutes: DEMO_NIGHTLY_SLEEP_MINUTES,
    bedtime: DEMO_BEDTIME,
    planStartDate: formatCalendarDate(today),
    planStartWeightKg: DEMO_TODAY_WEIGHT_KG,
    targetWeightKg: DEMO_TARGET_WEIGHT_KG,
    targetWeightDate: formatCalendarDate(oneYearAfter(today)),
    weeklyWeightChangeKg: DEMO_WEEKLY_WEIGHT_CHANGE_KG,
  };
}

export function generateDemoData(today: CalendarDate): DemoData {
  const timeline = createDemoTimeline(today);
  const random = createSeededRandom(DEMO_SEED);
  const daytimeRandom = createSeededRandom(DEMO_DAYTIME_SEED);
  const days: ReplaceDayInput[] = [];
  let previousHeavyEveningIndex: number | null = null;

  for (const day of timeline.days) {
    if (isUnlogged(day, random)) {
      continue;
    }
    const wentOut = goesOut(day, random);
    const drinks = demoDrinks(day, wentOut, random);
    const scores = demoScores(
      {
        wentOut,
        afterHeavyEvening: previousHeavyEveningIndex === day.index - 1,
      },
      random,
    );
    if (wentOut && unitsOf(drinks) > HEAVY_EVENING_UNITS) {
      previousHeavyEveningIndex = day.index;
    }
    days.push({
      date: formatCalendarDate(day.date),
      weightKg: demoWeightKg(day, timeline, random),
      drinks,
      drinkTimes: NO_DRINK_TIMES,
      outings: [
        ...(goesOutByDay(isWeekend(day.date), daytimeRandom)
          ? [
              withNewcomer(
                demoDaytimeOuting(daytimeRandom),
                daysBetween(day.date, today),
              ),
            ]
          : []),
        ...(wentOut ? [demoEvening(random)] : []),
      ],
      mood: scores.mood,
      energy: scores.energy,
      memo: random.chance(MEMO_DAY_CHANCE) ? random.pick(DEMO_MEMOS) : null,
    });
  }

  const learning = generateDemoLearning(today);
  return {
    today,
    days,
    goals: demoGoals(today),
    garmin: generateDemoGarmin(timeline, days),
    calendar: generateDemoCalendar(today),
    learning,
    vocabulary: generateDemoVocabulary(learning, today),
    gym: generateDemoGym(today),
    plans: generateDemoPlans(today, learning.series.name),
    profile: DEMO_PROFILE,
  };
}
