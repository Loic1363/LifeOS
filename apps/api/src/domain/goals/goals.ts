import {
  type CalendarDate,
  compareCalendarDates,
  parseCalendarDate,
} from "../calendar/calendar-date.js";
import {
  type NumberBounds,
  validateOptionalBoundedNumber,
} from "../validation/bounded-number.js";
import { IssueCollector, type Validated } from "../validation/issue.js";
import { WEIGHT_KG_DECIMALS } from "../day/day-fields.js";
import { parseMinuteOfDay } from "../calendar/time-of-day.js";

export const WEEKLY_DRINK_LIMIT_MIN = 0;
export const WEEKLY_DRINK_LIMIT_MAX = 50;
export const WEEKLY_DRINK_LIMIT_DEFAULT = 7;
export const WEEKLY_ALCOHOL_FREE_DAYS_MIN = 0;
export const WEEKLY_ALCOHOL_FREE_DAYS_MAX = 7;
export const WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT = 5;
export const WEEKLY_RUNNING_KM_MIN = 0;
export const WEEKLY_RUNNING_KM_MAX = 300;
export const WEEKLY_RUNNING_KM_DECIMALS = 1;
export const WEEKLY_ENGLISH_EPISODES_MIN = 1;
export const WEEKLY_ENGLISH_EPISODES_MAX = 50;
export const WEEKLY_ENGLISH_EPISODES_DEFAULT = 5;
export const WEEKLY_ENGLISH_HOURS_MIN = 0.5;
export const WEEKLY_ENGLISH_HOURS_MAX = 100;
export const WEEKLY_ENGLISH_HOURS_DECIMALS = 1;
export const WEEKLY_ENGLISH_HOURS_DEFAULT = 5;
export const WEEKLY_PAGES_READ_MIN = 1;
export const WEEKLY_PAGES_READ_MAX = 2000;
export const WEEKLY_PAGES_READ_DEFAULT = 100;
export const WEEKLY_NEW_SENSES_MIN = 1;
export const WEEKLY_NEW_SENSES_MAX = 500;
export const WEEKLY_NEW_SENSES_DEFAULT = 30;
export const WEEKLY_OUTINGS_MIN = 1;
export const WEEKLY_OUTINGS_MAX = 14;
export const WEEKLY_OUTINGS_DEFAULT = 2;
export const WEEKLY_GYM_SESSIONS_MIN = 1;
export const WEEKLY_GYM_SESSIONS_MAX = 7;
export const WEEKLY_GYM_SESSIONS_DEFAULT = 3;
export const NIGHTLY_SLEEP_MINUTES_MIN = 240;
export const NIGHTLY_SLEEP_MINUTES_MAX = 720;
export const NIGHTLY_SLEEP_MINUTES_STEP = 15;
export const TARGET_WEIGHT_KG_MIN = 20;
export const TARGET_WEIGHT_KG_MAX = 300;
export const WEEKLY_WEIGHT_CHANGE_KG_MIN = -5;
export const WEEKLY_WEIGHT_CHANGE_KG_MAX = 5;

export const WEEKLY_DRINK_LIMIT_BOUNDS: NumberBounds = {
  name: "weeklyDrinkLimit",
  minimum: WEEKLY_DRINK_LIMIT_MIN,
  maximum: WEEKLY_DRINK_LIMIT_MAX,
  decimals: 0,
};

export const WEEKLY_ALCOHOL_FREE_DAYS_BOUNDS: NumberBounds = {
  name: "weeklyAlcoholFreeDays",
  minimum: WEEKLY_ALCOHOL_FREE_DAYS_MIN,
  maximum: WEEKLY_ALCOHOL_FREE_DAYS_MAX,
  decimals: 0,
};

export const WEEKLY_RUNNING_KM_BOUNDS: NumberBounds = {
  name: "weeklyRunningKm",
  minimum: WEEKLY_RUNNING_KM_MIN,
  maximum: WEEKLY_RUNNING_KM_MAX,
  decimals: WEEKLY_RUNNING_KM_DECIMALS,
};

export const WEEKLY_ENGLISH_EPISODES_BOUNDS: NumberBounds = {
  name: "weeklyEnglishEpisodes",
  minimum: WEEKLY_ENGLISH_EPISODES_MIN,
  maximum: WEEKLY_ENGLISH_EPISODES_MAX,
  decimals: 0,
};

export const WEEKLY_ENGLISH_HOURS_BOUNDS: NumberBounds = {
  name: "weeklyEnglishHours",
  minimum: WEEKLY_ENGLISH_HOURS_MIN,
  maximum: WEEKLY_ENGLISH_HOURS_MAX,
  decimals: WEEKLY_ENGLISH_HOURS_DECIMALS,
};

