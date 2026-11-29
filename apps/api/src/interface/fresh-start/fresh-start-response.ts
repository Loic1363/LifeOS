import {
  type FreshStartReset,
  type FreshStartResponse,
  freshStartResetSchema,
  freshStartResponseSchema,
} from "@lifeos/contracts";
import type {
  FreshStartOverview,
  ResetWithUndo,
} from "../../application/fresh-start/get-fresh-start.js";
import {
  type CalendarDate,
  formatCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { weightValue } from "../precision/response-precision.js";

function optionalDate(date: CalendarDate | null): string | null {
  return date === null ? null : formatCalendarDate(date);
}

export function toFreshStartReset(last: ResetWithUndo): FreshStartReset {
  const { reset, undo } = last;
  return freshStartResetSchema.parse({
    performedAt: reset.performedAt.toISOString(),
    startDate: formatCalendarDate(reset.startDate),
    categories: [...reset.categories],
    backup: {
      name: reset.backup.name,
      createdAt: reset.backup.createdAt.toISOString(),
    },
    todayWeightKg: weightValue(reset.todayWeightKg),
    estimatedDays: reset.estimatedDays,
    undo: {
      state: undo.state,
      until: undo.until.toISOString(),
      reason: undo.reason,
    },
  });
}

export function toFreshStartResponse(
  overview: FreshStartOverview,
): FreshStartResponse {
  const starts = overview.categoryStarts;
  return freshStartResponseSchema.parse({
    today: formatCalendarDate(overview.today),
    available: overview.available,
    unavailableReason: overview.unavailableReason,
    trackingStartDate: optionalDate(overview.trackingStartDate),
    categoryStarts: {
      drinks: optionalDate(starts.drinks),
      outings: optionalDate(starts.outings),
      gym: optionalDate(starts.gym),
      daily: optionalDate(starts.daily),
      milestones: optionalDate(starts.milestones),
      plans: optionalDate(starts.plans),
    },
    lastWeight:
      overview.lastWeight === null
        ? null
        : {
            date: formatCalendarDate(overview.lastWeight.date),
            weightKg: weightValue(overview.lastWeight.weightKg),
          },
    todayWeightKg:
      overview.todayWeightKg === null
        ? null
        : weightValue(overview.todayWeightKg),
    missingWeightDays: overview.missingWeightDays,
    lastReset:
      overview.lastReset === null
        ? null
        : toFreshStartReset(overview.lastReset),
    scoreBuildUp: overview.scoreBuildUp,
  });
}
