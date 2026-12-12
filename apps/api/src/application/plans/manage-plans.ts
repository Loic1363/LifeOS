import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
  parseCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import {
  type Plan,
  type PlanDetails,
  type PlanDraft,
  type PlanLifetime,
  type PlanLink,
  type PlanStatus,
  createPlanDetails,
  statusOf,
} from "../../domain/plans/plan.js";
import {
  PLAN_PRESETS,
  type PlanPreset,
} from "../../domain/plans/plan-presets.js";
import { hasItsOwnDay, isOpen } from "../../domain/plans/occurrence.js";
import { NO_EVIDENCE } from "../../domain/plans/plan-evidence.js";
import { periodsIn } from "../../domain/plans/plan-periods.js";
import { sameOccurrenceDates } from "../../domain/plans/plan-rhythm.js";
import { planTimeline } from "../../domain/plans/plan-timeline.js";
import type { DateSpan } from "../../domain/plans/rhythm-dates.js";
import type { Clock } from "../clock.js";
import type { GymRepository } from "../gym/gym-repository.js";
import { InvalidInputError, invalidInput } from "../invalid-input-error.js";
import type { BookRepository } from "../learning/book-repository.js";
import type { SeriesRepository } from "../learning/series-repository.js";
import type { PlanRepository } from "./plan-repository.js";
import type { PlanTimelines } from "./plan-timelines.js";
import { type PlanSummary, planHorizon, planSummary } from "./plan-views.js";
import { settlementOfState, storeSettlement } from "./settle-plans.js";

export interface PlanLinkFinders {
  readonly gym: Pick<GymRepository, "findRoutine">;
  readonly series: Pick<SeriesRepository, "find">;
  readonly books: Pick<BookRepository, "find">;
}

export interface PlansView {
  readonly today: CalendarDate;
  readonly plans: readonly PlanSummary[];
}

export interface NewPlan extends PlanDraft {
  readonly startsOn: string | null;
}

export interface PreviewedPeriod extends DateSpan {
  readonly amount: number;
}

export interface PlanPreview {
  readonly dates: readonly CalendarDate[];
  readonly periods: readonly PreviewedPeriod[];
}

export const NEXT_DATES_SHOWN = 5;
export const PREVIEW_HORIZON_DAYS = 430;
const UNSAVED_PLAN_ID = 0;

function requireEndAfter(details: PlanDetails, firstDay: CalendarDate): void {
  const { rhythm } = details;
  if (
    rhythm.kind === "weekdays" &&
    rhythm.endsOn !== null &&
    compareCalendarDates(rhythm.endsOn, firstDay) < 0
  ) {
    throw invalidInput(
      ["rhythm", "endsOn"],
      "must not be before the first day",
    );
  }
}

function requireDetails(draft: PlanDraft): PlanDetails {
  const details = createPlanDetails(draft);
  if (!details.ok) {
    throw new InvalidInputError(details.issues);
  }
  return details.value;
}

export function lifetimeWith(
  plan: PlanLifetime,
  status: PlanStatus,
  today: CalendarDate,
): PlanLifetime {
  const current = statusOf(plan);
  if (current === status) {
    return plan;
  }
  switch (status) {
    case "active":
      return { activeFrom: today, pausedOn: null, archivedOn: null };
    case "paused":
      return current === "archived"
        ? { activeFrom: today, pausedOn: today, archivedOn: null }
        : { ...plan, pausedOn: today };
    case "archived":
      return { ...plan, archivedOn: today };
  }
}

export class ManagePlans {
  constructor(
    private readonly plans: PlanRepository,
    private readonly timelines: PlanTimelines,
    private readonly links: PlanLinkFinders,
    private readonly clock: Clock,
  ) {}

  private today(): CalendarDate {
    return defaultEntryDate(this.clock.now());
  }

  private async requireLink(link: PlanLink | null): Promise<void> {
    if (link === null) {
      return;
    }
    const linked =
      link.kind === "routine"
        ? await this.links.gym.findRoutine(link.id)
        : link.kind === "series"
          ? await this.links.series.find(link.id)
          : await this.links.books.find(link.id);
    if (linked === null) {
      throw invalidInput(["link", "id"], `must be a known ${link.kind}`);
    }
  }

  private startDay(startsOn: string | null, today: CalendarDate): CalendarDate {
    if (startsOn === null) {
      return today;
    }
    const parsed = parseCalendarDate(startsOn, ["startsOn"]);
    if (!parsed.ok) {
      throw new InvalidInputError(parsed.issues);
    }
    if (compareCalendarDates(parsed.value, today) < 0) {
      throw invalidInput(["startsOn"], "must not be in the past");
    }
    return parsed.value;
  }

