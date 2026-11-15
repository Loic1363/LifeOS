import { goalsSchema, type GarminDay } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  emptyGarminDay,
  garminNight,
  garminRun,
} from "../../../test/fake-garmin-api";
import { addDays } from "../../data";
import { activityView, RECENT_RUNS, runRecord } from "./activity-view";
import { heartView } from "./heart-view";
import { sleepView } from "./sleep-view";

const TODAY = "2026-11-13";

function daysWith(
  count: number,
  valueOf: (offset: number) => Partial<GarminDay>,
): readonly GarminDay[] {
  return Array.from({ length: count }, (_, index) => {
    const offset = index - (count - 1);
    const date = addDays(TODAY, offset);
    return { ...emptyGarminDay(date), ...valueOf(offset), date };
  });
}

describe("sleepView", () => {
  it("averages the scores of the last 7 and 30 nights", () => {
    const view = sleepView(
      daysWith(30, (offset) => ({
        sleep: garminNight({ score: offset >= -6 ? 80 : 60 }),
      })),
    );

    expect(view.hasData).toBe(true);
    expect(view.averages.map((card) => [card.label, card.value])).toEqual([
      ["Average score · 7 nights", "80"],
      ["Average score · 30 nights", "65"],
    ]);
    expect(view.scores).toHaveLength(30);
    expect(view.scores.at(-1)?.valueText).toBe("80");
  });

  it("stacks every night by stage, deep at the bottom", () => {
    const view = sleepView(
      daysWith(2, () => ({
        sleep: garminNight({
          totalSeconds: 25_920,
          deepSeconds: 5400,
          remSeconds: 6120,
          lightSeconds: 14_400,
          awakeSeconds: 600,
        }),
      })),
    );

    const night = view.stages.at(-1);
    expect(night?.segments?.map((segment) => segment.key)).toEqual([
      "deep",
      "rem",
      "light",
      "awake",
    ]);
    expect(night?.value).toBeCloseTo(26_520 / 3600);
    expect(night?.valueText).toBe(
      "7 h 12 min · deep 1 h 30 min, REM 1 h 42 min, light 4 h, awake 10 min",
    );
  });

  it("has no data when no night was recorded", () => {
    expect(sleepView(daysWith(30, () => ({}))).hasData).toBe(false);
  });
});

describe("activityView", () => {
  const weeks = [
    {
      isoWeek: "2026-W45",
      from: "2026-11-02",
      to: "2026-11-08",
      distanceM: 21_000,
      runs: 3,
    },
    {
      isoWeek: "2026-W46",
      from: "2026-11-09",
      to: "2026-11-15",
      distanceM: 8200,
      runs: 1,
    },
  ];

  it("draws the weekly running distance under the goal line", () => {
    const view = activityView({
      days: daysWith(30, () => ({ steps: 9000 })),
      weeks,
      runs: [],
      goals: goalsSchema.parse({ weeklyRunningKm: 20 }),
    });

    expect(view.runningLimit).toEqual({ value: 20_000, label: "Goal 20 km" });
    expect(view.running.map((bar) => bar.valueText)).toEqual([
      "21 km · 3 runs",
      "8.2 km · 1 run",
    ]);
    expect(view.runningSummary).toContain("1 of these weeks reached it");
    expect(view.steps.at(-1)?.valueText).toBe("9,000 steps");
  });

  it("lists the most recent runs first, ten at most", () => {
    const runs = Array.from({ length: 12 }, (_, index) =>
      garminRun(index + 1, addDays(TODAY, -index), 5000),
    );

    const view = activityView({
      days: [],
      weeks,
      runs,
      goals: undefined,
    });

    expect(view.recentRuns).toHaveLength(RECENT_RUNS);
    expect(view.recentRuns[0]?.key).toBe("1");
    expect(view.runningLimit).toBeUndefined();
  });

  it("writes a run as date, distance, duration, pace and heart rate", () => {
    expect(
      runRecord(
        garminRun(7, TODAY, 8200, {
          durationSeconds: 2640,
          paceSecondsPerKm: 322,
          averageHeartRate: 148,
        }),
      ),
    ).toEqual({
      key: "7",
      lead: "Fri 13 Nov",
      title: "8.2 km · 44 min",
      detail: "5:22 /km · 148 bpm",
    });
  });
});

describe("heartView", () => {
  it("draws 90 days of resting heart rate and 30 days of stress and Body Battery", () => {
    const view = heartView(
      daysWith(90, (offset) => ({
        restingHeartRate: offset === -10 ? null : 52,
        averageStress: 31,
        bodyBatteryLowest: 18,
        bodyBatteryHighest: 86,
      })),
    );

    expect(view.resting[0]?.points).toHaveLength(89);
    expect(view.restingDomain?.from).toEqual(new Date(2026, 7, 16));
    expect(view.stress).toHaveLength(30);
    expect(view.bodyBattery.at(-1)).toMatchObject({
      value: 86,
      low: 18,
      valueText: "18–86",
    });
  });

  it("has no data without any heart value", () => {
    expect(heartView(daysWith(90, () => ({}))).hasData).toBe(false);
  });
});
