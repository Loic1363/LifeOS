import {
  PLAN_CATEGORIES as CONTRACT_PLAN_CATEGORIES,
  PLAN_EVERY_WEEKS_MIN,
  PLAN_FIXED_DAYS_EVERY_WEEKS_MAX,
  PLAN_FREQUENCY_EVERY_WEEKS_MAX,
  PLAN_GOAL_AMOUNT_MAX,
  PLAN_GOAL_PERIODS,
  PLAN_GOAL_UNITS,
  PLAN_GOAL_UNITS_BY_CATEGORY,
  PLAN_KILOMETRE_STEP,
  PLAN_LINK_KINDS as CONTRACT_PLAN_LINK_KINDS,
  PLAN_LINK_KIND_BY_CATEGORY,
  PLAN_NAME_MAX_LENGTH as CONTRACT_PLAN_NAME_MAX_LENGTH,
  PLAN_NAME_MIN_LENGTH as CONTRACT_PLAN_NAME_MIN_LENGTH,
  PLAN_NEXT_DATES_SHOWN,
  PLAN_OCCURRENCE_ACTIONS,
  PLAN_OCCURRENCE_STATES,
  PLAN_PERIOD_STANDINGS,
  PLAN_RESOLVERS,
  PLAN_RHYTHM_KINDS,
  PLAN_STATISTICS_WEEKS,
  PLAN_STATISTICS_WEEKS_DEFAULT,
  PLAN_STATUSES as CONTRACT_PLAN_STATUSES,
  PLAN_TARGET_KM_MAX,
  PLAN_WEEKDAY_MAX,
  PLAN_WEEKDAY_MIN,
  PLAN_WEEKS_COUNTED_IN_A_MONTH,
  RESET_CATEGORIES as CONTRACT_RESET_CATEGORIES,
  planInputSchema,
  planPresetsResponseSchema,
  planPreviewInputSchema,
  planPreviewResponseSchema,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { NEXT_DATES_SHOWN } from "../application/plans/manage-plans.js";
import { unsafeCalendarDate } from "../domain/calendar/calendar-date.js";
import { RESET_CATEGORIES } from "../domain/fresh-start/reset-categories.js";
import { OCCURRENCE_ACTION_KINDS } from "../domain/plans/occurrence-actions.js";
import { OCCURRENCE_STATES, RESOLVERS } from "../domain/plans/occurrence.js";
import {
  LINK_KIND_BY_CATEGORY,
  PLAN_LINK_KINDS,
  PLAN_NAME_MAX_LENGTH,
  PLAN_NAME_MIN_LENGTH,
  PLAN_STATUSES,
  TARGET_KM_MAX,
  createPlanDetails,
} from "../domain/plans/plan.js";
import type { PeriodStanding } from "../domain/plans/plan-periods.js";
import { PLAN_PRESETS } from "../domain/plans/plan-presets.js";
import {
  EVERY_WEEKS_MIN,
  FIXED_DAYS_EVERY_WEEKS_MAX,
  FREQUENCY_EVERY_WEEKS_MAX,
  GOAL_AMOUNT_MAX,
  GOAL_PERIODS,
  GOAL_UNITS,
  GOAL_UNITS_BY_CATEGORY,
  KILOMETRE_STEP,
  PLAN_CATEGORIES,
  RHYTHM_KINDS,
  type RhythmDraft,
  WEEKDAY_MAX,
  WEEKDAY_MIN,
  WEEKS_COUNTED_IN_A_MONTH,
  createRhythm,
} from "../domain/plans/plan-rhythm.js";
import {
  STATISTICS_WEEKS,
  STATISTICS_WEEKS_DEFAULT,
} from "../domain/plans/plan-statistics.js";
import {
  toPresetsResponse,
  toPreviewResponse,
} from "./plans/plans-response.js";

const DOMAIN_PERIOD_STANDINGS: Readonly<Record<PeriodStanding, true>> = {
  open: true,
  done: true,
  declined: true,
  missed: true,
};

describe("the contracts and the domain of the plans", () => {
  it("know the same categories, shapes, units and links", () => {
    expect(CONTRACT_PLAN_CATEGORIES).toEqual(PLAN_CATEGORIES);
    expect(PLAN_RHYTHM_KINDS).toEqual(RHYTHM_KINDS);
    expect(PLAN_RHYTHM_KINDS).toEqual(["weekdays", "frequency"]);
    expect(PLAN_GOAL_PERIODS).toEqual(GOAL_PERIODS);
    expect(PLAN_GOAL_UNITS).toEqual(GOAL_UNITS);
    expect(PLAN_GOAL_UNITS_BY_CATEGORY).toEqual(GOAL_UNITS_BY_CATEGORY);
    expect(CONTRACT_PLAN_LINK_KINDS).toEqual(PLAN_LINK_KINDS);
    expect(PLAN_LINK_KIND_BY_CATEGORY).toEqual(LINK_KIND_BY_CATEGORY);
  });

  it("know the category other, counted in times and without a link", () => {
    expect(CONTRACT_PLAN_CATEGORIES).toContain("other");
    expect(PLAN_GOAL_UNITS_BY_CATEGORY.other).toEqual(["times"]);
    expect(PLAN_LINK_KIND_BY_CATEGORY.other).toBeNull();
  });

  it("offer the unit runs to no category, though both still know it", () => {
    expect(PLAN_GOAL_UNITS).toContain("runs");
    expect(Object.values(PLAN_GOAL_UNITS_BY_CATEGORY).flat()).not.toContain(
      "runs",
    );
    expect(
      createRhythm(
        {
          kind: "frequency",
          period: "week",
          everyWeeks: 1,
          unit: "runs",
          amount: 2,
        },
        "running",
      ).ok,
    ).toBe(false);
  });

  it("know the same states, actions, statuses and standings of a period", () => {
    expect(PLAN_OCCURRENCE_STATES).toEqual(OCCURRENCE_STATES);
    expect(PLAN_RESOLVERS).toEqual(RESOLVERS);
    expect(PLAN_OCCURRENCE_ACTIONS).toEqual(OCCURRENCE_ACTION_KINDS);
    expect(CONTRACT_PLAN_STATUSES).toEqual(PLAN_STATUSES);
    expect(PLAN_PERIOD_STANDINGS).toEqual(Object.keys(DOMAIN_PERIOD_STANDINGS));
  });

  it("keep the same bounds", () => {
    expect([
      CONTRACT_PLAN_NAME_MIN_LENGTH,
      CONTRACT_PLAN_NAME_MAX_LENGTH,
    ]).toEqual([PLAN_NAME_MIN_LENGTH, PLAN_NAME_MAX_LENGTH]);
    expect([PLAN_WEEKDAY_MIN, PLAN_WEEKDAY_MAX]).toEqual([
      WEEKDAY_MIN,
      WEEKDAY_MAX,
    ]);
    expect(PLAN_EVERY_WEEKS_MIN).toBe(EVERY_WEEKS_MIN);
    expect(PLAN_FIXED_DAYS_EVERY_WEEKS_MAX).toBe(FIXED_DAYS_EVERY_WEEKS_MAX);
    expect(PLAN_FREQUENCY_EVERY_WEEKS_MAX).toBe(FREQUENCY_EVERY_WEEKS_MAX);
    expect(PLAN_WEEKS_COUNTED_IN_A_MONTH).toBe(WEEKS_COUNTED_IN_A_MONTH);
    expect(PLAN_GOAL_AMOUNT_MAX).toBe(GOAL_AMOUNT_MAX);
    expect(PLAN_TARGET_KM_MAX).toBe(TARGET_KM_MAX);
    expect(PLAN_KILOMETRE_STEP).toBe(KILOMETRE_STEP);
  });

  it("show the same number of next dates in a preview", () => {
    expect(PLAN_NEXT_DATES_SHOWN).toBe(NEXT_DATES_SHOWN);
  });

  it("offer the same statistics spans", () => {
    expect(PLAN_STATISTICS_WEEKS).toEqual(STATISTICS_WEEKS);
    expect(PLAN_STATISTICS_WEEKS_DEFAULT).toBe(STATISTICS_WEEKS_DEFAULT);
  });

  it("fill what a rhythm leaves out with what the domain takes as every week, without hour and without end", () => {
    const fixedDays = planInputSchema.parse({
      category: "home",
      name: "Water the plants",
      rhythm: { kind: "weekdays", weekdays: [2] },
    });
    const frequency = planPreviewInputSchema.parse({
      category: "other",
      name: "Stretching",
      rhythm: { kind: "frequency", period: "week", unit: "times", amount: 3 },
    });

    expect(fixedDays.rhythm).toEqual({
      kind: "weekdays",
      weekdays: [2],
      everyWeeks: EVERY_WEEKS_MIN,
      startTime: null,
      endTime: null,
      endsOn: null,
    });
    expect(frequency.rhythm).toMatchObject({ everyWeeks: EVERY_WEEKS_MIN });
    expect(frequency.planId).toBeNull();
    expect(createPlanDetails(fixedDays).ok).toBe(true);
    expect(createPlanDetails(frequency).ok).toBe(true);
  });

  it("refuse the same counts of weeks", () => {
    const fixedDays = (everyWeeks: number): RhythmDraft => ({
      kind: "weekdays",
      weekdays: [2],
      everyWeeks,
      startTime: null,
      endTime: null,
      endsOn: null,
    });
    const frequency = (everyWeeks: number): RhythmDraft => ({
      kind: "frequency",
      period: "week",
      everyWeeks,
      unit: "times",
      amount: 1,
    });
    const accepted = (rhythm: RhythmDraft): boolean =>
      planInputSchema.safeParse({ category: "home", name: "Tidy", rhythm })
        .success;
    const cases: readonly (readonly [RhythmDraft, boolean])[] = [
      [fixedDays(FIXED_DAYS_EVERY_WEEKS_MAX), true],
      [fixedDays(FIXED_DAYS_EVERY_WEEKS_MAX + 1), false],
      [fixedDays(EVERY_WEEKS_MIN - 1), false],
      [frequency(FREQUENCY_EVERY_WEEKS_MAX), true],
      [frequency(FREQUENCY_EVERY_WEEKS_MAX + 1), false],
      [frequency(EVERY_WEEKS_MIN - 1), false],
    ];

    for (const [rhythm, expected] of cases) {
      expect(accepted(rhythm)).toBe(expected);
      expect(createRhythm(rhythm, "home").ok).toBe(expected);
    }
  });

  it("answer presets that the contract accepts", () => {
    const response = toPresetsResponse(PLAN_PRESETS);

    expect(planPresetsResponseSchema.parse(response)).toEqual(response);
  });

  it("answer a preview that the contract accepts", () => {
    const response = toPreviewResponse({
      dates: [unsafeCalendarDate(2026, 12, 1), unsafeCalendarDate(2026, 12, 8)],
      periods: [
        {
          from: unsafeCalendarDate(2026, 12, 3),
          to: unsafeCalendarDate(2026, 12, 6),
          amount: 2,
        },
      ],
    });

    expect(response).toEqual({
      dates: ["2026-12-01", "2026-12-08"],
      periods: [{ from: "2026-12-03", to: "2026-12-06", amount: 2 }],
    });
    expect(planPreviewResponseSchema.parse(response)).toEqual(response);
  });

  it("reset the same categories, plans history included", () => {
    expect(CONTRACT_RESET_CATEGORIES).toEqual(RESET_CATEGORIES);
    expect(RESET_CATEGORIES).toContain("plans");
  });
});
