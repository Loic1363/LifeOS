import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import { statusOf } from "../../domain/plans/plan.js";
import { dayItems, nextPlannedAfter } from "../../domain/plans/plan-day.js";
import type { Clock } from "../clock.js";
import { requireCalendarDate } from "../day-log/day-date.js";
import type { PlanState, PlanTimelines } from "./plan-timelines.js";
import {
  type OccurrenceView,
  type PeriodView,
  occurrenceView,
  periodViewsWithin,
  planHorizon,
} from "./plan-views.js";

export interface PlanDayView {
  readonly date: CalendarDate;
  readonly today: CalendarDate;
  readonly hasPlans: boolean;
  readonly items: readonly OccurrenceView[];
  readonly periods: readonly PeriodView[];
  readonly next: OccurrenceView | null;
}

export class GetPlanDay {
  constructor(
    private readonly timelines: PlanTimelines,
    private readonly clock: Clock,
  ) {}

  async execute(dateText?: string): Promise<PlanDayView> {
    const today = defaultEntryDate(this.clock.now());
    const date =
      dateText === undefined ? today : requireCalendarDate(dateText, ["date"]);
    const loaded = await this.timelines.load(today, planHorizon(today));
    const shown = loaded.states.filter(
      ({ plan }) => statusOf(plan) !== "archived",
    );
    const stateOf = (planId: number): PlanState | undefined =>
      shown.find(({ plan }) => plan.id === planId);
    const view = (
      item: ReturnType<typeof dayItems>[number],
    ): readonly OccurrenceView[] => {
      const state = stateOf(item.plan.id);
      return state === undefined
        ? []
        : [occurrenceView(state, item.occurrence, today)];
    };
    const next = nextPlannedAfter(shown, today);
    return {
      date,
      today,
      hasPlans: shown.length > 0,
      items: dayItems(shown, date).flatMap(view),
      periods: periodViewsWithin(shown, { from: date, to: date }, today),
      next: next === null ? null : (view(next)[0] ?? null),
    };
  }
}
