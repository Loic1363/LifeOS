import {
  type CalendarDate,
  compareCalendarDates,
  formatCalendarDate,
} from "../../calendar/calendar-date.js";
import { type PlanOccurrence, isPeriodResult } from "../../plans/occurrence.js";
import type { PlanTimeline } from "../../plans/plan-day.js";
import type { GoalPeriod } from "../../plans/plan-rhythm.js";
import type { CoinEntry, CoinSourceKind } from "./coin-ledger.js";

export const PLAN_OCCURRENCE_COINS = 5;

export const PLAN_GOAL_COINS: Readonly<Record<GoalPeriod, number>> = {
  week: 15,
  month: 40,
};

const SOURCE_SEPARATOR = ":";

export function planSourceId(occurrence: PlanOccurrence): string {
  return `${String(occurrence.planId)}${SOURCE_SEPARATOR}${formatCalendarDate(occurrence.dueOn)}`;
}

function entryOf(
  occurrence: PlanOccurrence,
  doneOn: CalendarDate,
  fromHistory: boolean,
): CoinEntry {
  const goal = isPeriodResult(occurrence) ? occurrence.snapshot.goal : null;
  const sourceKind: CoinSourceKind =
    goal === null ? "plan-occurrence" : "plan-period";
  return {
    sourceKind,
    sourceId: planSourceId(occurrence),
    date: doneOn,
    amount:
      goal === null ? PLAN_OCCURRENCE_COINS : PLAN_GOAL_COINS[goal.period],
    label: occurrence.snapshot.title,
    fromHistory,
  };
}

export function planCoinEntries(
  timelines: readonly PlanTimeline[],
  countedFrom: CalendarDate | null,
  fromHistory: boolean,
): readonly CoinEntry[] {
  return timelines.flatMap(({ timeline }) =>
    timeline.flatMap((occurrence) => {
      const { doneOn } = occurrence;
      return occurrence.state !== "done" ||
        doneOn === null ||
        (countedFrom !== null && compareCalendarDates(doneOn, countedFrom) < 0)
        ? []
        : [entryOf(occurrence, doneOn, fromHistory)];
    }),
  );
}
