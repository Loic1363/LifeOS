import {
  PLAN_CATEGORIES as CONTRACT_PLAN_CATEGORIES,
  PLAN_DAY_OF_MONTH_MAX,
  PLAN_DAY_OF_MONTH_MIN,
  PLAN_GOAL_AMOUNT_MAX,
  PLAN_GOAL_PERIODS,
  PLAN_GOAL_UNITS,
  PLAN_GOAL_UNITS_BY_CATEGORY,
  PLAN_INTERVAL_DAYS_MAX,
  PLAN_INTERVAL_DAYS_MIN,
  PLAN_INTERVAL_UNITS,
  PLAN_KILOMETRE_STEP,
  PLAN_LINK_KINDS as CONTRACT_PLAN_LINK_KINDS,
  PLAN_LINK_KIND_BY_CATEGORY,
  PLAN_MONTHLY_TOLERANCE_DAYS_MAX,
  PLAN_NAME_MAX_LENGTH as CONTRACT_PLAN_NAME_MAX_LENGTH,
  PLAN_NAME_MIN_LENGTH as CONTRACT_PLAN_NAME_MIN_LENGTH,
  PLAN_OCCURRENCE_ACTIONS,
  PLAN_OCCURRENCE_STATES,
  PLAN_RESOLVERS,
  PLAN_RHYTHM_KINDS,
  PLAN_STATISTICS_WEEKS,
  PLAN_STATISTICS_WEEKS_DEFAULT,
  PLAN_STATUSES as CONTRACT_PLAN_STATUSES,
  PLAN_TARGET_KM_MAX,
  PLAN_WEEKDAY_MAX,
  PLAN_WEEKDAY_MIN,
  RESET_CATEGORIES as CONTRACT_RESET_CATEGORIES,
  planPresetsResponseSchema,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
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
} from "../domain/plans/plan.js";
import { PLAN_PRESETS } from "../domain/plans/plan-presets.js";
import {
  DAY_OF_MONTH_MAX,
  DAY_OF_MONTH_MIN,
  GOAL_AMOUNT_MAX,
  GOAL_PERIODS,
  GOAL_UNITS,
  GOAL_UNITS_BY_CATEGORY,
  INTERVAL_DAYS_MAX,
  INTERVAL_DAYS_MIN,
  INTERVAL_UNITS,
  KILOMETRE_STEP,
  MONTHLY_TOLERANCE_DAYS_MAX,
  PLAN_CATEGORIES,
  RHYTHM_KINDS,
  WEEKDAY_MAX,
  WEEKDAY_MIN,
} from "../domain/plans/plan-rhythm.js";
import {
  STATISTICS_WEEKS,
  STATISTICS_WEEKS_DEFAULT,
} from "../domain/plans/plan-statistics.js";
import { toPresetsResponse } from "./plans/plans-response.js";

describe("the contracts and the domain of the plans", () => {
  it("know the same categories, shapes, units and links", () => {
    expect(CONTRACT_PLAN_CATEGORIES).toEqual(PLAN_CATEGORIES);
    expect(PLAN_RHYTHM_KINDS).toEqual(RHYTHM_KINDS);
    expect(PLAN_INTERVAL_UNITS).toEqual(INTERVAL_UNITS);
    expect(PLAN_GOAL_PERIODS).toEqual(GOAL_PERIODS);
    expect(PLAN_GOAL_UNITS).toEqual(GOAL_UNITS);
    expect(PLAN_GOAL_UNITS_BY_CATEGORY).toEqual(GOAL_UNITS_BY_CATEGORY);
    expect(CONTRACT_PLAN_LINK_KINDS).toEqual(PLAN_LINK_KINDS);
    expect(PLAN_LINK_KIND_BY_CATEGORY).toEqual(LINK_KIND_BY_CATEGORY);
  });

  it("know the same states, actions and statuses", () => {
    expect(PLAN_OCCURRENCE_STATES).toEqual(OCCURRENCE_STATES);
    expect(PLAN_RESOLVERS).toEqual(RESOLVERS);
    expect(PLAN_OCCURRENCE_ACTIONS).toEqual(OCCURRENCE_ACTION_KINDS);
    expect(CONTRACT_PLAN_STATUSES).toEqual(PLAN_STATUSES);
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
    expect([PLAN_INTERVAL_DAYS_MIN, PLAN_INTERVAL_DAYS_MAX]).toEqual([
      INTERVAL_DAYS_MIN,
      INTERVAL_DAYS_MAX,
    ]);
    expect([PLAN_DAY_OF_MONTH_MIN, PLAN_DAY_OF_MONTH_MAX]).toEqual([
      DAY_OF_MONTH_MIN,
      DAY_OF_MONTH_MAX,
    ]);
    expect(PLAN_MONTHLY_TOLERANCE_DAYS_MAX).toBe(MONTHLY_TOLERANCE_DAYS_MAX);
    expect(PLAN_GOAL_AMOUNT_MAX).toBe(GOAL_AMOUNT_MAX);
    expect(PLAN_TARGET_KM_MAX).toBe(TARGET_KM_MAX);
    expect(PLAN_KILOMETRE_STEP).toBe(KILOMETRE_STEP);
  });

  it("offer the same statistics spans", () => {
    expect(PLAN_STATISTICS_WEEKS).toEqual(STATISTICS_WEEKS);
    expect(PLAN_STATISTICS_WEEKS_DEFAULT).toBe(STATISTICS_WEEKS_DEFAULT);
  });

  it("answer presets that the contract accepts", () => {
    const response = toPresetsResponse(PLAN_PRESETS);

    expect(planPresetsResponseSchema.parse(response)).toEqual(response);
  });

  it("reset the same categories, plans history included", () => {
    expect(CONTRACT_RESET_CATEGORIES).toEqual(RESET_CATEGORIES);
    expect(RESET_CATEGORIES).toContain("plans");
  });
});
