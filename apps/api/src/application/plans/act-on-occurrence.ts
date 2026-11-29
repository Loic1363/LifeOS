import {
  type CalendarDate,
  addDays,
} from "../../domain/calendar/calendar-date.js";
import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import { occurrenceDueOn } from "../../domain/plans/occurrence.js";
import {
  type OccurrenceAction,
  type OccurrenceActionKind,
  applyAction,
} from "../../domain/plans/occurrence-actions.js";
import { laterOf } from "../../domain/plans/rhythm-dates.js";
import type { Clock } from "../clock.js";
import { requireCalendarDate } from "../day-log/day-date.js";
import { InvalidInputError, invalidInput } from "../invalid-input-error.js";
import type { PlanRepository } from "./plan-repository.js";
import type { PlanState, PlanTimelines } from "./plan-timelines.js";
import {
  type OccurrenceView,
  PLAN_HORIZON_DAYS,
  occurrenceView,
} from "./plan-views.js";

export interface ActionRequest {
  readonly action: OccurrenceActionKind;
  readonly doneOn: string | null;
  readonly to: string | null;
}

function actionOf(
  request: ActionRequest,
  today: CalendarDate,
): OccurrenceAction {
  switch (request.action) {
    case "done":
      return {
        kind: "done",
        doneOn:
          request.doneOn === null
            ? today
            : requireCalendarDate(request.doneOn, ["doneOn"]),
      };
    case "postpone":
      if (request.to === null) {
        throw invalidInput(["to"], "is needed to postpone");
      }
      return { kind: "postpone", to: requireCalendarDate(request.to, ["to"]) };
    case "decline":
    case "miss":
    case "reset":
      return { kind: request.action };
  }
}

export class ActOnOccurrence {
  constructor(
    private readonly plans: PlanRepository,
    private readonly timelines: PlanTimelines,
    private readonly clock: Clock,
  ) {}

  private async stateOf(
    planId: number,
    today: CalendarDate,
    dueOn: CalendarDate,
  ): Promise<PlanState | null> {
    const loaded = await this.timelines.load(
      today,
      addDays(laterOf(today, dueOn), PLAN_HORIZON_DAYS),
    );
    return loaded.states.find(({ plan }) => plan.id === planId) ?? null;
  }

  async execute(
    planId: number,
    dueOnText: string,
    request: ActionRequest,
  ): Promise<OccurrenceView | null> {
    const today = defaultEntryDate(this.clock.now());
    const dueOn = requireCalendarDate(dueOnText, ["dueOn"]);
    const state = await this.stateOf(planId, today, dueOn);
    if (state === null) {
      return null;
    }
    const change = applyAction(
      {
        plan: state.plan,
        timeline: state.timeline,
        evidence: state.evidence,
        today,
      },
      dueOn,
      actionOf(request, today),
    );
    if (!change.ok) {
      throw new InvalidInputError(change.issues);
    }
    if (change.value.kind === "save") {
      await this.plans.saveOccurrences([change.value.occurrence]);
    } else {
      await this.plans.removeOccurrences(planId, [change.value.dueOn]);
    }
    const after = await this.stateOf(planId, today, dueOn);
    const occurrence =
      after === null ? null : occurrenceDueOn(after.timeline, dueOn);
    return after === null || occurrence === null
      ? null
      : occurrenceView(after, occurrence, today);
  }
}