export const WEEKLY_PAGES_READ_BOUNDS: NumberBounds = {
  name: "weeklyPagesRead",
  minimum: WEEKLY_PAGES_READ_MIN,
  maximum: WEEKLY_PAGES_READ_MAX,
  decimals: 0,
};

export const WEEKLY_NEW_SENSES_BOUNDS: NumberBounds = {
  name: "weeklyNewSenses",
  minimum: WEEKLY_NEW_SENSES_MIN,
  maximum: WEEKLY_NEW_SENSES_MAX,
  decimals: 0,
};

export const WEEKLY_OUTINGS_BOUNDS: NumberBounds = {
  name: "weeklyOutings",
  minimum: WEEKLY_OUTINGS_MIN,
  maximum: WEEKLY_OUTINGS_MAX,
  decimals: 0,
};

export const WEEKLY_GYM_SESSIONS_BOUNDS: NumberBounds = {
  name: "weeklyGymSessions",
  minimum: WEEKLY_GYM_SESSIONS_MIN,
  maximum: WEEKLY_GYM_SESSIONS_MAX,
  decimals: 0,
};

export const NIGHTLY_SLEEP_MINUTES_BOUNDS: NumberBounds = {
  name: "nightlySleepMinutes",
  minimum: NIGHTLY_SLEEP_MINUTES_MIN,
  maximum: NIGHTLY_SLEEP_MINUTES_MAX,
  decimals: 0,
};

export const PLAN_START_WEIGHT_KG_BOUNDS: NumberBounds = {
  name: "planStartWeightKg",
  minimum: TARGET_WEIGHT_KG_MIN,
  maximum: TARGET_WEIGHT_KG_MAX,
  decimals: WEIGHT_KG_DECIMALS,
};

export const TARGET_WEIGHT_KG_BOUNDS: NumberBounds = {
  name: "targetWeightKg",
  minimum: TARGET_WEIGHT_KG_MIN,
  maximum: TARGET_WEIGHT_KG_MAX,
  decimals: WEIGHT_KG_DECIMALS,
};

export const WEEKLY_WEIGHT_CHANGE_KG_BOUNDS: NumberBounds = {
  name: "weeklyWeightChangeKg",
  minimum: WEEKLY_WEIGHT_CHANGE_KG_MIN,
  maximum: WEEKLY_WEIGHT_CHANGE_KG_MAX,
  decimals: WEIGHT_KG_DECIMALS,
};

export interface Goals {
  readonly weeklyDrinkLimit: number | null;
  readonly weeklyAlcoholFreeDays: number | null;
  readonly weeklyRunningKm: number | null;
  readonly weeklyEnglishEpisodes: number | null;
  readonly weeklyEnglishHours: number | null;
  readonly weeklyPagesRead: number | null;
  readonly weeklyNewSenses: number | null;
  readonly weeklyOutings: number | null;
  readonly weeklyGymSessions: number | null;
  readonly nightlySleepMinutes: number | null;
  readonly bedtimeMinute: number | null;
  readonly planStartDate: CalendarDate | null;
  readonly planStartWeightKg: number | null;
  readonly targetWeightKg: number | null;
  readonly targetWeightDate: CalendarDate | null;
  readonly weeklyWeightChangeKg: number | null;
}

export interface GoalsDraft {
  readonly weeklyDrinkLimit: number | null;
  readonly weeklyAlcoholFreeDays: number | null;
  readonly weeklyRunningKm: number | null;
  readonly weeklyEnglishEpisodes: number | null;
  readonly weeklyEnglishHours: number | null;
  readonly weeklyPagesRead: number | null;
  readonly weeklyNewSenses: number | null;
  readonly weeklyOutings: number | null;
  readonly weeklyGymSessions: number | null;
  readonly nightlySleepMinutes: number | null;
  readonly bedtime: string | null;
  readonly planStartDate: string | null;
  readonly planStartWeightKg: number | null;
  readonly targetWeightKg: number | null;
  readonly targetWeightDate: string | null;
  readonly weeklyWeightChangeKg: number | null;
}

export const EMPTY_GOALS: Goals = {
  weeklyDrinkLimit: null,
  weeklyAlcoholFreeDays: null,
  weeklyRunningKm: null,
  weeklyEnglishEpisodes: null,
  weeklyEnglishHours: null,
  weeklyPagesRead: null,
  weeklyNewSenses: null,
  weeklyOutings: null,
  weeklyGymSessions: null,
  nightlySleepMinutes: null,
  bedtimeMinute: null,
  planStartDate: null,
  planStartWeightKg: null,
  targetWeightKg: null,
  targetWeightDate: null,
  weeklyWeightChangeKg: null,
};

