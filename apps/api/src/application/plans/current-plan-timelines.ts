import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import type { PlanTimeline } from "../../domain/plans/plan-day.js";
import type { Clock } from "../clock.js";
import type { PlanTimelines } from "./plan-timelines.js";

export interface PlanTimelineSource {
  timelines(): Promise<readonly PlanTimeline[]>;
}

export const NO_PLANS: PlanTimelineSource = {
  timelines: () => Promise.resolve([]),
};

export class CurrentPlanTimelines implements PlanTimelineSource {
  constructor(
    private readonly plans: Pick<PlanTimelines, "load">,
    private readonly clock: Clock,
  ) {}

  async timelines(): Promise<readonly PlanTimeline[]> {
    const today = defaultEntryDate(this.clock.now());
    return (await this.plans.load(today, today)).states;
  }
}
