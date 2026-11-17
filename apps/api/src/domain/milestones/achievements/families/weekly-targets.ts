import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
  formatCalendarDate,
} from "../../../calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  isoWeekOf,
  isoWeekStart,
} from "../../../calendar/iso-week.js";
import { isLogged } from "../../../day/day-log.js";
import { alcoholicDrinks } from "../../../day/day-totals.js";
import { isAlcoholFree } from "../../../day/drink-statistics.js";
import {
  WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT,
  WEEKLY_DRINK_LIMIT_DEFAULT,
  WEEKLY_ENGLISH_EPISODES_DEFAULT,
  WEEKLY_GYM_SESSIONS_DEFAULT,
  WEEKLY_NEW_SENSES_DEFAULT,
  WEEKLY_OUTINGS_DEFAULT,
  WEEKLY_PAGES_READ_DEFAULT,
} from "../../../goals/goals.js";
import { sessionDays, setsPerDay } from "../../../gym/gym-session.js";
import { newSenseDays } from "../../../learning/new-senses.js";
import { withPagesRead } from "../../../learning/reading-progress.js";
import { weeklyRunningTargetKm } from "../../traits/activity-trait.js";
import { type FamilyRule, counted } from "../family-rule.js";
import {
  type AchievementHistory,
  earliestOf,
  runsOf,
  weekKey,
} from "../history.js";
import { type ParameterRules, type Parameters, textOf } from "../parameters.js";
import {
  type DatedAmount,
  type DatedFlag,
  countOf,
  longestSequence,
} from "../series.js";

export const WEEKLY_TARGETS = [
  "running",
  "gym",
  "outings",
  "episodes",
  "pages",
  "words",
  "drink-limit",
  "alcohol-free-days",
] as const;

type WeeklyTarget = (typeof WEEKLY_TARGETS)[number];

const METRES_PER_KILOMETRE = 1000;

const TARGET_PARAMETERS: ParameterRules = {
  target: { kind: "choice", options: WEEKLY_TARGETS },
};

interface WeekRule {
  readonly amounts: readonly DatedAmount[];
  readonly isMet: (total: number, loggedDays: number) => boolean;
}

function once(dates: readonly CalendarDate[]): readonly DatedAmount[] {
  return dates.map((date) => ({ date, amount: 1 }));
}

function weekRuleOf(history: AchievementHistory, target: string): WeekRule {
  const { goals } = history;
  const atLeast =
    (goal: number) =>
    (total: number): boolean =>
      total >= goal;
  switch (target as WeeklyTarget) {
    case "running":
      return {
        amounts: runsOf(history).map(({ date, run }) => ({
          date,
          amount: (run.distanceM ?? 0) / METRES_PER_KILOMETRE,
        })),
        isMet: atLeast(weeklyRunningTargetKm(goals.weeklyRunningKm)),
      };
    case "gym":
      return {
        amounts: once(sessionDays(setsPerDay(history.workouts))),
        isMet: atLeast(goals.weeklyGymSessions ?? WEEKLY_GYM_SESSIONS_DEFAULT),
      };
    case "outings":
      return {
        amounts: history.days.map((day) => ({
          date: day.date,
          amount: day.outings.length,
        })),
        isMet: atLeast(goals.weeklyOutings ?? WEEKLY_OUTINGS_DEFAULT),
      };
    case "episodes":
      return {
        amounts: once(
          history.series.flatMap((series) =>
            series.viewings
              .filter((viewing) => viewing.audioLanguage === "english")
              .map((viewing) => viewing.day),
          ),
        ),
        isMet: atLeast(
          goals.weeklyEnglishEpisodes ?? WEEKLY_ENGLISH_EPISODES_DEFAULT,
        ),
      };
    case "pages":
      return {
        amounts: history.books.flatMap((book) =>
          withPagesRead(book.marks).map((entry) => ({
            date: entry.day,
            amount: entry.pagesRead,
          })),
        ),
        isMet: atLeast(goals.weeklyPagesRead ?? WEEKLY_PAGES_READ_DEFAULT),
      };
    case "words":
      return {
        amounts: once(newSenseDays(history.words)),
        isMet: atLeast(goals.weeklyNewSenses ?? WEEKLY_NEW_SENSES_DEFAULT),
      };
    case "drink-limit": {
      const limit = goals.weeklyDrinkLimit ?? WEEKLY_DRINK_LIMIT_DEFAULT;
      return {
        amounts: history.days.map((day) => ({
          date: day.date,
          amount: alcoholicDrinks(day.drinks),
        })),
        isMet: (total, loggedDays) => loggedDays > 0 && total <= limit,
      };
    }
    case "alcohol-free-days":
      return {
        amounts: once(
          history.days.filter(isAlcoholFree).map((day) => day.date),
        ),
        isMet: atLeast(
          goals.weeklyAlcoholFreeDays ?? WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT,
        ),
      };
  }
}

function totalsPerWeek(
  amounts: readonly DatedAmount[],
): ReadonlyMap<string, number> {
  const totals = new Map<string, number>();
  for (const { date, amount } of amounts) {
    const key = weekKey(date);
    totals.set(key, (totals.get(key) ?? 0) + amount);
  }
  return totals;
}

function historyStart(history: AchievementHistory): CalendarDate | null {
  return earliestOf([
    ...history.days.filter(isLogged).map((day) => day.date),
    ...history.sleeps.map((sleep) => sleep.date),
    ...runsOf(history).map((run) => run.date),
    ...history.workouts.map((workout) => workout.day),
  ]);
}

export function endedWeeks(
  history: AchievementHistory,
  target: string,
): readonly DatedFlag[] {
  const start = historyStart(history);
  if (start === null) {
    return [];
  }
  const rule = weekRuleOf(history, target);
  const totals = totalsPerWeek(rule.amounts);
  const logged = totalsPerWeek(
    once(history.days.filter(isLogged).map((day) => day.date)),
  );
  const weeks: DatedFlag[] = [];
  for (
    let weekStart = isoWeekStart(isoWeekOf(start));
    compareCalendarDates(addDays(weekStart, DAYS_PER_WEEK - 1), history.today) <
    0;
    weekStart = addDays(weekStart, DAYS_PER_WEEK)
  ) {
    const key = formatCalendarDate(weekStart);
    weeks.push({
      date: addDays(weekStart, DAYS_PER_WEEK - 1),
      kept: rule.isMet(totals.get(key) ?? 0, logged.get(key) ?? 0),
    });
  }
  return weeks;
}

function targetOf(parameters: Parameters): string {
  return textOf(parameters, "target") ?? WEEKLY_TARGETS[0];
}

export const weeksAtTarget: FamilyRule = {
  parameters: TARGET_PARAMETERS,
  unit: () => counted("week"),
  series: (history, parameters) =>
    countOf(
      endedWeeks(history, targetOf(parameters))
        .filter((week) => week.kept)
        .map((week) => week.date),
    ),
};

export const weeksAtTargetInARow: FamilyRule = {
  parameters: TARGET_PARAMETERS,
  unit: () => counted("week in a row", "weeks in a row"),
  series: (history, parameters) =>
    longestSequence(endedWeeks(history, targetOf(parameters))),
};
