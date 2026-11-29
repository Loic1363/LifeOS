import {
  newPlanInputSchema,
  planInputSchema,
  planOccurrenceActionInputSchema,
  planStatusInputSchema,
  type CalendarDateText,
  type Plan,
  type PlanDayResponse,
  type PlanOccurrence,
  type PlanOccurrenceActionInput,
  type PlanPreset,
  type PlanStatisticsResponse,
} from "@lifeos/contracts";
import {
  HOME_PRESETS,
  OPEN_ACTIONS,
  emptyPlanStatistics,
  planOccurrence,
} from "./plan-fixtures";

interface Answer {
  readonly status: number;
  readonly body: unknown;
}

export interface PlanRequest {
  readonly method: string;
  readonly path: string;
  readonly body: unknown;
}

const NOT_FOUND: Answer = {
  status: 404,
  body: {
    error: {
      code: "not_found",
      message: "The requested resource does not exist",
      issues: [],
    },
  },
};

const INVALID: Answer = {
  status: 400,
  body: {
    error: {
      code: "validation_failed",
      message: "The request is invalid",
      issues: [],
    },
  },
};

const FAILED: Answer = {
  status: 500,
  body: {
    error: { code: "internal_error", message: "Unexpected", issues: [] },
  },
};

function occurrenceKey(occurrence: PlanOccurrence): string {
  return `${String(occurrence.planId)}@${occurrence.dueOn}`;
}

const SETTLING_STATES = {
  done: "done",
  decline: "declined",
  miss: "missed",
} as const;

export class FakePlansApi {
  plans: Plan[] = [];
  settled: PlanOccurrence[] = [];
  presets: readonly PlanPreset[] = HOME_PRESETS;
  statistics: PlanStatisticsResponse | null = null;
  failingRoutes: string[] = [];
  readonly requests: PlanRequest[] = [];
  private readonly overdueBeforeSettling = new Map<string, PlanOccurrence>();
  private nextId = 100;

  constructor(private readonly today: () => CalendarDateText) {}

  requestsOf(method: string): readonly PlanRequest[] {
    return this.requests.filter((request) => request.method === method);
  }

  route(
    method: string,
    path: string,
    query: URLSearchParams,
    body: unknown,
  ): Answer | null {
    if (path !== "/plans" && !path.startsWith("/plans/")) {
      return null;
    }
    this.requests.push({ method, path, body });
    if (this.failingRoutes.includes(`${method} ${path}`)) {
      return FAILED;
    }
    const [, , first, second, third] = path.split("/");
    if (first === undefined) {
      return method === "POST"
        ? this.add(body)
        : { status: 200, body: { today: this.today(), plans: this.plans } };
    }
    if (first === "presets") {
      return { status: 200, body: { presets: this.presets } };
    }
    if (first === "day") {
      return {
        status: 200,
        body: this.day(query.get("date") ?? this.today()),
      };
    }
    if (first === "statistics") {
      const weeks = Number(query.get("weeks") ?? "12");
      return {
        status: 200,
        body: { ...(this.statistics ?? emptyPlanStatistics(weeks)), weeks },
      };
    }
    const plan = this.plans.find((candidate) => candidate.id === Number(first));
    if (plan === undefined) {
      return NOT_FOUND;
    }
    if (second === undefined) {
      return this.update(plan, body);
    }
    if (second === "status") {
      return this.setStatus(plan, body);
    }
    return second === "occurrences" && third !== undefined
      ? this.act(plan, third, body)
      : NOT_FOUND;
  }

  private replace(changed: Plan): Answer {
    this.plans = this.plans.map((plan) =>
      plan.id === changed.id ? changed : plan,
    );
    return { status: 200, body: changed };
  }

  private add(body: unknown): Answer {
    const parsed = newPlanInputSchema.safeParse(body);
    if (!parsed.success) {
      return INVALID;
    }
    const { startsOn, ...fields } = parsed.data;
    const id = this.nextId;
    this.nextId += 1;
    const dueOn = startsOn ?? this.today();
    const occurrence = planOccurrence({
      planId: id,
      category: fields.category,
      title: fields.name,
      dueOn,
      targetKm: fields.targetKm,
      goal:
        fields.rhythm.kind === "goal"
          ? {
              period: fields.rhythm.period,
              unit: fields.rhythm.unit,
              target: fields.rhythm.amount,
              amount: 0,
              percent: 0,
            }
          : null,
    });
    const added: Plan = {
      id,
      ...fields,
      linkName: null,
      status: "active",
      activeFrom: dueOn,
      pausedOn: null,
      archivedOn: null,
      next: occurrence,
      current: fields.rhythm.kind === "goal" ? occurrence : null,
      streak: { current: 0, best: 0 },
      recent: [],
    };
    this.plans = [...this.plans, added];
    return { status: 201, body: added };
  }

