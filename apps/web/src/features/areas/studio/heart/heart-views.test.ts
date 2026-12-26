import type { GarminDay } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  GARMIN_TODAY,
  emptyGarminDays,
  filledGarminDays,
} from "../../../../../test/garmin-tab-fixtures";
import { addDays } from "../../../../data";
import { englishWording, wordingOf } from "../../../../style";
import {
  afterRunOf,
  batteryCounterOf,
  batteryFiguresOf,
  batteryMatrixOf,
  batteryRangesOf,
  morningGroupsOf,
} from "./body-battery-view";
import { heartTabSummaryOf } from "./heart-tab-summaries";
import {
  HEART_TABS,
  addressedHeartTab,
  heartTabOf,
  type HeartTabData,
} from "./heart-tabs";
import {
  restingBandsOf,
  restingCounterOf,
  restingFiguresOf,
  restingKeyOf,
  restingLineOf,
  restingMatrixOf,
  restingTrendOf,
  restingWeeksOf,
} from "./resting-view";
import {
  stressCounterOf,
  stressFiguresOf,
  stressMatrixOf,
  stressStacksOf,
  weekdayStressOf,
} from "./stress-view";

const DAYS = filledGarminDays();
const YESTERDAY = addDays(GARMIN_TODAY, -1);

const dataOf = (days: readonly GarminDay[] = DAYS): HeartTabData => ({
  today: GARMIN_TODAY,
  days,
});

const EMPTY = dataOf(emptyGarminDays());

const each = (
  days: readonly GarminDay[],
  change: (day: GarminDay, index: number) => Partial<GarminDay>,
): readonly GarminDay[] =>
  days.map((day, index) => ({ ...day, ...change(day, index) }));

describe("the Heart tabs", () => {
  it("opens Resting first and gives the two others their address", () => {
    expect(HEART_TABS).toEqual(["resting", "stress", "body-battery"]);
    expect(heartTabOf(null)).toBe("resting");
    expect(heartTabOf("body-battery")).toBe("body-battery");
    expect(addressedHeartTab("resting")).toBeNull();
    expect(addressedHeartTab("stress")).toBe("stress");
  });

  it("gives each tab a value, a short unit and its small chart", () => {
    const days = each(DAYS, (day) =>
      day.date === YESTERDAY
        ? { averageStress: 31, bodyBatteryLowest: 21 }
        : day.date === GARMIN_TODAY
          ? { restingHeartRate: 52, bodyBatteryHighest: 84 }
          : {},
    );
    const data = dataOf(days);

    expect(heartTabSummaryOf("resting", data, englishWording)).toMatchObject({
      value: "52",
      unit: "bpm",
    });
    expect(heartTabSummaryOf("stress", data, englishWording)).toMatchObject({
      value: "31",
      unit: "yesterday",
    });
    const battery = heartTabSummaryOf("body-battery", data, englishWording);
    expect(battery).toMatchObject({ value: "84", unit: "low 21 yesterday" });
    expect(battery.bars.every(({ low }) => low !== undefined)).toBe(true);
    expect(
      heartTabSummaryOf("resting", data, englishWording).floor,
    ).toBeLessThan(50);
  });

  it("shows dashes without data", () => {
    for (const tab of HEART_TABS) {
      expect(heartTabSummaryOf(tab, EMPTY, englishWording).value).toBe("–");
    }
  });
});

