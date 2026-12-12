import type {
  Plan as PlanResponse,
  PlanDayResponse,
  PlanGoalProgress,
  PlanOccurrence as PlanOccurrenceResponse,
  PlanPeriod as PlanPeriodResponse,
  PlanPresetsResponse,
  PlanPreviewResponse,
  PlanRecentOccurrence,
  PlanRhythm as PlanRhythmResponse,
  PlanStatisticsResponse,
  PlansResponse,
} from "@lifeos/contracts";
import type { PlanDayView } from "../../application/plans/get-plan-day.js";
import type { PlanStatisticsView } from "../../application/plans/get-plan-statistics.js";
import type {
  PlanPreview,
  PlansView,
} from "../../application/plans/manage-plans.js";
import type {
  OccurrenceView,
  PeriodView,
  PlanSummary,
} from "../../application/plans/plan-views.js";
import {
  type CalendarDate,
  formatCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { formatMinuteOfDay } from "../../domain/calendar/time-of-day.js";
import {
  type PlanOccurrence,
  isOneTimeOfAPeriod,
  isPeriodResult,
  wasPostponed,
} from "../../domain/plans/occurrence.js";
import { type Plan, statusOf } from "../../domain/plans/plan.js";
import { shownOn } from "../../domain/plans/plan-day.js";
import type { PlanPreset } from "../../domain/plans/plan-presets.js";
import type { PlanRhythm } from "../../domain/plans/plan-rhythm.js";
import { bestWeekday } from "../../domain/plans/plan-statistics.js";
import type { DateSpan } from "../../domain/plans/rhythm-dates.js";

const WHOLE = 100;

function optionalDate(date: CalendarDate | null): string | null {
  return date === null ? null : formatCalendarDate(date);
}

function optionalTime(minute: number | null): string | null {
  return minute === null ? null : formatMinuteOfDay(minute);
}

function spanResponse(
  span: DateSpan | null,
): { from: string; to: string } | null {
  return span === null
    ? null
    : { from: formatCalendarDate(span.from), to: formatCalendarDate(span.to) };
}

export function toRhythmResponse(rhythm: PlanRhythm): PlanRhythmResponse {
  return rhythm.kind === "weekdays"
    ? {
        kind: "weekdays",
        weekdays: [...rhythm.weekdays],
        everyWeeks: rhythm.everyWeeks,
        startTime: optionalTime(rhythm.startMinute),
        endTime: optionalTime(rhythm.endMinute),
        endsOn: optionalDate(rhythm.endsOn),
      }
    : rhythm;
}

function goalProgress(occurrence: PlanOccurrence): PlanGoalProgress | null {
  const { goal } = occurrence.snapshot;
  if (goal === null || !isPeriodResult(occurrence)) {
    return null;
  }
  const amount = occurrence.amount ?? 0;
  return {
    period: goal.period,
    unit: goal.unit,
    target: goal.amount,
    amount,
    percent: Math.floor((amount / goal.amount) * WHOLE),
  };
}

export function toOccurrenceResponse(
  view: OccurrenceView,
): PlanOccurrenceResponse {
  const { plan, occurrence, limits } = view;
  return {
    planId: plan.id,
    category: plan.category,
    title: occurrence.snapshot.title,
    dueOn: formatCalendarDate(occurrence.dueOn),
    plannedOn: formatCalendarDate(occurrence.plannedOn),
    shownOn: formatCalendarDate(shownOn(occurrence)),
    windowStart: formatCalendarDate(occurrence.windowStart),
    windowEnd: formatCalendarDate(occurrence.windowEnd),
    state: occurrence.state,
    doneOn: optionalDate(occurrence.doneOn),
    declinedOn: optionalDate(occurrence.declinedOn),
    resolvedBy: occurrence.resolvedBy,
    postponedFrom: wasPostponed(occurrence)
      ? formatCalendarDate(occurrence.dueOn)
      : null,
    onAnyDay: isOneTimeOfAPeriod(occurrence),
    startTime: optionalTime(occurrence.snapshot.startMinute),
    endTime: optionalTime(occurrence.snapshot.endMinute),
    targetKm: occurrence.snapshot.targetKm,
    goal: goalProgress(occurrence),
    routineId: plan.link?.kind === "routine" ? plan.link.id : null,
    actions: [...limits.actions],
    doneWithin: spanResponse(limits.doneWithin),
    postponeWithin: spanResponse(limits.postponeWithin),
  };
}

export function toPeriodResponse(view: PeriodView): PlanPeriodResponse {
  const { period } = view;
  return {
    planId: period.plan.id,
    category: period.plan.category,
    title: period.title,
    from: formatCalendarDate(period.from),
    to: formatCalendarDate(period.to),
    unit: period.unit,
    target: period.target,
    amount: period.amount,
    percent:
      period.target === 0
        ? 0
        : Math.floor((period.amount / period.target) * WHOLE),
    declined: period.declined,
    missed: period.missed,
    standing: period.standing,
    reachedOn: optionalDate(period.reachedOn),
    toActOn: view.toActOn === null ? null : toOccurrenceResponse(view.toActOn),
  };
}

export function toPreviewResponse(preview: PlanPreview): PlanPreviewResponse {
  return {
    dates: preview.dates.map(formatCalendarDate),
    periods: preview.periods.map((period) => ({
      from: formatCalendarDate(period.from),
      to: formatCalendarDate(period.to),
      amount: period.amount,
    })),
  };
}

function recentResponse(occurrence: PlanOccurrence): PlanRecentOccurrence {
  return {
    dueOn: formatCalendarDate(occurrence.dueOn),
    shownOn: formatCalendarDate(shownOn(occurrence)),
    state: occurrence.state,
    postponed: wasPostponed(occurrence),
  };
}

function planFields(plan: Plan) {
  return {
    category: plan.category,
    name: plan.name,
    link: plan.link,
    rhythm: toRhythmResponse(plan.rhythm),
    targetKm: plan.targetKm,
  };
}

export function toPlanResponse(summary: PlanSummary): PlanResponse {
  const { plan } = summary;
  return {
    id: plan.id,
    ...planFields(plan),
    linkName: summary.linkName,
    status: statusOf(plan),
    activeFrom: formatCalendarDate(plan.activeFrom),
    pausedOn: optionalDate(plan.pausedOn),
    archivedOn: optionalDate(plan.archivedOn),
    next: summary.next === null ? null : toOccurrenceResponse(summary.next),
    period: summary.period === null ? null : toPeriodResponse(summary.period),
    streak: summary.streak,
    recent: summary.recent.map(recentResponse),
  };
}

export function toPlansResponse(view: PlansView): PlansResponse {
  return {
    today: formatCalendarDate(view.today),
    plans: view.plans.map(toPlanResponse),
  };
}

export function toPresetsResponse(
  presets: readonly PlanPreset[],
): PlanPresetsResponse {
  return {
    presets: presets.map((preset) => ({
      key: preset.key,
      category: preset.category,
      name: preset.name,
      link: preset.link,
      rhythm: toRhythmResponse(preset.rhythm),
      targetKm: preset.targetKm,
    })),
  };
}

export function toPlanDayResponse(view: PlanDayView): PlanDayResponse {
  return {
    date: formatCalendarDate(view.date),
    today: formatCalendarDate(view.today),
    hasPlans: view.hasPlans,
    items: view.items.map(toOccurrenceResponse),
    periods: view.periods.map(toPeriodResponse),
    next: view.next === null ? null : toOccurrenceResponse(view.next),
  };
}

export function toStatisticsResponse(
  view: PlanStatisticsView,
): PlanStatisticsResponse {
  const { overall } = view;
  return {
    today: formatCalendarDate(view.today),
    weeks: view.weeks,
    from: formatCalendarDate(view.span.from),
    to: formatCalendarDate(view.span.to),
    overall: {
      counts: overall.counts,
      rates: overall.rates,
      bestStreak: overall.bestStreak,
      bestWeekday: bestWeekday(overall.weekdays)?.weekday ?? null,
      weekdays: [...overall.weekdays],
      weeks: overall.weeks.map((week) => ({
        weekStart: formatCalendarDate(week.weekStart),
        done: week.done,
        declined: week.declined,
        missed: week.missed,
        postponed: week.postponed,
      })),
    },
    plans: view.plans.map(({ plan, linkName, figures }) => ({
      id: plan.id,
      category: plan.category,
      name: plan.name,
      linkName,
      status: statusOf(plan),
      rhythm: toRhythmResponse(plan.rhythm),
      counts: figures.counts,
      rates: figures.rates,
      streak: figures.streak,
      periods: figures.periods.map((period) => ({
        periodStart: formatCalendarDate(period.periodStart),
        periodEnd: formatCalendarDate(period.periodEnd),
        amount: period.amount,
        target: period.target,
        state: period.state,
      })),
    })),
  };
}
