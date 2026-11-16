import { goalsSchema, type GarminDay } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { dayResponse } from "../../../test/fake-api";
import {
  emptyGarminDay,
  garminNight,
  garminRun,
} from "../../../test/fake-garmin-api";
import { addDays } from "../../data";
import {
  dayTiles,
  LOWEST_AND_HIGHEST,
  NO_GARMIN_DATA,
  runSummary,
  runTimes,
} from "./day-tiles";
import {
  garminHistoryRange,
  garminKpis,
  NO_GARMIN_VALUE,
  restingHeartRateKpi,
  sleepScoreKpi,
  SO_FAR_TODAY,
  stepsKpi,
  withGarminKpis,
} from "./garmin-kpis";
import { runningBar } from "./week-recap";

const DAY = "2026-11-13";

function history(
  valueOf: (offset: number) => Partial<GarminDay>,
  days = 31,
): readonly GarminDay[] {
  return Array.from({ length: days }, (_, index) => {
    const offset = index - (days - 1);
    const date = addDays(DAY, offset);
    return { ...emptyGarminDay(date), ...valueOf(offset), date };
  });
}

describe("the Garmin KPIs", () => {
  it("compares the sleep score with the average of the 7 nights before", () => {
    const days = history((offset) => ({
      sleep: garminNight({ score: offset === 0 ? 78 : 72 }),
    }));

    expect(sleepScoreKpi({ days, selectedDay: DAY })).toEqual({
      label: "Sleep score",
      value: "78",
      delta: { direction: "positive", trend: "up", label: "6" },
      comparison: "vs 7-day average",
    });
  });

  it("compares the steps with the daily average of last week, in percent", () => {
    const days = history((offset) => ({
      steps: offset === 0 ? 9842 : 8787,
    }));

    expect(stepsKpi({ days, selectedDay: DAY })).toEqual({
      label: "Steps",
      value: "9,842",
      delta: { direction: "positive", trend: "up", label: "12 %" },
      comparison: "vs last week",
    });
  });

  it("does not compare the steps of the current day, which are still adding up", () => {
    const days = history((offset) => ({
      steps: offset === 0 ? 3120 : 8787,
    }));

    expect(SO_FAR_TODAY).toBe("so far today");
    expect(stepsKpi({ days, selectedDay: DAY, today: DAY })).toEqual({
      label: "Steps",
      value: "3,120",
      comparison: "so far today",
    });
  });

  it("keeps the normal comparison of the steps on a past day", () => {
    const days = history((offset) => ({
      steps: offset === 0 ? 9842 : 8787,
    }));

    expect(
      stepsKpi({ days, selectedDay: DAY, today: addDays(DAY, 1) }),
    ).toEqual({
      label: "Steps",
      value: "9,842",
      delta: { direction: "positive", trend: "up", label: "12 %" },
      comparison: "vs last week",
    });
  });

  it("still compares the sleep score and the resting heart rate on the current day", () => {
    const days = history((offset) => ({
      restingHeartRate: offset === 0 ? 52 : 54,
      sleep: garminNight({ score: offset === 0 ? 78 : 72 }),
    }));
    const sources = { days, selectedDay: DAY, today: DAY };

    expect(sleepScoreKpi(sources).comparison).toBe("vs 7-day average");
    expect(sleepScoreKpi(sources).delta?.label).toBe("6");
    expect(restingHeartRateKpi(sources).comparison).toBe("vs last month");
    expect(restingHeartRateKpi(sources).delta).toEqual({
      direction: "positive",
      trend: "down",
      label: "2",
    });
  });

  it("compares the resting heart rate with last month, lower being better", () => {
    const days = history((offset) => ({
      restingHeartRate: offset === 0 ? 52 : 54,
    }));

    expect(restingHeartRateKpi({ days, selectedDay: DAY })).toEqual({
      label: "Resting heart rate",
      value: "52",
      unit: "bpm",
      delta: { direction: "positive", trend: "down", label: "2" },
      comparison: "vs last month",
    });
  });

  it("says when the day has no Garmin value and waits while loading", () => {
    const days = history(() => ({}));

    expect(sleepScoreKpi({ days, selectedDay: DAY })).toEqual({
      label: "Sleep score",
      value: "–",
      placeholder: NO_GARMIN_VALUE,
    });
    expect(stepsKpi({ days: undefined, selectedDay: DAY })).toEqual({
      label: "Steps",
      value: "–",
    });
  });

  it("shows the figure without a delta when nothing came before", () => {
    const days = history((offset) =>
      offset === 0 ? { sleep: garminNight({ score: 80 }) } : {},
    );

    expect(sleepScoreKpi({ days, selectedDay: DAY }).comparison).toBe(
      "No earlier nights",
    );
  });

  it("puts the three Garmin cards after the weight and marks their areas", () => {
    const garmin = garminKpis({ days: undefined, selectedDay: DAY });
    const manual = [
      { label: "Weight", value: "–" },
      { label: "Alcohol this week", value: "–" },
    ];

    expect(
      withGarminKpis(manual, garmin).map((card) => [card.label, card.marker]),
    ).toEqual([
      ["Weight", undefined],
      ["Sleep score", "sleep"],
      ["Steps", "activity"],
      ["Resting heart rate", "heart"],
      ["Alcohol this week", undefined],
    ]);
    expect(garminHistoryRange(DAY)).toEqual({ from: "2026-10-14", to: DAY });
  });
});

