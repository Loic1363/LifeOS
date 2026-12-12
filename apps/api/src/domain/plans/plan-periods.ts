import {
  type CalendarDate,
  compareCalendarDates,
  formatCalendarDate,
} from "../calendar/calendar-date.js";
import {
  type PlanOccurrence,
  byDueDate,
  isOneTimeOfAPeriod,
  isOpen,
  isPeriodResult,
} from "./occurrence.js";
import type { Plan } from "./plan.js";
import type { PlanTimeline } from "./plan-day.js";
import { type GoalUnit, TIMES_UNIT } from "./plan-rhythm.js";
import {
  type DateSpan,
  earlierOf,
  isAfter,
  isBefore,
  laterOf,
} from "./rhythm-dates.js";

export type PeriodStanding = "open" | "done" | "declined" | "missed";

export interface PeriodFacts {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
  readonly unit: GoalUnit;
  readonly target: number;
  readonly amount: number;
  readonly declined: number;
  readonly missed: number;
  readonly title: string;
  readonly standing: PeriodStanding;
  readonly reachedOn: CalendarDate | null;
  readonly toActOn: PlanOccurrence | null;
}

export interface PlanPeriod extends PeriodFacts {
  readonly plan: Plan;
}

function counted(
  occurrences: readonly PlanOccurrence[],
  state: PlanOccurrence["state"],
): number {
  return occurrences.filter((occurrence) => occurrence.state === state).length;
}

function standingOfAResult(result: PlanOccurrence): PeriodStanding {
  return result.state === "planned" || result.state === "postponed"
    ? "open"
    : result.state;
}

function standingOfTimes(times: readonly PlanOccurrence[]): PeriodStanding {
  if (times.some(isOpen)) {
    return "open";
  }
  if (counted(times, "missed") > 0) {
    return "missed";
  }
  return counted(times, "done") > 0 ? "done" : "declined";
}

function lastDoneOn(times: readonly PlanOccurrence[]): CalendarDate | null {
  return times.reduce<CalendarDate | null>((latest, time) => {
    if (time.state !== "done" || time.doneOn === null) {
      return latest;
    }
    return latest === null ? time.doneOn : laterOf(latest, time.doneOn);
  }, null);
}

function resultPeriod(result: PlanOccurrence): PeriodFacts {
  return {
    from: result.windowStart,
    to: result.windowEnd,
    unit: result.snapshot.goal?.unit ?? TIMES_UNIT,
    target: result.snapshot.goal?.amount ?? 0,
    amount: result.amount ?? 0,
    declined: result.state === "declined" ? 1 : 0,
    missed: result.state === "missed" ? 1 : 0,
    title: result.snapshot.title,
    standing: standingOfAResult(result),
    reachedOn: result.state === "done" ? result.doneOn : null,
    toActOn: result,
  };
}

function timesPeriod(times: readonly PlanOccurrence[]): PeriodFacts | null {
  const inOrder = [...times].sort(byDueDate);
  const [first] = inOrder;
  const last = inOrder.at(-1);
  if (first === undefined || last === undefined) {
    return null;
  }
  const amount = counted(inOrder, "done");
  return {
    from: inOrder.reduce(
      (earliest, time) => earlierOf(earliest, time.windowStart),
      first.windowStart,
    ),
    to: first.windowEnd,
    unit: TIMES_UNIT,
    target: inOrder.length,
    amount,
    declined: counted(inOrder, "declined"),
    missed: counted(inOrder, "missed"),
    title: last.snapshot.title,
    standing: standingOfTimes(inOrder),
    reachedOn: amount === inOrder.length ? lastDoneOn(inOrder) : null,
    toActOn: inOrder.find(isOpen) ?? null,
  };
}

function timesPeriods(
  timeline: readonly PlanOccurrence[],
): readonly PeriodFacts[] {
  const byPeriodEnd = new Map<string, PlanOccurrence[]>();
  for (const time of timeline.filter(isOneTimeOfAPeriod)) {
    const key = formatCalendarDate(time.windowEnd);
    byPeriodEnd.set(key, [...(byPeriodEnd.get(key) ?? []), time]);
  }
  return [...byPeriodEnd.values()].flatMap((times) => {
    const period = timesPeriod(times);
    return period === null ? [] : [period];
  });
}

export function periodsIn(
  timeline: readonly PlanOccurrence[],
): readonly PeriodFacts[] {
  return [
    ...timeline.filter(isPeriodResult).map(resultPeriod),
    ...timesPeriods(timeline),
  ].sort(
    (left, right) =>
      compareCalendarDates(left.to, right.to) ||
      compareCalendarDates(left.from, right.from),
  );
}

export function periodsOf({
  plan,
  timeline,
}: PlanTimeline): readonly PlanPeriod[] {
  return periodsIn(timeline).map((period) => ({ ...period, plan }));
}

export function overlaps(period: PeriodFacts, span: DateSpan): boolean {
  return !isAfter(period.from, span.to) && !isBefore(period.to, span.from);
}

export function periodsWithin(
  timelines: readonly PlanTimeline[],
  span: DateSpan,
): readonly PlanPeriod[] {
  return timelines.flatMap((entry) =>
    periodsOf(entry).filter((period) => overlaps(period, span)),
  );
}

export function periodOn(
  entry: PlanTimeline,
  day: CalendarDate,
): PlanPeriod | null {
  return (
    periodsOf(entry).find((period) =>
      overlaps(period, { from: day, to: day }),
    ) ?? null
  );
}
