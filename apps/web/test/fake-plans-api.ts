import {
  PLAN_FIXED_DAYS_EVERY_WEEKS_MAX,
  PLAN_NEXT_DATES_SHOWN,
  newPlanInputSchema,
  planInputSchema,
  planOccurrenceActionInputSchema,
  planPreviewInputSchema,
  planStatusInputSchema,
  type CalendarDateText,
  type Plan,
  type PlanDayResponse,
  type PlanInput,
  type PlanOccurrence,
  type PlanOccurrenceActionInput,
  type PlanPeriod,
  type PlanPreset,
  type PlanPreviewResponse,
  type PlanRhythm,
  type PlanStatisticsResponse,
} from "@lifeos/contracts";
import {
  addDays,
  addMonths,
  daysBetween,
  isoWeekdayOf,
  monthEndOf,
  monthStartOf,
  weekStartOf,
} from "../src/data";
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

type FixedDays = Extract<PlanRhythm, { kind: "weekdays" }>;
type Frequency = Extract<PlanRhythm, { kind: "frequency" }>;

interface DateSpan {
  readonly from: CalendarDateText;
  readonly to: CalendarDateText;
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

const PREVIEW_PATH = "/plans/preview";
const DAYS_PER_WEEK = 7;
const PERCENT = 100;
const DAYS_SEARCHED =
  PLAN_NEXT_DATES_SHOWN * PLAN_FIXED_DAYS_EVERY_WEEKS_MAX * DAYS_PER_WEEK;
const TIME_ACTIONS: PlanOccurrence["actions"] = ["done", "decline"];

const SETTLING_STATES = {
  done: "done",
  decline: "declined",
  miss: "missed",
} as const;

function isOpen(occurrence: PlanOccurrence): boolean {
  return occurrence.state === "planned" || occurrence.state === "postponed";
}

function hasItsOwnDay(occurrence: PlanOccurrence): boolean {
  return occurrence.goal === null && !occurrence.onAnyDay;
}

function isSame(
  occurrence: PlanOccurrence,
  planId: number,
  dueOn: string,
): boolean {
  return occurrence.planId === planId && occurrence.dueOn === dueOn;
}

function shownOnOf(occurrence: PlanOccurrence): CalendarDateText {
  if (occurrence.onAnyDay) {
    return occurrence.doneOn ?? occurrence.declinedOn ?? occurrence.windowEnd;
  }
  return occurrence.goal === null && occurrence.doneOn !== null
    ? occurrence.doneOn
    : occurrence.plannedOn;
}

function nextDatesOf(
  rhythm: FixedDays,
  today: CalendarDateText,
): readonly CalendarDateText[] {
  const firstWeek = weekStartOf(today);
  const dates: CalendarDateText[] = [];
  for (
    let offset = 0;
    offset < DAYS_SEARCHED && dates.length < PLAN_NEXT_DATES_SHOWN;
    offset += 1
  ) {
    const day = addDays(today, offset);
    if (rhythm.endsOn !== null && day > rhythm.endsOn) {
      break;
    }
    const weeks = daysBetween(firstWeek, weekStartOf(day)) / DAYS_PER_WEEK;
    if (
      weeks % rhythm.everyWeeks === 0 &&
      rhythm.weekdays.includes(isoWeekdayOf(day))
    ) {
      dates.push(day);
    }
  }
  return dates;
}

function periodSpanOf(
  rhythm: Frequency,
  today: CalendarDateText,
  index: number,
): DateSpan {
  if (rhythm.period === "month") {
    const from = addMonths(monthStartOf(today), index);
    return { from, to: monthEndOf(from) };
  }
  const length = rhythm.everyWeeks * DAYS_PER_WEEK;
  const from = addDays(weekStartOf(today), index * length);
  return { from, to: addDays(from, length - 1) };
}

function previewOf(
  rhythm: PlanRhythm,
  today: CalendarDateText,
): PlanPreviewResponse {
  return rhythm.kind === "weekdays"
    ? { dates: [...nextDatesOf(rhythm, today)], periods: [] }
    : {
        dates: [],
        periods: Array.from({ length: PLAN_NEXT_DATES_SHOWN }, (_, index) => ({
          ...periodSpanOf(rhythm, today, index),
          amount: rhythm.amount,
        })),
      };
}

function standingOf(
  planId: number,
  fields: PlanInput,
  today: CalendarDateText,
): Pick<Plan, "next" | "period"> {
  const { rhythm } = fields;
  const named = { planId, category: fields.category, title: fields.name };
  if (rhythm.kind === "weekdays") {
    const [dueOn] = nextDatesOf(rhythm, today);
    if (dueOn === undefined) {
      return { next: null, period: null };
    }
    const reached = dueOn === today;
    return {
      next: planOccurrence({
        ...named,
        dueOn,
        startTime: rhythm.startTime,
        endTime: rhythm.endTime,
        targetKm: fields.targetKm,
        routineId: fields.link?.kind === "routine" ? fields.link.id : null,
        actions: reached ? OPEN_ACTIONS : ["decline", "postpone"],
        doneWithin: reached ? { from: today, to: today } : null,
        postponeWithin: {
          from: today,
          to: addDays(dueOn, DAYS_PER_WEEK - 1),
        },
      }),
      period: null,
    };
  }
  const span = periodSpanOf(rhythm, today, 0);
  const within = {
    windowStart: span.from,
    windowEnd: span.to,
    actions: TIME_ACTIONS,
    doneWithin: { from: span.from, to: today },
    postponeWithin: null,
  };
  const toActOn =
    rhythm.unit === "times"
      ? planOccurrence({
          ...named,
          ...within,
          dueOn: span.from,
          plannedOn: span.to,
          onAnyDay: true,
        })
      : planOccurrence({
          ...named,
          ...within,
          dueOn: span.to,
          goal: {
            period: rhythm.period,
            unit: rhythm.unit,
            target: rhythm.amount,
            amount: 0,
            percent: 0,
          },
        });
  return {
    next: toActOn,
    period: {
      ...named,
      ...span,
      unit: rhythm.unit,
      target: rhythm.amount,
      amount: 0,
      percent: 0,
      declined: 0,
      missed: 0,
      standing: "open",
      reachedOn: null,
      toActOn,
    },
  };
}

function standingOfTimes(
  left: number,
  amount: number,
  missed: number,
): PlanPeriod["standing"] {
  if (left > 0) {
    return "open";
  }
  if (missed > 0) {
    return "missed";
  }
  return amount > 0 ? "done" : "declined";
}

function reachedOnAfter(
  period: PlanPeriod,
  changed: PlanOccurrence,
  amount: number,
): CalendarDateText | null {
  if (amount < period.target) {
    return null;
  }
  const latest = [period.reachedOn, changed.doneOn].filter(
    (day): day is CalendarDateText => day !== null,
  );
  return latest.sort().at(-1) ?? null;
}

function renamed(plan: Plan, title: string): Pick<Plan, "next" | "period"> {
  const { next, period } = plan;
  return {
    next: next === null ? null : { ...next, title },
    period:
      period === null
        ? null
        : {
            ...period,
            title,
            toActOn:
              period.toActOn === null ? null : { ...period.toActOn, title },
          },
  };
}

export class FakePlansApi {
  plans: Plan[] = [];
  settled: PlanOccurrence[] = [];
  presets: readonly PlanPreset[] = HOME_PRESETS;
  statistics: PlanStatisticsResponse | null = null;
  failingRoutes: string[] = [];
  readonly requests: PlanRequest[] = [];
  readonly previews: unknown[] = [];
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
    if (path === PREVIEW_PATH) {
      this.previews.push(body);
      return this.failingRoutes.includes(`${method} ${path}`)
        ? FAILED
        : this.preview(body);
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

  private preview(body: unknown): Answer {
    const parsed = planPreviewInputSchema.safeParse(body);
    return parsed.success
      ? { status: 200, body: previewOf(parsed.data.rhythm, this.today()) }
      : INVALID;
  }

  private add(body: unknown): Answer {
    const parsed = newPlanInputSchema.safeParse(body);
    if (!parsed.success) {
      return INVALID;
    }
    const { startsOn, ...fields } = parsed.data;
    const id = this.nextId;
    this.nextId += 1;
    const added: Plan = {
      id,
      ...fields,
      linkName: null,
      status: "active",
      activeFrom: startsOn ?? this.today(),
      pausedOn: null,
      archivedOn: null,
      ...standingOf(id, fields, this.today()),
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
    const fields = parsed.data;
    const sameRhythm =
      JSON.stringify(fields.rhythm) === JSON.stringify(plan.rhythm);
    return this.replace({
      ...plan,
      ...fields,
      ...(sameRhythm
        ? renamed(plan, fields.name)
        : standingOf(plan.id, fields, this.today())),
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
      [plan.next, plan.period?.toActOn ?? null, ...this.settled].find(
        (candidate) => candidate !== null && isSame(candidate, plan.id, dueOn),
      ) ?? null;
    if (occurrence === null) {
      return NOT_FOUND;
    }
    const changed = this.changed(occurrence, parsed.data);
    const open = isOpen(changed);
    this.settled = [
      ...this.settled.filter((candidate) => !isSame(candidate, plan.id, dueOn)),
      ...(open || changed.goal !== null ? [] : [changed]),
    ];
    const earlier = plan.recent.filter((recent) => recent.dueOn !== dueOn);
    this.replace({
      ...plan,
      ...this.standingAfter(plan, occurrence, changed),
      recent: open
        ? earlier
        : [
            ...earlier,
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

  private standingAfter(
    plan: Plan,
    before: PlanOccurrence,
    changed: PlanOccurrence,
  ): Pick<Plan, "next" | "period"> {
    const { period } = plan;
    const open = isOpen(changed);
    if (period === null) {
      return { next: open ? changed : null, period: null };
    }
    if (!changed.onAnyDay) {
      return {
        next: open ? changed : null,
        period: {
          ...period,
          declined: changed.state === "declined" ? 1 : 0,
          missed: changed.state === "missed" ? 1 : 0,
          standing:
            changed.state === "planned" || changed.state === "postponed"
              ? "open"
              : changed.state,
          reachedOn: changed.state === "done" ? changed.doneOn : null,
          toActOn: changed,
        },
      };
    }
    const moved = (state: PlanOccurrence["state"]): number =>
      Number(changed.state === state) - Number(before.state === state);
    const amount = period.amount + moved("done");
    const declined = period.declined + moved("declined");
    const missed = period.missed + moved("missed");
    const left = period.target - amount - declined - missed;
    const toActOn = open
      ? changed
      : isOpen(before)
        ? this.timeAfter(before, left)
        : period.toActOn;
    return {
      next: toActOn,
      period: {
        ...period,
        amount,
        declined,
        missed,
        percent:
          period.target === 0
            ? 0
            : Math.round((amount / period.target) * PERCENT),
        standing: standingOfTimes(left, amount, missed),
        reachedOn: reachedOnAfter(period, changed, amount),
        toActOn,
      },
    };
  }

  private timeAfter(time: PlanOccurrence, left: number): PlanOccurrence | null {
    if (left <= 0) {
      return null;
    }
    let dueOn = addDays(time.dueOn, 1);
    while (
      this.settled.some((candidate) => isSame(candidate, time.planId, dueOn))
    ) {
      dueOn = addDays(dueOn, 1);
    }
    return { ...time, dueOn };
  }

  private changed(
    occurrence: PlanOccurrence,
    action: PlanOccurrenceActionInput,
  ): PlanOccurrence {
    switch (action.action) {
      case "done":
      case "decline":
      case "miss": {
        const settled: PlanOccurrence = {
          ...occurrence,
          state: SETTLING_STATES[action.action],
          doneOn:
            action.action === "done" ? (action.doneOn ?? this.today()) : null,
          declinedOn: action.action === "decline" ? this.today() : null,
          resolvedBy: "manual",
          actions: ["reset"],
        };
        return { ...settled, shownOn: shownOnOf(settled) };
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
      case "reset": {
        const ownDay = hasItsOwnDay(occurrence);
        const plannedOn = ownDay ? occurrence.dueOn : occurrence.plannedOn;
        return {
          ...occurrence,
          state: "planned",
          doneOn: null,
          declinedOn: null,
          resolvedBy: null,
          plannedOn,
          shownOn: plannedOn,
          postponedFrom: null,
          actions: ownDay ? OPEN_ACTIONS : TIME_ACTIONS,
        };
      }
    }
  }

  private day(date: string): PlanDayResponse {
    const today = this.today();
    const live = this.plans.filter((plan) => plan.status === "active");
    const open = live
      .flatMap((plan) => (plan.next === null ? [] : [plan.next]))
      .filter(hasItsOwnDay);
    const items = [
      ...open.filter((occurrence) => occurrence.shownOn === date),
      ...this.settled.filter(
        (occurrence) => (occurrence.declinedOn ?? occurrence.shownOn) === date,
      ),
    ];
    const later = open
      .filter((occurrence) => occurrence.plannedOn > today)
      .sort((left, right) => left.plannedOn.localeCompare(right.plannedOn));
    return {
      date,
      today,
      hasPlans: this.plans.some((plan) => plan.status !== "archived"),
      items,
      periods: live.flatMap(({ period }) =>
        period !== null && period.from <= date && date <= period.to
          ? [period]
          : [],
      ),
      next: later[0] ?? null,
    };
  }
}
