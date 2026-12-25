import {
  socialResponseSchema,
  type CalendarDateText,
  type SocialResponse,
} from "@lifeos/contracts";
import { addDays, isoWeekOf, weekStartOf } from "../src/data";

const EMPTY_GROUP = { count: 0, average: null };

export const ROMAIN = { id: 1, name: "Romain" };
export const SARAH = { id: 2, name: "Sarah" };
export const CLARA = { id: 3, name: "Clara" };
export const NORA = { id: 14, name: "Nora" };
export const THOMAS = { id: 5, name: "Thomas" };

export function emptySocial(date: CalendarDateText): SocialResponse {
  const monday = weekStartOf(date);
  const day = Number(date.slice(8, 10));
  return socialResponseSchema.parse({
    date,
    weeklyGoal: 2,
    outings: {
      thisWeek: 0,
      weeksAtGoalInARow: 0,
      matrix: { from: date, days: [] },
      month: {
        month: `${date.slice(0, 7)}-01`,
        days: day,
        count: 0,
        earlierMonth: `${addDays(`${date.slice(0, 7)}-01`, -1).slice(0, 7)}-01`,
        earlierDays: Math.min(day, 28),
        earlierCount: null,
      },
      weeklyAverage: { average: null, weeks: 0 },
      busiestWeekday: null,
      weeks: [{ week: isoWeekOf(date), monday, count: 0, current: true }],
      latest: [],
    },
    people: {
      from: addDays(date, -29),
      to: date,
      seen: [],
      newCount: 0,
      quiet: [],
      averageGroup: null,
    },
    evenings: {
      from: addDays(date, -29),
      to: date,
      averageHome: null,
      averageMinutes: null,
      latestReturn: null,
      withoutEnd: 0,
      ranges: {
        from: addDays(date, -20),
        to: date,
        outings: [],
        withoutEnd: 0,
      },
      durations: [],
      weekdays: { period: null, counts: [0, 0, 0, 0, 0, 0, 0] },
      longest: {
        from: addDays(date, -89),
        to: date,
        evening: null,
        withoutEnd: 0,
      },
      sleepAfter: {
        from: addDays(date, -89),
        to: date,
        afterOuting: EMPTY_GROUP,
        otherNights: EMPTY_GROUP,
        difference: null,
        enough: false,
      },
      drinks: {
        from: addDays(date, -89),
        to: date,
        outingDays: EMPTY_GROUP,
        otherDays: EMPTY_GROUP,
        difference: null,
      },
    },
    score: {
      points: 0,
      maximum: 300,
      change: 0,
      total: 0,
      totalMaximum: 1000,
      share: null,
      weeks: [],
      weeksAtGoal: { atGoal: 0, weeks: 0 },
    },
  });
}

const WEEK_COUNTS = [1, 2, 3, 0, 2, 1, 4, 2, 0, 2, 3, 1, 2, 1];
const WEEK_POINTS = [
  150, 170, 160, 190, 180, 200, 210, 195, 205, 214, 180, 220, 230, 214,
];

export function filledSocial(date: CalendarDateText): SocialResponse {
  const empty = emptySocial(date);
  const monday = weekStartOf(date);
  const weeks = WEEK_COUNTS.map((count, index) => {
    const start = addDays(monday, (index - WEEK_COUNTS.length + 1) * 7);
    return {
      week: isoWeekOf(start),
      monday: start,
      count,
      current: index === WEEK_COUNTS.length - 1,
    };
  });
  return socialResponseSchema.parse({
    ...empty,
    outings: {
      ...empty.outings,
      thisWeek: 1,
      weeksAtGoalInARow: 3,
      matrix: {
        from: addDays(date, -90),
        days: [
          { date: addDays(date, -6), count: 2, descriptions: ["Lunch", "Bar"] },
          { date: addDays(date, -1), count: 1, descriptions: ["Cinema"] },
        ],
      },
      month: { ...empty.outings.month, count: 5, earlierCount: 3 },
      weeklyAverage: { average: 1.75, weeks: 12 },
      busiestWeekday: { weekday: 6, outings: 9, share: 0.42 },
      weeks,
      latest: [
        {
          date: addDays(date, -1),
          description: "Cinema",
          start: 1200,
          end: 1410,
          people: [SARAH],
        },
        {
          date: addDays(date, -6),
          description: "Bar",
          start: 1290,
          end: 1560,
          people: [ROMAIN, SARAH, CLARA, NORA, THOMAS],
        },
      ],
    },
    people: {
      ...empty.people,
      seen: [
        { person: ROMAIN, outings: 4, lastSeen: addDays(date, -6) },
        { person: SARAH, outings: 3, lastSeen: addDays(date, -1) },
        { person: CLARA, outings: 1, lastSeen: addDays(date, -6) },
        { person: NORA, outings: 1, lastSeen: addDays(date, -6) },
      ],
      newCount: 1,
      quiet: [
        {
          person: THOMAS,
          outings: 6,
          lastSeen: addDays(date, -40),
          daysSince: 40,
        },
      ],
      averageGroup: 2.5,
    },
    evenings: {
      ...empty.evenings,
      averageHome: 30,
      averageMinutes: 245,
      latestReturn: { date: addDays(date, -6), minute: 1560 },
      withoutEnd: 1,
      ranges: {
        ...empty.evenings.ranges,
        outings: [
          {
            date: addDays(date, -1),
            description: "Cinema",
            start: 1200,
            end: 1410,
          },
          {
            date: addDays(date, -6),
            description: "Bar",
            start: 1290,
            end: 1560,
          },
        ],
        withoutEnd: 1,
      },
      durations: [
        { date: addDays(date, -6), minutes: 270 },
        { date: addDays(date, -1), minutes: 210 },
      ],
      weekdays: {
        period: { from: addDays(monday, -84), to: addDays(monday, -1) },
        counts: [1, 0, 2, 1, 5, 9, 3],
      },
      longest: {
        ...empty.evenings.longest,
        evening: { date: addDays(date, -6), minutes: 270 },
        withoutEnd: 1,
      },
      sleepAfter: {
        ...empty.evenings.sleepAfter,
        afterOuting: { count: 6, average: 64.5 },
        otherNights: { count: 40, average: 76 },
        difference: -11.5,
        enough: true,
      },
      drinks: {
        ...empty.evenings.drinks,
        outingDays: { count: 8, average: 3.1 },
        otherDays: { count: 60, average: 0.4 },
        difference: 2.7,
      },
    },
    score: {
      points: 214,
      maximum: 300,
      change: 18,
      total: 640,
      totalMaximum: 1000,
      share: 0.334375,
      weeks: WEEK_POINTS.map((points, index) => {
        const week = weeks[index];
        const sunday = addDays(week?.monday ?? monday, 6);
        return {
          week: week?.week ?? isoWeekOf(date),
          date: index === WEEK_POINTS.length - 1 ? date : sunday,
          points,
          reachedGoal: (week?.count ?? 0) >= 2,
          current: index === WEEK_POINTS.length - 1,
        };
      }),
      weeksAtGoal: { atGoal: 7, weeks: 12 },
    },
  });
}