describe("the Resting tab", () => {
  it("compares the latest value with the 30 days before it, lower being better", () => {
    const days = each(DAYS, (day) => ({
      restingHeartRate: day.date === GARMIN_TODAY ? 51 : 54,
    }));
    expect(restingCounterOf(dataOf(days), englishWording)).toEqual({
      value: "51",
      toned: { lead: "\u22123", tone: "better", rest: "vs 30-day average" },
      line: null,
    });
    const higher = each(DAYS, (day) => ({
      restingHeartRate: day.date === GARMIN_TODAY ? 57 : 54,
    }));
    expect(
      restingCounterOf(dataOf(higher), englishWording).toned,
    ).toMatchObject({
      lead: "+3",
      tone: "worse",
    });
  });

  it("takes the latest recorded day when today has no value, and names it", () => {
    const days = each(DAYS, (day) =>
      day.date === GARMIN_TODAY ? { restingHeartRate: null } : {},
    );
    expect(restingCounterOf(dataOf(days), englishWording).line).toBe(
      "On Fri 25 Dec",
    );
    expect(restingCounterOf(EMPTY, englishWording)).toEqual({
      value: "–",
      toned: null,
      line: "No resting heart rate recorded",
    });
  });

  it("draws 90 days, a missing day as a gap, months under the line", () => {
    const line = restingLineOf(
      dataOf(
        each(DAYS, (day) =>
          day.date === "2026-12-01" ? { restingHeartRate: null } : {},
        ),
      ),
      englishWording,
    );
    expect(line.points).toHaveLength(90);
    expect(line.points.find(({ key }) => key === "2026-12-01")).toMatchObject({
      value: null,
      label: "Dec",
    });
    expect(line.points[0]?.label).toBeUndefined();
    expect(line.scale.low).toBeLessThanOrEqual(50);
    expect(restingLineOf(EMPTY, englishWording).empty).toBe(true);
  });

  it("gives the trend against the first 30 of the 90 days, lower being better", () => {
    const days = each(DAYS, (day) => ({
      restingHeartRate: day.date <= addDays(GARMIN_TODAY, -60) ? 58 : 54,
    }));
    expect(restingTrendOf(dataOf(days))).toBe(-4);
    const [, lowest, trend] = restingFiguresOf(dataOf(days), englishWording);
    expect(lowest).toMatchObject({ value: "54", unit: "bpm" });
    expect(trend).toMatchObject({ value: "\u22124", tone: "better" });
    expect(restingTrendOf(EMPTY)).toBeNull();
    expect(
      restingFiguresOf(EMPTY, englishWording).map(({ value }) => value),
    ).toEqual(["–", "–", "–"]);
  });

  it("levels the matrix by the quarters of the latest 90 days, lower brighter", () => {
    const data = dataOf();
    const bands = restingBandsOf(data);
    const matrix = restingMatrixOf(data, englishWording);
    const lowest = matrix.days.find(
      ({ key }) =>
        key === DAYS.find((day) => day.restingHeartRate === 50)?.date,
    );

    expect(bands).toEqual([52, 54, 56]);
    expect(lowest?.mark).toBe("area-four");
    expect(matrix.legend.entries.map(({ label }) => label)).toEqual([
      "52 or less",
      "53 to 54",
      "55 to 56",
      "Above 56",
      "No resting heart rate",
    ]);
  });

  it("keeps a readable key with few values", () => {
    const onlyOne = each(emptyGarminDays(), (day) =>
      day.date === GARMIN_TODAY ? { restingHeartRate: 52 } : {},
    );
    const data = dataOf(onlyOne);

    expect(restingBandsOf(data)).toEqual([52, 52, 52]);
    expect(
      restingKeyOf(restingBandsOf(data), englishWording).map(
        ({ label }) => label,
      ),
    ).toEqual(["52 or less", "Above 52"]);
    expect(restingMatrixOf(data, englishWording).days.at(-1)?.mark).toBe(
      "area-four",
    );
    expect(restingKeyOf(null, englishWording)).toEqual([]);
  });

  it("averages 8 weeks, the current week the brightest", () => {
    const weeks = restingWeeksOf(dataOf(), englishWording);

    expect(weeks.bars).toHaveLength(8);
    expect(weeks.bars.at(-1)).toMatchObject({
      mark: "area-four",
      strong: true,
    });
    expect(
      weeks.bars.slice(0, -1).every(({ mark }) => mark === "area-two"),
    ).toBe(true);
    expect(restingWeeksOf(EMPTY, englishWording).empty).toBe(true);
  });
});