  private update(plan: Plan, body: unknown): Answer {
    const parsed = planInputSchema.safeParse(body);
    if (!parsed.success) {
      return INVALID;
    }
    return this.replace({
      ...plan,
      ...parsed.data,
      next:
        plan.next === null ? null : { ...plan.next, title: parsed.data.name },
    });
  }

  private setStatus(plan: Plan, body: unknown): Answer {
    const parsed = planStatusInputSchema.safeParse(body);
    if (!parsed.success) {
      return INVALID;
    }
    const { status } = parsed.data;
    return this.replace({
      ...plan,
      status,
      pausedOn: status === "paused" ? this.today() : null,
      archivedOn: status === "archived" ? this.today() : null,
    });
  }

  private act(plan: Plan, dueOn: string, body: unknown): Answer {
    const parsed = planOccurrenceActionInputSchema.safeParse(body);
    if (!parsed.success) {
      return INVALID;
    }
    const occurrence =
      [plan.next, plan.current, ...this.settled].find(
        (candidate) =>
          candidate !== null &&
          candidate.planId === plan.id &&
          candidate.dueOn === dueOn,
      ) ?? null;
    if (occurrence === null) {
      return NOT_FOUND;
    }
    if (occurrence.overdueSince !== null) {
      this.overdueBeforeSettling.set(occurrenceKey(occurrence), occurrence);
    }
    const changed = this.changed(occurrence, parsed.data);
    const open = changed.state === "planned" || changed.state === "postponed";
    this.settled = [
      ...this.settled.filter(
        (candidate) =>
          candidate.planId !== plan.id || candidate.dueOn !== dueOn,
      ),
      ...(open ? [] : [changed]),
    ];
    this.replace({
      ...plan,
      next: open ? changed : null,
      current: plan.current === null ? null : changed,
      recent: open
        ? plan.recent.filter((recent) => recent.dueOn !== dueOn)
        : [
            ...plan.recent,
            {
              dueOn,
              shownOn: changed.shownOn,
              state: changed.state,
              postponed: changed.postponedFrom !== null,
            },
          ],
    });
    return { status: 200, body: { occurrence: changed } };
  }

  private changed(
    occurrence: PlanOccurrence,
    action: PlanOccurrenceActionInput,
  ): PlanOccurrence {
    switch (action.action) {
      case "done":
      case "decline":
      case "miss": {
        const doneOn =
          action.action === "done" ? (action.doneOn ?? this.today()) : null;
        return {
          ...occurrence,
          state: SETTLING_STATES[action.action],
          doneOn,
          declinedOn: action.action === "decline" ? this.today() : null,
          shownOn: doneOn ?? occurrence.plannedOn,
          resolvedBy: "manual",
          overdueSince: null,
          actions: ["reset"],
        };
      }
      case "postpone": {
        const to = action.to ?? occurrence.plannedOn;
        const reached = to <= this.today();
        return {
          ...occurrence,
          state: "postponed",
          declinedOn: null,
          plannedOn: to,
          shownOn: to,
          actions: reached ? OPEN_ACTIONS : occurrence.actions,
          doneWithin: reached ? { from: to, to } : occurrence.doneWithin,
          postponedFrom: occurrence.postponedFrom ?? occurrence.plannedOn,
          resolvedBy: "manual",
        };
      }
      case "reset":
        return (
          this.overdueBeforeSettling.get(occurrenceKey(occurrence)) ?? {
            ...occurrence,
            state: "planned",
            doneOn: null,
            declinedOn: null,
            resolvedBy: null,
            plannedOn: occurrence.dueOn,
            shownOn: occurrence.dueOn,
            postponedFrom: null,
            actions: OPEN_ACTIONS,
          }
        );
    }
  }

  private day(date: string): PlanDayResponse {
    const today = this.today();
    const live = this.plans.filter((plan) => plan.status === "active");
    const open = live.flatMap((plan) =>
      plan.next === null ? [] : [plan.next],
    );
    const items = [
      ...open.filter(
        (occurrence) =>
          occurrence.shownOn === date ||
          (date === today && occurrence.overdueSince !== null),
      ),
      ...this.settled.filter(
        (occurrence) => (occurrence.declinedOn ?? occurrence.shownOn) === date,
      ),
    ];
    const later = open
      .filter((occurrence) => occurrence.plannedOn > date)
      .sort((left, right) => left.plannedOn.localeCompare(right.plannedOn));
    return {
      date,
      today,
      hasPlans: this.plans.some((plan) => plan.status !== "archived"),
      items,
      next: later[0] ?? null,
    };
  }
}
