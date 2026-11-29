import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import type { Plan } from "../../domain/plans/plan.js";
import {
  type OverallFigures,
  type PlanFigures,
  STATISTICS_WEEKS,
  STATISTICS_WEEKS_DEFAULT,
  overallFigures,
  planFigures,
  statisticsSpan,
} from "../../domain/plans/plan-statistics.js";
import type { DateSpan } from "../../domain/plans/rhythm-dates.js";
import type { Clock } from "../clock.js";
import { invalidInput } from "../invalid-input-error.js";
import type { PlanTimelines } from "./plan-timelines.js";
import { linkNameOf } from "./plan-views.js";

export interface PlanStatisticsEntry {
  readonly plan: Plan;
  readonly linkName: string | null;
  readonly figures: PlanFigures;
}

export interface PlanStatisticsView {
  readonly today: CalendarDate;
  readonly weeks: number;
  readonly span: DateSpan;
  readonly overall: OverallFigures;
  readonly plans: readonly PlanStatisticsEntry[];
}

export function requireStatisticsWeeks(weeks: number | undefined): number {
  if (weeks === undefined) {
    return STATISTICS_WEEKS_DEFAULT;
  }
  if (!STATISTICS_WEEKS.some((allowed) => allowed === weeks)) {
    throw invalidInput(
      ["weeks"],
      `must be one of ${STATISTICS_WEEKS.join(", ")}`,
    );
  }
  return weeks;
}

export class GetPlanStatistics {
  constructor(
    private readonly timelines: PlanTimelines,
    private readonly clock: Clock,
  ) {}

  async execute(requestedWeeks?: number): Promise<PlanStatisticsView> {
    const weeks = requireStatisticsWeeks(requestedWeeks);
    const today = defaultEntryDate(this.clock.now());
    const span = statisticsSpan(today, weeks);
    const loaded = await this.timelines.load(today, today);
    return {
      today,
      weeks,
      span,
      overall: overallFigures(loaded.states, span),
      plans: loaded.states.map((state) => ({
        plan: state.plan,
        linkName: linkNameOf(state.plan, loaded.linkNames),
        figures: planFigures(state.timeline, span, today),
      })),
    };
  }
}
