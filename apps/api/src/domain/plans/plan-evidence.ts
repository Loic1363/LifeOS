import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import type { GarminActivity } from "../garmin/garmin-records.js";
import { activityDate } from "../garmin/running-distance.js";
import { isRun } from "../garmin/runs.js";
import { type DaySets, sessionDays } from "../gym/gym-session.js";
import {
  type ReadingMark,
  withPagesRead,
} from "../learning/reading-progress.js";
import { roundTo } from "../numbers/rounding.js";
import type { OccurrenceSnapshot } from "./occurrence.js";
import type { PlanLink } from "./plan.js";
import {
  type GoalUnit,
  KILOMETRE_DECIMALS,
  type PlanCategory,
} from "./plan-rhythm.js";
import { type DateSpan, isWithinSpan } from "./rhythm-dates.js";

export interface DatedAmount {
  readonly date: CalendarDate;
  readonly amount: number;
}

export interface EvidenceBook {
  readonly id: number;
  readonly finishedOn: CalendarDate | null;
  readonly marks: readonly ReadingMark[];
}

export interface EvidenceSeries {
  readonly id: number;
  readonly viewings: readonly { readonly day: CalendarDate }[];
}

export interface EvidenceSources {
  readonly gymDays: readonly DaySets[];
  readonly activities: readonly GarminActivity[];
  readonly books: readonly EvidenceBook[];
  readonly series: readonly EvidenceSeries[];
}

export interface PlanEvidence {
  readonly sessionDays: readonly CalendarDate[];
  readonly runs: readonly DatedAmount[];
  readonly pages: readonly DatedAmount[];
  readonly episodes: readonly DatedAmount[];
  readonly books: readonly DatedAmount[];
}

export interface GoalProgress {
  readonly amount: number;
  readonly reachedOn: CalendarDate | null;
}

export const NO_EVIDENCE: PlanEvidence = {
  sessionDays: [],
  runs: [],
  pages: [],
  episodes: [],
  books: [],
};

export const NO_EVIDENCE_SOURCES: EvidenceSources = {
  gymDays: [],
  activities: [],
  books: [],
  series: [],
};

const METRES_PER_KILOMETRE = 1000;

function linkedTo<Item extends { readonly id: number }>(
  items: readonly Item[],
  link: PlanLink | null,
  kind: PlanLink["kind"],
): readonly Item[] {
  return link?.kind === kind
    ? items.filter((item) => item.id === link.id)
    : items;
}

export function evidenceFor(
  plan: { readonly category: PlanCategory; readonly link: PlanLink | null },
  sources: EvidenceSources,
): PlanEvidence {
  switch (plan.category) {
    case "home":
    case "other":
      return NO_EVIDENCE;
    case "gym":
      return { ...NO_EVIDENCE, sessionDays: sessionDays(sources.gymDays) };
    case "running":
      return {
        ...NO_EVIDENCE,
        runs: sources.activities
          .filter((activity) => isRun(activity.typeKey))
          .map((run) => ({
            date: activityDate(run),
            amount: (run.distanceM ?? 0) / METRES_PER_KILOMETRE,
          })),
      };
    case "reading": {
      const books = linkedTo(sources.books, plan.link, "book");
      return {
        ...NO_EVIDENCE,
        pages: books.flatMap((book) =>
          withPagesRead(book.marks).map((entry) => ({
            date: entry.day,
            amount: entry.pagesRead,
          })),
        ),
        books: sources.books.flatMap((book) =>
          book.finishedOn === null
            ? []
            : [{ date: book.finishedOn, amount: 1 }],
        ),
      };
    }
    case "series":
      return {
        ...NO_EVIDENCE,
        episodes: linkedTo(sources.series, plan.link, "series").flatMap(
          (series) =>
            series.viewings.map((viewing) => ({
              date: viewing.day,
              amount: 1,
            })),
        ),
      };
  }
}

function inOrder(dates: readonly CalendarDate[]): readonly CalendarDate[] {
  return [...dates].sort(compareCalendarDates);
}

export function reachesDistance(km: number, targetKm: number | null): boolean {
  return targetKm === null || roundTo(km, KILOMETRE_DECIMALS) >= targetKm;
}

export function validationDays(
  category: PlanCategory,
  snapshot: Pick<OccurrenceSnapshot, "targetKm">,
  evidence: PlanEvidence,
  span: DateSpan,
): readonly CalendarDate[] {
  if (compareCalendarDates(span.from, span.to) > 0) {
    return [];
  }
  switch (category) {
    case "gym":
      return inOrder(
        evidence.sessionDays.filter((day) => isWithinSpan(day, span)),
      );
    case "running":
      return inOrder(
        evidence.runs
          .filter(
            (run) =>
              isWithinSpan(run.date, span) &&
              reachesDistance(run.amount, snapshot.targetKm),
          )
          .map((run) => run.date),
      );
    case "home":
    case "reading":
    case "series":
    case "other":
      return [];
  }
}

export function validationDay(
  category: PlanCategory,
  snapshot: Pick<OccurrenceSnapshot, "targetKm">,
  evidence: PlanEvidence,
  span: DateSpan,
): CalendarDate | null {
  return validationDays(category, snapshot, evidence, span)[0] ?? null;
}

export function goalAmounts(
  unit: GoalUnit,
  evidence: PlanEvidence,
): readonly DatedAmount[] {
  switch (unit) {
    case "times":
      return [];
    case "pages":
      return evidence.pages;
    case "episodes":
      return evidence.episodes;
    case "books":
      return evidence.books;
    case "runs":
      return evidence.runs.map((run) => ({ date: run.date, amount: 1 }));
    case "kilometres":
      return evidence.runs;
  }
}

function countedAmount(unit: GoalUnit, total: number): number {
  return unit === "kilometres" ? roundTo(total, KILOMETRE_DECIMALS) : total;
}

export function goalProgress(
  goal: { readonly unit: GoalUnit; readonly amount: number },
  evidence: PlanEvidence,
  span: DateSpan,
): GoalProgress {
  const within = goalAmounts(goal.unit, evidence)
    .filter((entry) => isWithinSpan(entry.date, span))
    .sort((left, right) => compareCalendarDates(left.date, right.date));
  let total = 0;
  let reachedOn: CalendarDate | null = null;
  for (const entry of within) {
    total += entry.amount;
    if (reachedOn === null && countedAmount(goal.unit, total) >= goal.amount) {
      reachedOn = entry.date;
    }
  }
  return { amount: countedAmount(goal.unit, total), reachedOn };
}