describe("the Garmin day tiles", () => {
  const garminTiles = (records: Parameters<typeof dayTiles>[1]) =>
    dayTiles(dayResponse(DAY), records)
      .slice(1, 4)
      .map((tile) => [tile.title, tile.value, tile.detail, tile.empty]);

  it("show the night with its bed and wake times, the run with its start and end, and the lowest and highest heart rate", () => {
    expect(
      garminTiles({
        day: {
          ...emptyGarminDay(DAY),
          steps: 9842,
          restingHeartRate: 58,
          minHeartRate: 52,
          maxHeartRate: 176,
          sleep: garminNight({
            score: 69,
            totalSeconds: 6 * 3600 + 11 * 60,
            startLocal: `${DAY}T01:30:00`,
            endLocal: `${DAY}T07:51:00`,
          }),
        },
        runs: [
          garminRun(1, DAY, 10_000, {
            startLocal: `${DAY}T09:00:00`,
            durationSeconds: 3260,
          }),
        ],
      }),
    ).toEqual([
      ["Sleep", "6 h 11 min", "01:30 to 07:51", undefined],
      ["Run", "10 km · 5:26 /km", "09:00 to 09:54", undefined],
      ["Heart", "52 to 176 bpm", LOWEST_AND_HIGHEST, undefined],
    ]);
  });

  it("show the steps when there was no run, and say when there is no data", () => {
    expect(
      garminTiles({
        day: { ...emptyGarminDay(DAY), steps: 4210 },
        runs: [],
      }),
    ).toEqual([
      ["Sleep", undefined, undefined, NO_GARMIN_DATA],
      ["Activity", "4,210 steps", undefined, undefined],
      ["Heart", undefined, undefined, NO_GARMIN_DATA],
    ]);
  });

  it("show a night without its times, and the resting heart rate without a lowest and a highest", () => {
    expect(
      garminTiles({
        day: {
          ...emptyGarminDay(DAY),
          restingHeartRate: 52,
          sleep: garminNight({ totalSeconds: 7 * 3600 + 12 * 60 }),
        },
        runs: undefined,
      }),
    ).toEqual([
      ["Sleep", "7 h 12 min", undefined, undefined],
      ["Activity", undefined, undefined, NO_GARMIN_DATA],
      ["Heart", "Resting 52 bpm", undefined, undefined],
    ]);
  });

  it("name several runs by their number, from the first start to the last end", () => {
    const runs = [
      garminRun(2, DAY, 3000, {
        startLocal: `${DAY}T18:30:00`,
        durationSeconds: 900,
      }),
      garminRun(1, DAY, 5000, {
        startLocal: `${DAY}T07:10:00`,
        durationSeconds: 1500,
      }),
    ];

    expect(garminTiles({ day: undefined, runs })[1]).toEqual([
      "2 runs",
      "8 km · 5:00 /km",
      "07:10 to 18:45",
      undefined,
    ]);
    expect(runTimes(runs)).toBe("07:10 to 18:45");
  });

  it("give only the start of a run without a duration, and wrap an end past midnight", () => {
    expect(
      runTimes([
        garminRun(1, DAY, 850, {
          startLocal: `${DAY}T09:00:00`,
          durationSeconds: null,
        }),
      ]),
    ).toBe("from 09:00");
    expect(
      runTimes([
        garminRun(1, DAY, 5000, {
          startLocal: `${DAY}T23:50:00`,
          durationSeconds: 1800,
        }),
      ]),
    ).toBe("23:50 to 00:20");
    expect(runTimes([])).toBeUndefined();
  });

  it("sum several runs and derive the pace from the timed ones", () => {
    expect(
      runSummary([
        garminRun(1, DAY, 5000, { durationSeconds: 1500 }),
        garminRun(2, DAY, 3000, { durationSeconds: 900 }),
      ]),
    ).toBe("8 km · 5:00 /km");
    expect(
      runSummary([garminRun(3, DAY, 850, { durationSeconds: null })]),
    ).toBe("850 m");
  });
});

describe("runningBar", () => {
  const week = {
    isoWeek: "2026-W46",
    from: "2026-11-09",
    to: "2026-11-15",
    distanceM: 18_400,
    runs: 3,
  };

  it("measures the week against the weekly running goal", () => {
    const bar = runningBar(week, goalsSchema.parse({ weeklyRunningKm: 20 }));

    expect(bar).toEqual({
      label: "Running this week",
      value: "18.4",
      valueRest: "of 20 km",
      fraction: 18.4 / 20,
      detail: "3 runs",
    });
  });

  it("counts the runs under the bar, in the singular for one run", () => {
    const goals = goalsSchema.parse({ weeklyRunningKm: 20 });

    expect(runningBar({ ...week, runs: 1 }, goals).detail).toBe("1 run");
    expect(runningBar({ ...week, runs: 2 }, goals).detail).toBe("2 runs");
    expect(runningBar({ ...week, distanceM: 0, runs: 0 }, goals)).toMatchObject(
      { value: "0", valueRest: "of 20 km", detail: "No run yet" },
    );
  });

  it("goes past the goal without another word, and shows the distance alone without a goal", () => {
    expect(
      runningBar(
        { ...week, distanceM: 21_000, runs: 4 },
        goalsSchema.parse({ weeklyRunningKm: 20 }),
      ),
    ).toMatchObject({ value: "21", valueRest: "of 20 km", detail: "4 runs" });
    expect(runningBar(week, goalsSchema.parse({}))).toEqual({
      label: "Running this week",
      value: "18.4 km",
      fraction: null,
      detail: "3 runs",
    });
    expect(runningBar(undefined, goalsSchema.parse({})).value).toBe("–");
  });
});
