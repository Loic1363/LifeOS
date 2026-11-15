import { describe, expect, it } from "vitest";
import { garminFixture } from "../../../test/fake-garmin.js";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import {
  activityNeedsDetail,
  instantOfGmtText,
  toActivity,
  toDailySummary,
  toSleep,
  wallTimeOf,
  withActivityDetail,
} from "./garmin-mapping.js";
import { type JsonObject, asObject, objectsOf } from "./json-reader.js";

const dailyItems = objectsOf(
  asObject(garminFixture("daily-summaries"))?.["data"],
);
const sleepItems = objectsOf(garminFixture("sleep-summaries"));
const activityItems = objectsOf(garminFixture("activities-page"));
const detail = asObject(garminFixture("activity-detail")) ?? {};

function item(items: readonly JsonObject[], index: number): JsonObject {
  const found = items[index];
  if (found === undefined) {
    throw new Error(`No fixture item ${String(index)}`);
  }
  return found;
}

describe("toDailySummary", () => {
  it("reads every stored field of a full day", () => {
    const summary = toDailySummary(item(dailyItems, 0));

    expect(summary).toMatchObject({
      garminUuid: "00000000-0000-4000-8000-000000000109",
      steps: 9842,
      restingHeartRate: 52,
      minHeartRate: 47,
      maxHeartRate: 163,
      averageStress: 28,
      bodyBatteryHighest: 88,
      bodyBatteryLowest: 21,
      activeKcal: 612,
      moderateIntensityMinutes: 24,
      vigorousIntensityMinutes: 31,
    });
    expect(summary === null ? null : formatCalendarDate(summary.date)).toBe(
      "2026-11-09",
    );
    expect(summary?.rawPayload).toBe(item(dailyItems, 0));
  });

  it("turns missing and null fields into nulls", () => {
    expect(toDailySummary(item(dailyItems, 1))).toMatchObject({
      steps: 6120,
      restingHeartRate: null,
      minHeartRate: null,
      maxHeartRate: 140,
      averageStress: null,
      bodyBatteryHighest: null,
      activeKcal: null,
      garminUuid: "00000000-0000-4000-8000-000000000110",
    });
  });

  it("drops values out of range and keeps unknown fields in the payload", () => {
    const summary = toDailySummary(item(dailyItems, 2));

    expect(summary).toMatchObject({
      averageStress: null,
      bodyBatteryHighest: null,
      bodyBatteryLowest: 15,
      garminUuid: null,
    });
    expect(summary?.rawPayload["futureField"]).toEqual({ nested: [1, 2, 3] });
  });

  it("skips an item without a calendar date", () => {
    expect(toDailySummary(item(dailyItems, 3))).toBeNull();
  });
});

describe("toSleep", () => {
  it("skips placeholder rows", () => {
    expect(toSleep(item(sleepItems, 0))).toBeNull();
  });

  it("reads the score, the stages and both kinds of timestamps", () => {
    const sleep = toSleep(item(sleepItems, 1));

    expect(sleep).toMatchObject({
      garminSleepId: 7001,
      score: 78,
      totalSeconds: 25920,
      deepSeconds: 5400,
      lightSeconds: 14400,
      remSeconds: 6120,
      awakeSeconds: 600,
      startLocal: "2026-11-09T23:40:00",
      endLocal: "2026-11-10T07:25:00",
    });
    expect(sleep?.startUtc?.toISOString()).toBe("2026-11-09T22:40:00.000Z");
    expect(sleep?.endUtc?.toISOString()).toBe("2026-11-10T06:25:00.000Z");
  });

  it("keeps a night whose score is missing", () => {
    expect(toSleep(item(sleepItems, 2))).toMatchObject({
      score: null,
      deepSeconds: null,
      lightSeconds: null,
      totalSeconds: 25500,
    });
  });

  it("drops a score above 100 and a negative stage", () => {
    const sleep = toSleep(item(sleepItems, 3));

    expect(sleep).toMatchObject({ score: null, remSeconds: null });
    expect(sleep?.rawPayload["newSleepField"]).toBe("kept");
  });
});

describe("toActivity", () => {
  it("reads a run from the search list", () => {
    const run = toActivity(item(activityItems, 0));

    expect(run).toMatchObject({
      activityId: 900001,
      typeKey: "running",
      name: "Invented morning run",
      startLocal: "2026-11-09T07:30:00",
      distanceM: 8200.4,
      durationSeconds: 2640.5,
      movingDurationSeconds: 2611,
      averageSpeedMps: 3.105,
      averageHeartRate: 148,
      maxHeartRate: 171,
      calories: 612,
      elevationGainM: 42,
    });
    expect(run?.startUtc.toISOString()).toBe("2026-11-09T06:30:00.000Z");
  });

  it("tolerates nulls and drops a negative elevation", () => {
    expect(toActivity(item(activityItems, 1))).toMatchObject({
      typeKey: "trail_running",
      movingDurationSeconds: null,
      averageHeartRate: null,
      maxHeartRate: null,
      elevationGainM: null,
      calories: null,
    });
  });

  it("needs the detail when the start time is missing", () => {
    expect(activityNeedsDetail(item(activityItems, 0))).toBe(false);
    expect(activityNeedsDetail(item(activityItems, 3))).toBe(true);
    expect(activityNeedsDetail(item(activityItems, 4))).toBe(false);
    expect(toActivity(item(activityItems, 3))).toBeNull();
    expect(toActivity(item(activityItems, 4))).toBeNull();
  });

  it("completes a search item with its detail", () => {
    const completed = withActivityDetail(item(activityItems, 3), detail);
    const run = toActivity(completed);

    expect(run).toMatchObject({
      activityId: 900004,
      activityUuid: "00000000-0000-4000-8000-000000900004",
      name: "Invented detailed run",
      typeKey: "running",
      startLocal: "2026-11-11T18:00:00",
      distanceM: 5000,
      durationSeconds: 1650,
      averageHeartRate: 152,
    });
    expect(run?.startUtc.toISOString()).toBe("2026-11-11T17:00:00.000Z");
    expect(run?.rawPayload["activityDetail"]).toBe(detail);
  });
});

describe("time texts", () => {
  it("reads Garmin's space-separated and ISO texts", () => {
    expect(wallTimeOf("2026-11-09 07:30:00")).toBe("2026-11-09T07:30:00");
    expect(wallTimeOf("2026-11-11T18:00:00.0")).toBe("2026-11-11T18:00:00");
    expect(wallTimeOf("not a time")).toBeNull();
    expect(instantOfGmtText("2026-11-09 06:30:00")?.toISOString()).toBe(
      "2026-11-09T06:30:00.000Z",
    );
  });
});
