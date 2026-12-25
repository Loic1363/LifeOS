import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
  daysBetween,
} from "../calendar/calendar-date.js";
import {
  type DatePeriod,
  type SocialOuting,
  type SocialPerson,
  inOutingOrder,
  isInPeriod,
  outingsIn,
} from "./social-outing.js";

export const QUIET_DAYS = 14;
export const QUIET_LEAST_OUTINGS = 2;
export const QUIET_MOST_PEOPLE = 5;

export interface PersonTally {
  readonly person: SocialPerson;
  readonly outings: number;
  readonly firstSeen: CalendarDate;
  readonly lastSeen: CalendarDate;
}

export interface QuietPerson {
  readonly person: SocialPerson;
  readonly outings: number;
  readonly lastSeen: CalendarDate;
  readonly daysSince: number;
}

function byName(left: SocialPerson, right: SocialPerson): number {
  return (
    left.name.localeCompare(right.name, "en", { sensitivity: "base" }) ||
    left.id - right.id
  );
}

export function mostSeenFirst(left: PersonTally, right: PersonTally): number {
  return (
    right.outings - left.outings ||
    compareCalendarDates(right.lastSeen, left.lastSeen) ||
    byName(left.person, right.person)
  );
}

export function tallyPeople(
  outings: readonly SocialOuting[],
): readonly PersonTally[] {
  const tallies = new Map<number, PersonTally>();
  for (const outing of [...outings].sort(inOutingOrder)) {
    for (const person of outing.people) {
      const known = tallies.get(person.id);
      tallies.set(person.id, {
        person,
        outings: (known?.outings ?? 0) + 1,
        firstSeen: known?.firstSeen ?? outing.date,
        lastSeen: outing.date,
      });
    }
  }
  return [...tallies.values()].sort(mostSeenFirst);
}

export function peopleSeenIn(
  outings: readonly SocialOuting[],
  period: DatePeriod,
): readonly PersonTally[] {
  return tallyPeople(outingsIn(outings, period));
}

export function newPeopleCount(
  everyOuting: readonly SocialOuting[],
  period: DatePeriod,
): number {
  return tallyPeople(
    everyOuting.filter(
      (outing) => compareCalendarDates(outing.date, period.to) <= 0,
    ),
  ).filter((tally) => isInPeriod(tally.firstSeen, period)).length;
}

export function quietPeople(
  everyOuting: readonly SocialOuting[],
  date: CalendarDate,
): readonly QuietPerson[] {
  const latestQuiet = addDays(date, -QUIET_DAYS);
  return tallyPeople(
    everyOuting.filter(
      (outing) => compareCalendarDates(outing.date, date) <= 0,
    ),
  )
    .filter(
      (tally) =>
        tally.outings >= QUIET_LEAST_OUTINGS &&
        compareCalendarDates(tally.lastSeen, latestQuiet) <= 0,
    )
    .slice(0, QUIET_MOST_PEOPLE)
    .map((tally) => ({
      person: tally.person,
      outings: tally.outings,
      lastSeen: tally.lastSeen,
      daysSince: daysBetween(tally.lastSeen, date),
    }));
}

export function averageGroupSize(
  outings: readonly SocialOuting[],
  period: DatePeriod,
): number | null {
  const read = outingsIn(outings, period);
  if (read.length === 0) {
    return null;
  }
  const people = read.reduce((sum, outing) => sum + outing.people.length, 0);
  return people / read.length;
}