function optionalDate(
  collector: IssueCollector,
  text: string | null,
  path: readonly string[],
): CalendarDate | null {
  return text === null
    ? null
    : collector.take(parseCalendarDate(text, path), null);
}

function optionalNumber(
  collector: IssueCollector,
  value: number | null,
  bounds: NumberBounds,
): number | null {
  return collector.take(
    validateOptionalBoundedNumber(value, bounds, [bounds.name]),
    null,
  );
}

function optionalMinuteOfDay(
  collector: IssueCollector,
  text: string | null,
  path: readonly string[],
): number | null {
  return text === null
    ? null
    : collector.take(parseMinuteOfDay(text, path), null);
}

function optionalSleepMinutes(
  collector: IssueCollector,
  value: number | null,
): number | null {
  const minutes = optionalNumber(
    collector,
    value,
    NIGHTLY_SLEEP_MINUTES_BOUNDS,
  );
  if (minutes !== null && minutes % NIGHTLY_SLEEP_MINUTES_STEP !== 0) {
    collector.add(
      [NIGHTLY_SLEEP_MINUTES_BOUNDS.name],
      `must be a multiple of ${String(NIGHTLY_SLEEP_MINUTES_STEP)}`,
    );
  }
  return minutes;
}

export function createGoals(draft: GoalsDraft): Validated<Goals> {
  const collector = new IssueCollector();
  const weeklyDrinkLimit = optionalNumber(
    collector,
    draft.weeklyDrinkLimit,
    WEEKLY_DRINK_LIMIT_BOUNDS,
  );
  const weeklyAlcoholFreeDays = optionalNumber(
    collector,
    draft.weeklyAlcoholFreeDays,
    WEEKLY_ALCOHOL_FREE_DAYS_BOUNDS,
  );
  const weeklyRunningKm = optionalNumber(
    collector,
    draft.weeklyRunningKm,
    WEEKLY_RUNNING_KM_BOUNDS,
  );
  const weeklyEnglishEpisodes = optionalNumber(
    collector,
    draft.weeklyEnglishEpisodes,
    WEEKLY_ENGLISH_EPISODES_BOUNDS,
  );
  const weeklyEnglishHours = optionalNumber(
    collector,
    draft.weeklyEnglishHours,
    WEEKLY_ENGLISH_HOURS_BOUNDS,
  );
  const weeklyPagesRead = optionalNumber(
    collector,
    draft.weeklyPagesRead,
    WEEKLY_PAGES_READ_BOUNDS,
  );
  const weeklyNewSenses = optionalNumber(
    collector,
    draft.weeklyNewSenses,
    WEEKLY_NEW_SENSES_BOUNDS,
  );
  const weeklyOutings = optionalNumber(
    collector,
    draft.weeklyOutings,
    WEEKLY_OUTINGS_BOUNDS,
  );
  const weeklyGymSessions = optionalNumber(
    collector,
    draft.weeklyGymSessions,
    WEEKLY_GYM_SESSIONS_BOUNDS,
  );
  const nightlySleepMinutes = optionalSleepMinutes(
    collector,
    draft.nightlySleepMinutes,
  );
  const bedtimeMinute = optionalMinuteOfDay(collector, draft.bedtime, [
    "bedtime",
  ]);
  const planStartDate = optionalDate(collector, draft.planStartDate, [
    "planStartDate",
  ]);
  const planStartWeightKg = optionalNumber(
    collector,
    draft.planStartWeightKg,
    PLAN_START_WEIGHT_KG_BOUNDS,
  );
  const targetWeightKg = optionalNumber(
    collector,
    draft.targetWeightKg,
    TARGET_WEIGHT_KG_BOUNDS,
  );
  const targetWeightDate = optionalDate(collector, draft.targetWeightDate, [
    "targetWeightDate",
  ]);
  const weeklyWeightChangeKg = optionalNumber(
    collector,
    draft.weeklyWeightChangeKg,
    WEEKLY_WEIGHT_CHANGE_KG_BOUNDS,
  );
  if (
    planStartDate !== null &&
    targetWeightDate !== null &&
    compareCalendarDates(targetWeightDate, planStartDate) <= 0
  ) {
    collector.add(["targetWeightDate"], "must be after planStartDate");
  }
  return collector.result(() => ({
    weeklyDrinkLimit,
    weeklyAlcoholFreeDays,
    weeklyRunningKm,
    weeklyEnglishEpisodes,
    weeklyEnglishHours,
    weeklyPagesRead,
    weeklyNewSenses,
    weeklyOutings,
    weeklyGymSessions,
    nightlySleepMinutes,
    bedtimeMinute,
    planStartDate,
    planStartWeightKg,
    targetWeightKg,
    targetWeightDate,
    weeklyWeightChangeKg,
  }));
}
