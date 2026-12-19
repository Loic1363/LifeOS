import { goalsSchema, type GarminDay } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  emptyGarminDay,
  garminNight,
  garminRun,
} from "../../../test/fake-garmin-api";
import { addDays } from "../../data";
import { runSummary, runTexts, runTimes } from "./day-log-texts";
import {
  garminHistoryRange,
  garminKpis,
  restingHeartRateKpi,
  sleepScoreKpi,
  stepsKpi,
  withGarminKpis,
} from "./garmin-kpis";
import { runningBar } from "./week-recap";
import { englishWording } from "../../style";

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

    expect(sleepScoreKpi({ days, selectedDay: DAY }, englishWording)).toEqual({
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

    expect(stepsKpi({ days, selectedDay: DAY }, englishWording)).toEqual({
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

    expect("so far today").toBe("so far today");
    expect(
      stepsKpi({ days, selectedDay: DAY, today: DAY }, englishWording),
    ).toEqual({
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
      stepsKpi(
        { days, selectedDay: DAY, today: addDays(DAY, 1) },
        englishWording,
      ),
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

    expect(sleepScoreKpi(sources, englishWording).comparison).toBe(
      "vs 7-day average",
    );
    expect(sleepScoreKpi(sources, englishWording).delta?.label).toBe("6");
    expect(restingHeartRateKpi(sources, englishWording).comparison).toBe(
      "vs last month",
    );
    expect(restingHeartRateKpi(sources, englishWording).delta).toEqual({
      direction: "positive",
      trend: "down",
      label: "2",
    });
  });

  it("compares the resting heart rate with last month, lower being better", () => {
    const days = history((offset) => ({
      restingHeartRate: offset === 0 ? 52 : 54,
    }));

    expect(
      restingHeartRateKpi({ days, selectedDay: DAY }, englishWording),
    ).toEqual({
      label: "Resting heart rate",
      value: "52",
      unit: "bpm",
      delta: { direction: "positive", trend: "down", label: "2" },
      comparison: "vs last month",
    });
  });

  it("says when the day has no Garmin value and waits while loading", () => {
    const days = history(() => ({}));

    expect(sleepScoreKpi({ days, selectedDay: DAY }, englishWording)).toEqual({
      label: "Sleep score",
      value: "–",
      placeholder: "No data",
    });
    expect(
      stepsKpi({ days: undefined, selectedDay: DAY }, englishWording),
    ).toEqual({
      label: "Steps",
      value: "–",
    });
  });

  it("shows the figure without a delta when nothing came before", () => {
    const days = history((offset) =>
      offset === 0 ? { sleep: garminNight({ score: 80 }) } : {},
    );

    expect(
      sleepScoreKpi({ days, selectedDay: DAY }, englishWording).comparison,
    ).toBe("No earlier nights");
  });

  it("puts the three Garmin cards after the weight and marks their areas", () => {
    const garmin = garminKpis(
      { days: undefined, selectedDay: DAY },
      englishWording,
    );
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

describe("the run of a day", () => {
  it("is nothing without a run", () => {
    expect(runTexts([], englishWording)).toBeNull();
  });

  it("gives the distance and the pace, then the start and the end", () => {
    expect(
      runTexts(
        [
          garminRun(1, DAY, 10_000, {
            startLocal: `${DAY}T09:00:00`,
            durationSeconds: 3260,
          }),
        ],
        englishWording,
      ),
    ).toEqual({ value: "10 km · 5:26 /km", detail: "09:00 to 09:54" });
  });

  it("covers several runs, from the first start to the last end", () => {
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

    expect(runTexts(runs, englishWording)).toEqual({
      value: "8 km · 5:00 /km",
      detail: "07:10 to 18:45",
    });
    expect(runTimes(runs, englishWording)).toBe("07:10 to 18:45");
  });

  it("gives only the start of a run without a duration, and wraps an end past midnight", () => {
    expect(
      runTimes(
        [
          garminRun(1, DAY, 850, {
            startLocal: `${DAY}T09:00:00`,
            durationSeconds: null,
          }),
        ],
        englishWording,
      ),
    ).toBe("from 09:00");
    expect(
      runTimes(
        [
          garminRun(1, DAY, 5000, {
            startLocal: `${DAY}T23:50:00`,
            durationSeconds: 1800,
          }),
        ],
        englishWording,
      ),
    ).toBe("23:50 to 00:20");
    expect(runTimes([], englishWording)).toBeUndefined();
  });

  it("sums several runs and derives the pace from the timed ones", () => {
    expect(
      runSummary(
        [
          garminRun(1, DAY, 5000, { durationSeconds: 1500 }),
          garminRun(2, DAY, 3000, { durationSeconds: 900 }),
        ],
        englishWording,
      ),
    ).toBe("8 km · 5:00 /km");
    expect(
      runSummary(
        [garminRun(3, DAY, 850, { durationSeconds: null })],
        englishWording,
      ),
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
    const bar = runningBar(
      week,
      goalsSchema.parse({ weeklyRunningKm: 20 }),
      "this week",
      englishWording,
    );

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

    expect(
      runningBar({ ...week, runs: 1 }, goals, "this week", englishWording)
        .detail,
    ).toBe("1 run");
    expect(
      runningBar({ ...week, runs: 2 }, goals, "this week", englishWording)
        .detail,
    ).toBe("2 runs");
    expect(
      runningBar(
        { ...week, distanceM: 0, runs: 0 },
        goals,
        "this week",
        englishWording,
      ),
    ).toMatchObject({
      value: "0",
      valueRest: "of 20 km",
      detail: "No run yet",
    });
  });

  it("goes past the goal without another word, and shows the distance alone without a goal", () => {
    expect(
      runningBar(
        { ...week, distanceM: 21_000, runs: 4 },
        goalsSchema.parse({ weeklyRunningKm: 20 }),
        "this week",
        englishWording,
      ),
    ).toMatchObject({ value: "21", valueRest: "of 20 km", detail: "4 runs" });
    expect(
      runningBar(week, goalsSchema.parse({}), "this week", englishWording),
    ).toEqual({
      label: "Running this week",
      value: "18.4 km",
      fraction: null,
      detail: "3 runs",
    });
    expect(
      runningBar(undefined, goalsSchema.parse({}), "this week", englishWording)
        .value,
    ).toBe("–");
  });
});