  private async settle(planId: number, today: CalendarDate): Promise<void> {
    const loaded = await this.timelines.load(today, today);
    const state = loaded.states.find(({ plan }) => plan.id === planId);
    if (state !== undefined) {
      await storeSettlement(
        this.plans,
        planId,
        settlementOfState(state, loaded),
      );
    }
  }

  private async forgetWhatIsStillOpen(planId: number): Promise<void> {
    const rows = await this.plans.listOccurrences();
    await this.plans.removeOccurrences(
      planId,
      rows
        .filter((row) => row.planId === planId && row.state === "postponed")
        .map((row) => row.dueOn),
    );
  }

  private async summaries(
    today: CalendarDate,
  ): Promise<readonly PlanSummary[]> {
    const loaded = await this.timelines.load(today, planHorizon(today));
    return loaded.states.map((state) => planSummary(state, loaded));
  }

  private async summaryOf(
    planId: number,
    today: CalendarDate,
  ): Promise<PlanSummary | null> {
    return (
      (await this.summaries(today)).find(({ plan }) => plan.id === planId) ??
      null
    );
  }

  async list(): Promise<PlansView> {
    const today = this.today();
    return { today, plans: await this.summaries(today) };
  }

  presets(): readonly PlanPreset[] {
    return PLAN_PRESETS;
  }

  async add(draft: NewPlan): Promise<PlanSummary | null> {
    const today = this.today();
    const details = requireDetails(draft);
    const activeFrom = this.startDay(draft.startsOn, today);
    requireEndAfter(details, activeFrom);
    await this.requireLink(details.link);
    const plan = await this.plans.add(details, activeFrom);
    return this.summaryOf(plan.id, today);
  }

  async preview(draft: PlanDraft, planId: number | null): Promise<PlanPreview> {
    const today = this.today();
    const details = requireDetails(draft);
    const saved = planId === null ? null : await this.plans.find(planId);
    const keepsItsCount =
      saved !== null && sameOccurrenceDates(saved.rhythm, details.rhythm);
    const plan: Plan = {
      id: saved?.id ?? UNSAVED_PLAN_ID,
      ...details,
      activeFrom: saved !== null && keepsItsCount ? saved.activeFrom : today,
      pausedOn: null,
      archivedOn: null,
    };
    const stored = keepsItsCount
      ? (await this.plans.listOccurrences()).filter(
          (row) => row.planId === plan.id,
        )
      : [];
    const timeline = planTimeline({
      plan,
      stored,
      evidence: NO_EVIDENCE,
      today,
      until: addDays(today, PREVIEW_HORIZON_DAYS),
      historyFrom: null,
    });
    return {
      dates: timeline
        .filter(
          (occurrence) =>
            hasItsOwnDay(occurrence) &&
            isOpen(occurrence) &&
            compareCalendarDates(occurrence.plannedOn, today) >= 0,
        )
        .map((occurrence) => occurrence.plannedOn)
        .slice(0, NEXT_DATES_SHOWN),
      periods: periodsIn(timeline)
        .filter((period) => compareCalendarDates(period.to, today) >= 0)
        .slice(0, NEXT_DATES_SHOWN)
        .map((period) => ({
          from: period.from,
          to: period.to,
          amount: period.target,
        })),
    };
  }

  private async changedPlan(
    before: Plan,
    details: PlanDetails,
    today: CalendarDate,
  ): Promise<void> {
    await this.settle(before.id, today);
    await this.plans.update(before.id, details);
    if (!sameOccurrenceDates(before.rhythm, details.rhythm)) {
      await this.forgetWhatIsStillOpen(before.id);
      await this.plans.setLifetime(before.id, {
        ...before,
        activeFrom: today,
      });
    }
  }

  async update(id: number, draft: PlanDraft): Promise<PlanSummary | null> {
    const today = this.today();
    const before = await this.plans.find(id);
    if (before === null) {
      return null;
    }
    const details = requireDetails(draft);
    if (details.category !== before.category) {
      throw invalidInput(["category"], "cannot change once the plan exists");
    }
    if (statusOf(before) === "archived") {
      throw invalidInput(["status"], "an archived plan must be restored first");
    }
    requireEndAfter(
      details,
      sameOccurrenceDates(before.rhythm, details.rhythm) &&
        compareCalendarDates(before.activeFrom, today) > 0
        ? before.activeFrom
        : today,
    );
    await this.requireLink(details.link);
    await this.changedPlan(before, details, today);
    return this.summaryOf(id, today);
  }

  async setStatus(id: number, status: PlanStatus): Promise<PlanSummary | null> {
    const today = this.today();
    const before = await this.plans.find(id);
    if (before === null) {
      return null;
    }
    if (statusOf(before) !== status) {
      await this.settle(id, today);
      if (status !== "active") {
        await this.forgetWhatIsStillOpen(id);
      }
      await this.plans.setLifetime(id, lifetimeWith(before, status, today));
    }
    return this.summaryOf(id, today);
  }
}