describe("the Stress tab", () => {
  it("shows yesterday and leaves today out", () => {
    const days = each(DAYS, (day) => ({
      averageStress:
        day.date === GARMIN_TODAY ? 99 : day.date === YESTERDAY ? 31 : 40,
    }));
    const data = dataOf(days);
    const counter = stressCounterOf(data, englishWording);

    expect(counter).toMatchObject({
      value: "31",
      levelIndex: 1,
      line: null,
      toned: {
        before: "Low",
        lead: "below",
        tone: "better",
        rest: "your 30-day average",
      },
    });
    expect(stressFiguresOf(data, englishWording)[0]).toMatchObject({
      value: "40",
    });
    const matrix = stressMatrixOf(data, englishWording);
    expect(matrix.days.at(-1)).toMatchObject({
      key: GARMIN_TODAY,
      mark: "zero",
      valueText: "Counted once the day is over",
    });
    expect(matrix.days.at(-2)).toMatchObject({
      key: YESTERDAY,
      mark: "area-three",
    });
    expect(
      stressStacksOf(data, englishWording)
        .stacks.at(-1)
        ?.counts.reduce((sum, count) => sum + count, 0),
    ).toBe(5);
    expect(
      heartTabSummaryOf("stress", data, englishWording).bars.at(-1)?.key,
    ).toBe(YESTERDAY);
  });

  it("is above the average as a neutral worse value", () => {
    const days = each(DAYS, (day) => ({
      averageStress: day.date === YESTERDAY ? 60 : 30,
    }));
    expect(stressCounterOf(dataOf(days), englishWording)).toMatchObject({
      levelIndex: 2,
      toned: { before: "Medium", lead: "above", tone: "worse" },
    });
  });

  it("counts the days of each level week by week over 12 weeks, the current week in progress", () => {
    const stacks = stressStacksOf(dataOf(), englishWording);

    expect(stacks.stacks).toHaveLength(12);
    expect(stacks.stacks.at(-1)?.progress).toBe(true);
    expect(stacks.stacks.slice(0, -1).every(({ progress }) => !progress)).toBe(
      true,
    );
    expect(
      stacks.stacks[0]?.counts.reduce((sum, count) => sum + count, 0),
    ).toBe(7);
    expect(stressStacksOf(EMPTY, englishWording).empty).toBe(true);
  });

  it("counts calm days and the highest day over the 30 days up to yesterday", () => {
    const days = each(DAYS, (day, index) => ({
      averageStress: day.date === GARMIN_TODAY ? 10 : index % 2 === 0 ? 20 : 70,
    }));
    const [, calm, highest] = stressFiguresOf(dataOf(days), englishWording);

    expect(calm).toMatchObject({ value: "15", unit: "of 30" });
    expect(highest).toMatchObject({ value: "70" });
  });

  it("levels the matrix at 25, 35 and 48, calmer brighter", () => {
    const values = [20, 30, 40, 60];
    const days = each(DAYS, (day) => {
      const back = Math.round(
        (Date.parse(YESTERDAY) - Date.parse(day.date)) / 86_400_000,
      );
      return back >= 0 && back < 4
        ? { averageStress: values[3 - back] ?? null }
        : {};
    });
    const matrix = stressMatrixOf(dataOf(days), englishWording);

    expect(matrix.days.slice(-5, -1).map(({ mark }) => mark)).toEqual([
      "area-four",
      "area-three",
      "area-two",
      "area-one",
    ]);
  });

  it("compares weekdays and weekends, the calmer the brightest", () => {
    const days = each(DAYS, (day) => {
      const weekday = new Date(`${day.date}T12:00:00`).getDay();
      return { averageStress: weekday === 0 || weekday === 6 ? 20 : 40 };
    });
    const pair = weekdayStressOf(dataOf(days), englishWording);

    expect(pair.bars.map(({ valueLabel, mark }) => [valueLabel, mark])).toEqual(
      [
        ["40", "area-two"],
        ["20", "area-four"],
      ],
    );
    expect(weekdayStressOf(EMPTY, englishWording)).toMatchObject({
      empty: true,
      summary: "No stress in these 12 weeks",
    });
  });
});

