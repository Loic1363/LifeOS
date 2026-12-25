import { z } from "zod";
import { calendarDateSchema, isoWeekSchema } from "../common/calendar.js";
import { personSchema } from "../people/people.js";
import { DAYS_PER_WEEK } from "../week/week-progress.js";

const MINUTES_PER_DAY = 1440;
export const LOG_DAY_MINUTE_MAX = 3 * MINUTES_PER_DAY;
export const SOCIAL_WEEKLY_GOAL_MAX = 14;
export const SOCIAL_RECENT_DAYS = 30;
export const SOCIAL_COMPARED_DAYS = 90;
export const SOCIAL_RANGES_DAYS = 21;
export const SOCIAL_QUIET_DAYS = 14;
export const SOCIAL_LEAST_COMPARED_NIGHTS = 5;

const countSchema = z.int().min(0);
const shareSchema = z.number().min(0).max(1);
const averageSchema = z.number().min(0).nullable();
const minuteOfLogDaySchema = z.int().min(0).max(LOG_DAY_MINUTE_MAX);
const minuteOfDaySchema = z
  .int()
  .min(0)
  .max(MINUTES_PER_DAY - 1);

export const socialQuerySchema = z.strictObject({
  date: calendarDateSchema.optional(),
});

export const socialPeriodSchema = z.strictObject({
  from: calendarDateSchema,
  to: calendarDateSchema,
});

export const socialWeekSchema = z.strictObject({
  week: isoWeekSchema,
  monday: calendarDateSchema,
  count: countSchema,
  current: z.boolean(),
});

export const socialOutingDaySchema = z.strictObject({
  date: calendarDateSchema,
  count: z.int().min(1),
  descriptions: z.array(z.string().min(1)).min(1),
});

export const socialOutingSchema = z.strictObject({
  date: calendarDateSchema,
  description: z.string().min(1),
  start: minuteOfLogDaySchema.nullable(),
  end: minuteOfLogDaySchema.nullable(),
  people: z.array(personSchema),
});

export const socialOutingsSchema = z.strictObject({
  thisWeek: countSchema,
  weeksAtGoalInARow: countSchema,
  matrix: z.strictObject({
    from: calendarDateSchema,
    days: z.array(socialOutingDaySchema),
  }),
  month: z.strictObject({
    month: calendarDateSchema,
    days: z.int().min(1).max(31),
    count: countSchema,
    earlierMonth: calendarDateSchema,
    earlierDays: z.int().min(1).max(31),
    earlierCount: countSchema.nullable(),
  }),
  weeklyAverage: z.strictObject({
    average: averageSchema,
    weeks: countSchema,
  }),
  busiestWeekday: z
    .strictObject({
      weekday: z.int().min(1).max(DAYS_PER_WEEK),
      outings: z.int().min(1),
      share: shareSchema,
    })
    .nullable(),
  weeks: z.array(socialWeekSchema).min(1),
  latest: z.array(socialOutingSchema),
});

export const socialPersonSeenSchema = z.strictObject({
  person: personSchema,
  outings: z.int().min(1),
  lastSeen: calendarDateSchema,
});

export const socialQuietPersonSchema = z.strictObject({
  person: personSchema,
  outings: z.int().min(2),
  lastSeen: calendarDateSchema,
  daysSince: z.int().min(SOCIAL_QUIET_DAYS),
});

export const socialPeopleSchema = z.strictObject({
  from: calendarDateSchema,
  to: calendarDateSchema,
  seen: z.array(socialPersonSeenSchema),
  newCount: countSchema,
  quiet: z.array(socialQuietPersonSchema),
  averageGroup: averageSchema,
});

export const socialComparedGroupSchema = z.strictObject({
  count: countSchema,
  average: averageSchema,
});

export const socialRangeSchema = z.strictObject({
  date: calendarDateSchema,
  description: z.string().min(1),
  start: minuteOfLogDaySchema,
  end: minuteOfLogDaySchema,
});

export const socialEveningsSchema = z.strictObject({
  from: calendarDateSchema,
  to: calendarDateSchema,
  averageHome: minuteOfDaySchema.nullable(),
  averageMinutes: averageSchema,
  latestReturn: z
    .strictObject({ date: calendarDateSchema, minute: minuteOfLogDaySchema })
    .nullable(),
  withoutEnd: countSchema,
  ranges: z.strictObject({
    from: calendarDateSchema,
    to: calendarDateSchema,
    outings: z.array(socialRangeSchema),
    withoutEnd: countSchema,
  }),
  durations: z.array(
    z.strictObject({ date: calendarDateSchema, minutes: z.int().min(1) }),
  ),
  weekdays: z.strictObject({
    period: socialPeriodSchema.nullable(),
    counts: z.array(countSchema).length(DAYS_PER_WEEK),
  }),
  longest: z.strictObject({
    from: calendarDateSchema,
    to: calendarDateSchema,
    evening: z
      .strictObject({ date: calendarDateSchema, minutes: z.int().min(1) })
      .nullable(),
    withoutEnd: countSchema,
  }),
  sleepAfter: z.strictObject({
    from: calendarDateSchema,
    to: calendarDateSchema,
    afterOuting: socialComparedGroupSchema,
    otherNights: socialComparedGroupSchema,
    difference: z.number().nullable(),
    enough: z.boolean(),
  }),
  drinks: z.strictObject({
    from: calendarDateSchema,
    to: calendarDateSchema,
    outingDays: socialComparedGroupSchema,
    otherDays: socialComparedGroupSchema,
    difference: z.number().nullable(),
  }),
});

export const socialScoreWeekSchema = z.strictObject({
  week: isoWeekSchema,
  date: calendarDateSchema,
  points: countSchema,
  reachedGoal: z.boolean(),
  current: z.boolean(),
});

export const socialScoreSchema = z.strictObject({
  points: countSchema,
  maximum: z.int().positive(),
  change: z.int(),
  total: countSchema,
  totalMaximum: z.int().positive(),
  share: shareSchema.nullable(),
  weeks: z.array(socialScoreWeekSchema),
  weeksAtGoal: z.strictObject({ atGoal: countSchema, weeks: countSchema }),
});

export const socialResponseSchema = z.strictObject({
  date: calendarDateSchema,
  weeklyGoal: z.int().min(1).max(SOCIAL_WEEKLY_GOAL_MAX),
  outings: socialOutingsSchema,
  people: socialPeopleSchema,
  evenings: socialEveningsSchema,
  score: socialScoreSchema,
});

export type SocialQuery = z.infer<typeof socialQuerySchema>;
export type SocialPeriod = z.infer<typeof socialPeriodSchema>;
export type SocialWeek = z.infer<typeof socialWeekSchema>;
export type SocialOutingDay = z.infer<typeof socialOutingDaySchema>;
export type SocialOuting = z.infer<typeof socialOutingSchema>;
export type SocialOutings = z.infer<typeof socialOutingsSchema>;
export type SocialPersonSeen = z.infer<typeof socialPersonSeenSchema>;
export type SocialQuietPerson = z.infer<typeof socialQuietPersonSchema>;
export type SocialPeople = z.infer<typeof socialPeopleSchema>;
export type SocialComparedGroup = z.infer<typeof socialComparedGroupSchema>;
export type SocialRange = z.infer<typeof socialRangeSchema>;
export type SocialEvenings = z.infer<typeof socialEveningsSchema>;
export type SocialScoreWeek = z.infer<typeof socialScoreWeekSchema>;
export type SocialScore = z.infer<typeof socialScoreSchema>;
export type SocialResponse = z.infer<typeof socialResponseSchema>;
