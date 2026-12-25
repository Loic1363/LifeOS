import {
  LOG_DAY_MINUTE_MAX,
  SOCIAL_COMPARED_DAYS,
  SOCIAL_LEAST_COMPARED_NIGHTS,
  SOCIAL_QUIET_DAYS,
  SOCIAL_RANGES_DAYS,
  SOCIAL_RECENT_DAYS,
  SOCIAL_WEEKLY_GOAL_MAX,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { ENTRY_DAY_START_MINUTE } from "../domain/calendar/entry-date.js";
import { MINUTES_PER_DAY } from "../domain/calendar/time-of-day.js";
import { WEEKLY_OUTINGS_MAX } from "../domain/goals/goals.js";
import { PEOPLE_SEEN_WINDOW_DAYS } from "../domain/people/people-seen.js";
import { EVENING_RANGES_DAYS } from "../domain/social/evening-times.js";
import {
  COMPARED_DAYS,
  LEAST_COMPARED_NIGHTS,
} from "../domain/social/outing-day-comparisons.js";
import { QUIET_DAYS } from "../domain/social/people-figures.js";

describe("the Social figures of the contracts and of the domain", () => {
  it("agree on their periods and their least sample", () => {
    expect(SOCIAL_RECENT_DAYS).toBe(PEOPLE_SEEN_WINDOW_DAYS);
    expect(SOCIAL_COMPARED_DAYS).toBe(COMPARED_DAYS);
    expect(SOCIAL_RANGES_DAYS).toBe(EVENING_RANGES_DAYS);
    expect(SOCIAL_QUIET_DAYS).toBe(QUIET_DAYS);
    expect(SOCIAL_LEAST_COMPARED_NIGHTS).toBe(LEAST_COMPARED_NIGHTS);
    expect(SOCIAL_WEEKLY_GOAL_MAX).toBe(WEEKLY_OUTINGS_MAX);
  });

  it("leave room for the latest end of a log day", () => {
    const latestStart = MINUTES_PER_DAY + ENTRY_DAY_START_MINUTE - 1;

    expect(LOG_DAY_MINUTE_MAX).toBeGreaterThanOrEqual(
      latestStart + MINUTES_PER_DAY,
    );
  });
});
