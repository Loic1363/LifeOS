import {
  type SocialComparedGroup,
  type SocialResponse,
  socialResponseSchema,
} from "@lifeos/contracts";
import {
  type CalendarDate,
  formatCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { formatIsoWeek } from "../../domain/calendar/iso-week.js";
import type { ComparedGroup } from "../../domain/social/outing-day-comparisons.js";
import {
  type DatePeriod,
  type SocialOuting,
  spanOfLogDay,
  startOfLogDay,
} from "../../domain/social/social-outing.js";
import type { SocialOverview } from "../../domain/social/social-overview.js";
import {
  optionalQuantityValue,
  quantityValue,
} from "../precision/response-precision.js";

const day = formatCalendarDate;

function periodFields(period: DatePeriod) {
  return { from: day(period.from), to: day(period.to) };
}

function groupOf(group: ComparedGroup): SocialComparedGroup {
  return {
    count: group.count,
    average: optionalQuantityValue(group.average),
  };
}

function outingOf(outing: SocialOuting) {
  return {
    date: day(outing.date),
    description: outing.description,
    start: startOfLogDay(outing),
    end: spanOfLogDay(outing)?.to ?? null,
    people: outing.people.map(({ id, name }) => ({ id, name })),
  };
}

function dated(item: { readonly date: CalendarDate }) {
  return day(item.date);
}

export function toSocialResponse(overview: SocialOverview): SocialResponse {
  const { outings, people, evenings, score } = overview;
  const { averages, sleepAfter, drinks, longest } = evenings;
  return socialResponseSchema.parse({
    date: day(overview.date),
    weeklyGoal: overview.weeklyGoal,
    outings: {
      thisWeek: outings.thisWeek,
      weeksAtGoalInARow: outings.weeksAtGoalInARow,
      matrix: {
        from: day(outings.matrix.from),
        days: outings.matrix.days.map((item) => ({
          date: dated(item),
          count: item.count,
          descriptions: item.descriptions,
        })),
      },
      month: {
        month: day(outings.month.month),
        days: outings.month.days,
        count: outings.month.count,
        earlierMonth: day(outings.month.earlierMonth),
        earlierDays: outings.month.earlierDays,
        earlierCount: outings.month.earlierCount,
      },
      weeklyAverage: {
        average: optionalQuantityValue(outings.weeklyAverage.average),
        weeks: outings.weeklyAverage.weeks,
      },
      busiestWeekday:
        outings.busiestWeekday === null
          ? null
          : {
              ...outings.busiestWeekday,
              share: quantityValue(outings.busiestWeekday.share),
            },
      weeks: outings.weeks.map((week) => ({
        week: formatIsoWeek(week.week),
        monday: day(week.monday),
        count: week.count,
        current: week.current,
      })),
      latest: outings.latest.map(outingOf),
    },
    people: {
      ...periodFields(people.period),
      seen: people.seen.map((tally) => ({
        person: { id: tally.person.id, name: tally.person.name },
        outings: tally.outings,
        lastSeen: day(tally.lastSeen),
      })),
      newCount: people.newCount,
      quiet: people.quiet.map((quiet) => ({
        person: { id: quiet.person.id, name: quiet.person.name },
        outings: quiet.outings,
        lastSeen: day(quiet.lastSeen),
        daysSince: quiet.daysSince,
      })),
      averageGroup: optionalQuantityValue(people.averageGroup),
    },
    evenings: {
      ...periodFields(evenings.period),
      averageHome: averages.homeMinute,
      averageMinutes: optionalQuantityValue(averages.minutes),
      latestReturn:
        averages.latestReturn === null
          ? null
          : {
              date: day(averages.latestReturn.date),
              minute: averages.latestReturn.minute,
            },
      withoutEnd: averages.withoutEnd,
      ranges: {
        ...periodFields(evenings.rangesPeriod),
        outings: evenings.ranges.timed.map(({ outing, span }) => ({
          date: day(outing.date),
          description: outing.description,
          start: span.from,
          end: span.to,
        })),
        withoutEnd: evenings.ranges.withoutEnd,
      },
      durations: evenings.durations.map((length) => ({
        date: dated(length),
        minutes: length.minutes,
      })),
      weekdays: {
        period:
          evenings.weekdaysPeriod === null
            ? null
            : periodFields(evenings.weekdaysPeriod),
        counts: evenings.weekdays,
      },
      longest: {
        ...periodFields(evenings.comparedPeriod),
        evening:
          longest.longest === null
            ? null
            : {
                date: day(longest.longest.date),
                minutes: longest.longest.minutes,
              },
        withoutEnd: longest.withoutEnd,
      },
      sleepAfter: {
        ...periodFields(sleepAfter.period),
        afterOuting: groupOf(sleepAfter.outingDays),
        otherNights: groupOf(sleepAfter.otherDays),
        difference: optionalQuantityValue(sleepAfter.difference),
        enough: sleepAfter.enough,
      },
      drinks: {
        ...periodFields(drinks.period),
        outingDays: groupOf(drinks.outingDays),
        otherDays: groupOf(drinks.otherDays),
        difference: optionalQuantityValue(drinks.difference),
      },
    },
    score: {
      points: score.points,
      maximum: score.maximum,
      change: score.change,
      total: score.total,
      totalMaximum: score.totalMaximum,
      share: optionalQuantityValue(score.share),
      weeks: score.weeks.map((week) => ({
        week: formatIsoWeek(week.week),
        date: day(week.date),
        points: week.points,
        reachedGoal: week.reachedGoal,
        current: week.current,
      })),
      weeksAtGoal: score.weeksAtGoal,
    },
  });
}