describe("the Body Battery tab", () => {
  it("shows today's high with its bar and yesterday's range", () => {
    const days = each(DAYS, (day) =>
      day.date === GARMIN_TODAY
        ? { bodyBatteryHighest: 84 }
        : day.date === YESTERDAY
          ? { bodyBatteryHighest: 88, bodyBatteryLowest: 21 }
          : {},
    );
    expect(batteryCounterOf(dataOf(days), englishWording)).toEqual({
      value: "84",
      share: 0.84,
      reading: "Today's high, 84 of 100",
      line: "Yesterday from 88 down to 21",
    });
    expect(batteryCounterOf(EMPTY, englishWording)).toMatchObject({
      value: "–",
      share: null,
      line: "No Body Battery yesterday",
    });
  });

  it("draws 30 days from low to high, highs of 90 or more the brightest", () => {
    const days = each(DAYS, (day) =>
      day.date === GARMIN_TODAY
        ? { bodyBatteryHighest: 92, bodyBatteryLowest: 30 }
        : { bodyBatteryHighest: 80 },
    );
    const ranges = batteryRangesOf(dataOf(days), englishWording);

    expect(ranges.columns).toHaveLength(30);
    expect(ranges.columns.at(-1)).toMatchObject({
      low: 30,
      high: 92,
      mark: "area-four",
      valueText: "Low 30 · high 92",
    });
    expect(ranges.columns[0]?.mark).toBe("area-two");
    expect(batteryRangesOf(EMPTY, englishWording).empty).toBe(true);
  });

  it("averages highs and lows before today and counts fully charged days", () => {
    const days = each(DAYS, (day) => ({
      bodyBatteryHighest: day.date === GARMIN_TODAY ? 95 : 80,
      bodyBatteryLowest: 20,
    }));
    expect(
      batteryFiguresOf(dataOf(days), englishWording).map(({ value }) => value),
    ).toEqual(["80", "20", "1"]);
  });

  it("levels the matrix of the high at 72, 82 and 92", () => {
    const values = [70, 75, 85, 95];
    const days = each(DAYS, (day) => {
      const back = Math.round(
        (Date.parse(GARMIN_TODAY) - Date.parse(day.date)) / 86_400_000,
      );
      return back < 4 ? { bodyBatteryHighest: values[3 - back] ?? null } : {};
    });
    expect(
      batteryMatrixOf(dataOf(days), englishWording)
        .days.slice(-4)
        .map(({ mark }) => mark),
    ).toEqual(["area-one", "area-two", "area-three", "area-four"]);
  });

  it("compares the mornings after a run with the others over 90 days", () => {
    const days = each(DAYS, (_, index) => ({
      bodyBatteryHighest: index % 3 === 1 ? 70 : 85,
    }));
    const groups = morningGroupsOf(dataOf(days));
    const pair = afterRunOf(dataOf(days), englishWording);

    expect(groups.afterRun.every((high) => high === 70)).toBe(true);
    expect(groups.afterRun.length + groups.other.length).toBe(90);
    expect(pair.bars.map(({ valueLabel, mark }) => [valueLabel, mark])).toEqual(
      [
        ["70", "area-two"],
        ["85", "area-four"],
      ],
    );
    expect(pair.summary).toBe(
      "On average a high of 70 after a run and 85 on other mornings.",
    );
  });

  it("waits for 5 mornings in each group", () => {
    const fewRuns = each(DAYS, (day, index) => ({
      running:
        index === DAYS.length - 3 || index === DAYS.length - 10
          ? { distanceM: 5000, runs: 1 }
          : { distanceM: 0, runs: 0 },
    }));
    expect(afterRunOf(dataOf(fewRuns), englishWording)).toEqual({
      bars: [],
      summary: "Not enough mornings yet",
      empty: true,
    });
    expect(afterRunOf(EMPTY, englishWording).empty).toBe(true);
  });

  it("leaves a morning out when the day before is missing", () => {
    const days = DAYS.filter((day) => day.date !== YESTERDAY);
    const groups = morningGroupsOf(dataOf(days));

    expect(groups.afterRun.length + groups.other.length).toBe(88);
  });

  it("speaks French", () => {
    const french = wordingOf("fr");
    expect(batteryCounterOf(dataOf(), french).reading).toMatch(
      /^Maximum du jour/,
    );
    expect(stressCounterOf(dataOf(), french).reading).toMatch(/^Niveau /);
    expect(
      afterRunOf(dataOf(each(DAYS, () => ({}))), french).bars[0]?.label,
    ).toBe("Matin après une course");
  });
});
