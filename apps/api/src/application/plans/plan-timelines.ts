import {
  type CalendarDate,
  compareCalendarDates,
} from "../../domain/calendar/calendar-date.js";
import type { PlanOccurrence } from "../../domain/plans/occurrence.js";
import { followsTheData } from "../../domain/plans/occurrence-verdict.js";
import type { Plan, PlanLinkKind } from "../../domain/plans/plan.js";
import type { PlanTimeline } from "../../domain/plans/plan-day.js";
import {
  type EvidenceSources,
  NO_EVIDENCE_SOURCES,
  type PlanEvidence,
  evidenceFor,
} from "../../domain/plans/plan-evidence.js";
import type { PlanCategory } from "../../domain/plans/plan-rhythm.js";
import {
  type TimelineInput,
  derivationStart,
  planTimeline,
} from "../../domain/plans/plan-timeline.js";
import { laterOf } from "../../domain/plans/rhythm-dates.js";
import type { GarminRecordRepository } from "../garmin/garmin-record-repository.js";
import type { GymRepository } from "../gym/gym-repository.js";
import type { BookRepository } from "../learning/book-repository.js";
import type { SeriesRepository } from "../learning/series-repository.js";
import type { PlanRepository } from "./plan-repository.js";

export interface PlanHistoryStart {
  load(): Promise<CalendarDate | null>;
}

export const PLANS_NEVER_RESET: PlanHistoryStart = {
  load: () => Promise.resolve(null),
};

export interface EvidenceRepositories {
  readonly gym: Pick<GymRepository, "countSetsPerDay" | "listRoutines">;
  readonly garminRecords: Pick<GarminRecordRepository, "findActivities">;
  readonly series: Pick<SeriesRepository, "list">;
  readonly books: Pick<BookRepository, "list">;
}

export type LinkNames = Readonly<
  Record<PlanLinkKind, ReadonlyMap<number, string>>
>;

export interface PlanState extends PlanTimeline {
  readonly stored: readonly PlanOccurrence[];
  readonly evidence: PlanEvidence;
}

export interface LoadedPlans {
  readonly today: CalendarDate;
  readonly historyFrom: CalendarDate | null;
  readonly states: readonly PlanState[];
  readonly linkNames: LinkNames;
}

function earliestOf(dates: readonly CalendarDate[]): CalendarDate | null {
  return dates.reduce<CalendarDate | null>(
    (first, date) =>
      first === null || compareCalendarDates(date, first) < 0 ? date : first,
    null,
  );
}

export function evidenceNeededFrom(
  plans: readonly Plan[],
  stored: readonly PlanOccurrence[],
  historyFrom: CalendarDate | null,
  today: CalendarDate,
): CalendarDate | null {
  return earliestOf([
    ...plans.map((plan) => derivationStart(plan, historyFrom)),
    ...stored
      .filter((row) => followsTheData(row, today))
      .map((row) => row.windowStart),
  ]);
}

function named<Item extends { readonly id: number }>(
  items: readonly Item[],
  nameOf: (item: Item) => string,
): ReadonlyMap<number, string> {
  return new Map(items.map((item) => [item.id, nameOf(item)]));
}

export class PlanTimelines {
  constructor(
    private readonly plans: PlanRepository,
    private readonly sources: EvidenceRepositories,
    private readonly historyStart: PlanHistoryStart = PLANS_NEVER_RESET,
  ) {}

  private async loadSources(
    plans: readonly Plan[],
    from: CalendarDate | null,
    to: CalendarDate,
  ): Promise<{ sources: EvidenceSources; linkNames: LinkNames }> {
    const has = (category: PlanCategory): boolean =>
      plans.some((plan) => plan.category === category);
    const span = from === null ? null : { from, to };
    const [gymDays, routines, activities, books, series] = await Promise.all([
      has("gym") && span !== null
        ? this.sources.gym.countSetsPerDay(span.from, span.to)
        : [],
      has("gym") ? this.sources.gym.listRoutines() : [],
      has("running") && span !== null
        ? this.sources.garminRecords.findActivities(span.from, span.to)
        : [],
      has("reading") ? this.sources.books.list() : [],
      has("series") ? this.sources.series.list() : [],
    ]);
    return {
      sources: { ...NO_EVIDENCE_SOURCES, gymDays, activities, books, series },
      linkNames: {
        routine: named(routines, (routine) => routine.name),
        book: named(books, (book) => book.title),
        series: named(series, (entry) => entry.name),
      },
    };
  }

  async load(today: CalendarDate, until: CalendarDate): Promise<LoadedPlans> {
    const [plans, rows, historyFrom] = await Promise.all([
      this.plans.list(),
      this.plans.listOccurrences(),
      this.historyStart.load(),
    ]);
    const { sources, linkNames } = await this.loadSources(
      plans,
      evidenceNeededFrom(plans, rows, historyFrom, today),
      laterOf(today, until),
    );
    return {
      today,
      historyFrom,
      linkNames,
      states: plans.map((plan) => {
        const input: TimelineInput = {
          plan,
          stored: rows.filter((row) => row.planId === plan.id),
          evidence: evidenceFor(plan, sources),
          today,
          until,
          historyFrom,
        };
        return {
          plan,
          stored: input.stored,
          evidence: input.evidence,
          timeline: planTimeline(input),
        };
      }),
    };
  }
}
