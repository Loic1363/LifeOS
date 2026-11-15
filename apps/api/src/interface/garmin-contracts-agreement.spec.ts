import {
  GARMIN_ACTIVITY_RANGE_MAX_DAYS as CONTRACT_GARMIN_ACTIVITY_RANGE_MAX_DAYS,
  GARMIN_DAY_RANGE_MAX_DAYS as CONTRACT_GARMIN_DAY_RANGE_MAX_DAYS,
  GARMIN_HISTORY_START as CONTRACT_GARMIN_HISTORY_START,
  GARMIN_RESYNC_OVERLAP_DAYS,
  GARMIN_SYNC_ERROR_CODES as CONTRACT_GARMIN_SYNC_ERROR_CODES,
  GARMIN_SYNC_OUTCOMES as CONTRACT_GARMIN_SYNC_OUTCOMES,
  GARMIN_SYNC_TRIGGERS as CONTRACT_GARMIN_SYNC_TRIGGERS,
  RUNNING_WEEK_RANGE_MAX_WEEKS as CONTRACT_RUNNING_WEEK_RANGE_MAX_WEEKS,
  RUN_TYPE_KEYS as CONTRACT_RUN_TYPE_KEYS,
  SLEEP_SCORE_MAX as CONTRACT_SLEEP_SCORE_MAX,
  SLEEP_SCORE_MIN as CONTRACT_SLEEP_SCORE_MIN,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { GARMIN_ACTIVITY_RANGE_MAX_DAYS } from "../application/garmin/list-garmin-activities.js";
import { GARMIN_DAY_RANGE_MAX_DAYS } from "../application/garmin/list-garmin-days.js";
import { RUNNING_WEEK_RANGE_MAX_WEEKS } from "../application/garmin/list-running-weeks.js";
import { formatCalendarDate } from "../domain/calendar/calendar-date.js";
import {
  SLEEP_SCORE_MAX,
  SLEEP_SCORE_MIN,
} from "../domain/garmin/garmin-bounds.js";
import {
  GARMIN_SYNC_ERROR_CODES,
  GARMIN_SYNC_OUTCOMES,
  GARMIN_SYNC_TRIGGERS,
} from "../domain/garmin/garmin-sync.js";
import { RUN_TYPE_KEYS } from "../domain/garmin/runs.js";
import {
  GARMIN_HISTORY_START,
  RESYNC_OVERLAP_DAYS,
} from "../domain/garmin/sync-range.js";

describe("the Garmin rules of the contracts and of the API", () => {
  it("agree on the history start and the re-read overlap", () => {
    expect(CONTRACT_GARMIN_HISTORY_START).toBe(
      formatCalendarDate(GARMIN_HISTORY_START),
    );
    expect(GARMIN_RESYNC_OVERLAP_DAYS).toBe(RESYNC_OVERLAP_DAYS);
  });

  it("agree on the sync triggers, outcomes and error codes", () => {
    expect(CONTRACT_GARMIN_SYNC_TRIGGERS).toEqual(GARMIN_SYNC_TRIGGERS);
    expect(CONTRACT_GARMIN_SYNC_OUTCOMES).toEqual(GARMIN_SYNC_OUTCOMES);
    expect(CONTRACT_GARMIN_SYNC_ERROR_CODES).toEqual(GARMIN_SYNC_ERROR_CODES);
  });

  it("agree on runs and the sleep score", () => {
    expect(CONTRACT_RUN_TYPE_KEYS).toEqual(RUN_TYPE_KEYS);
    expect(CONTRACT_SLEEP_SCORE_MIN).toBe(SLEEP_SCORE_MIN);
    expect(CONTRACT_SLEEP_SCORE_MAX).toBe(SLEEP_SCORE_MAX);
  });

  it("agree on the longest ranges", () => {
    expect(CONTRACT_GARMIN_DAY_RANGE_MAX_DAYS).toBe(GARMIN_DAY_RANGE_MAX_DAYS);
    expect(CONTRACT_GARMIN_ACTIVITY_RANGE_MAX_DAYS).toBe(
      GARMIN_ACTIVITY_RANGE_MAX_DAYS,
    );
    expect(CONTRACT_RUNNING_WEEK_RANGE_MAX_WEEKS).toBe(
      RUNNING_WEEK_RANGE_MAX_WEEKS,
    );
  });
});
