import {
  goalsSchema,
  type RunningWeek,
  type WeekComparison,
  type WeekFigures,
  type WeightPlanResponse,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  weekComparison,
  weekFigures,
  weekProgress,
} from "../../../test/week-fixtures";
import { addDays, addWeeks, isoWeekStart } from "../../data";
import {
  alcoholBar,
  elapsedSpan,
  energyBar,
  journeyBar,
  runningChart,
  RUNNING_CHART_WEEKS,
  weekRecap,
  type WeekRecapSources,
} from "./week-recap";
import { englishWording } from "../../style";

function planWith(
  journey: Partial<WeightPlanResponse["journey"]>,
): WeightPlanResponse {
  return {
    plan: null,
    headline: null,
    points: [],
    status: null,
    corridorToday: null,
    trend: {
      position: null,
      kgPerWeek: null,
      projectedDate: null,
      daysFromTargetDate: null,
      points: [],
    },
    nextThreshold: null,
    journey: {
      startDate: null,
      startWeightKg: null,
      latestDate: null,
      latestWeightKg: null,
      targetWeightKg: null,
      progress: null,
      ...journey,
    },
  };
}

const JOURNEY = planWith({
  startDate: "2025-11-17",
  startWeightKg: 111.5,
  latestDate: "2026-11-12",
  latestWeightKg: 103,
  targetWeightKg: 80,
  progress: 8.5 / 31.5,
});

const THURSDAY: WeekComparison = weekComparison({
  to: "2026-11-12",
  days: 4,
  complete: false,
  current: weekFigures({
    drinks: 4,
    beerMl: 2000,
    alcoholFreeDays: 2,
    alcoholUnits: 8.58,
    alcoholicKcal: 1760,
    drinksKcal: 1900,
    weightChangeKg: -0.6,
    loggedDays: 4,
  }),
  previous: {
    isoWeek: "2026-W45",
    from: "2026-11-02",
    to: "2026-11-05",
    ...weekFigures({
      drinks: 5,
      beerMl: 2500,
      alcoholFreeDays: 1,
      alcoholUnits: 10.68,
      alcoholicKcal: 2080,
      drinksKcal: 2080,
      weightChangeKg: -0.4,
      loggedDays: 3,
    }),
  },
  changes: {
    drinks: -1,
    alcoholUnits: -2.1,
    alcoholUnitsFraction: -2.1 / 10.68,
    alcoholicKcal: -320,
    drinksKcal: -180,
    weightChangeKg: -0.2,
    loggedDays: 1,
  },
});

function recapOf(sources: Partial<WeekRecapSources>) {
  return weekRecap(
    {
      week: undefined,
      plan: undefined,
      goals: undefined,
      ...sources,
    },
    englishWording,
  );
}

function runningWeeksOf(
  ...kilometres: readonly number[]
): readonly RunningWeek[] {
  const first = addWeeks("2026-W46", 1 - kilometres.length);
  return kilometres.map((distanceKm, index) => {
    const isoWeek = addWeeks(first, index);
    const from = isoWeekStart(isoWeek);
    return {
      isoWeek,
      from,
      to: addDays(from, 6),
      distanceM: distanceKm * 1000,
      runs: distanceKm === 0 ? 0 : 2,
    };
  });
}

describe("elapsedSpan", () => {
  it("names the weekdays elapsed, and nothing else", () => {
    expect(elapsedSpan(THURSDAY, englishWording)).toBe("Mon–Thu");
    expect(elapsedSpan(weekComparison(), englishWording)).toBe("Mon–Sun");
    expect(
      elapsedSpan(
        weekComparison({ to: "2026-11-09", days: 1 }),
        englishWording,
      ),
    ).toBe("Mon");
  });
});

describe("journeyBar", () => {
  it("shows the kilograms lost of the total of the plan, and what is left to go", () => {
    expect(journeyBar(JOURNEY, englishWording)).toEqual({
      label: "Weight journey",
      value: "8.5 kg lost",
      valueRest: "of 31.5",
      fraction: 8.5 / 31.5,
      detail: "23 kg to go",
    });
  });

  it("reads as the figures of the specification for 111.5, 101 and 80 kg", () => {
    expect(
      journeyBar(
        planWith({
          startWeightKg: 111.5,
          latestWeightKg: 101,
          targetWeightKg: 80,
        }),
        englishWording,
      ),
    ).toMatchObject({
      value: "10.5 kg lost",
      valueRest: "of 31.5",
      detail: "21 kg to go",
    });
  });

  it("rounds to one decimal", () => {
    expect(
      journeyBar(
        planWith({
          startWeightKg: 111.46,
          latestWeightKg: 101.13,
          targetWeightKg: 80,
        }),
        englishWording,
      ),
    ).toMatchObject({
      value: "10.3 kg lost",
      valueRest: "of 31.5",
      detail: "21.2 kg to go",
    });
  });

  it("says what is missing", () => {
    expect(journeyBar(undefined, englishWording)).toEqual({
      label: "Weight journey",
      value: "–",
      fraction: null,
    });
    expect(
      journeyBar(planWith({ targetWeightKg: 80 }), englishWording).detail,
    ).toBe("No weight logged");
    expect(
      journeyBar(
        planWith({ startWeightKg: 111.5, latestWeightKg: 103 }),
        englishWording,
      ).detail,
    ).toBe("No target weight");
  });

  it("never counts a weight above the start as lost", () => {
    expect(
      journeyBar(
        planWith({
          startWeightKg: 100,
          latestWeightKg: 101.2,
          targetWeightKg: 80,
        }),
        englishWording,
      ),
    ).toMatchObject({
      value: "0 kg lost",
      valueRest: "of 20",
      fraction: 0,
      detail: "20 kg to go",
    });
  });

  it("says when the target is reached, and when the plan starts at its target", () => {
    expect(
      journeyBar(
        planWith({
          startWeightKg: 100,
          latestWeightKg: 79.6,
          targetWeightKg: 80,
        }),
        englishWording,
      ),
    ).toMatchObject({ value: "20.4 kg lost", detail: "Target reached" });
    expect(
      journeyBar(
        planWith({ startWeightKg: 80, latestWeightKg: 80, targetWeightKg: 80 }),
        englishWording,
      ),
    ).toMatchObject({
      value: "0 kg lost",
      valueRest: "of 0",
      fraction: 1,
      detail: "Target reached",
    });
  });

  it("counts kilograms gained for a plan that goes up", () => {
    expect(
      journeyBar(
        planWith({
          startWeightKg: 60,
          latestWeightKg: 62.5,
          targetWeightKg: 68,
        }),
        englishWording,
      ),
    ).toMatchObject({
      value: "2.5 kg gained",
      valueRest: "of 8",
      detail: "5.5 kg to go",
    });
  });
});

describe("alcoholBar", () => {
  type Week = ReturnType<typeof weekProgress>;

  function weekOf(
    current: Partial<WeekFigures>,
    alcohol: Partial<Week["alcohol"]> = {},
    comparison: Partial<WeekComparison> = {},
  ): Week {
    return weekProgress({
      alcohol: {
        ...weekProgress().alcohol,
        limitDrinks: 7,
        alcoholFreeDaysTarget: 5,
        ...alcohol,
      },
      comparison: weekComparison({
        to: "2026-11-12",
        days: 4,
        complete: false,
        current: weekFigures({ loggedDays: 4, ...current }),
        previous: {
          isoWeek: "2026-W45",
          from: "2026-11-02",
          to: "2026-11-05",
          ...weekFigures({ drinks: 3, loggedDays: 4 }),
        },
        ...comparison,
      }),
    });
  }

  it("shows the drinks of the max and the alcohol-free days of the weekly target, nothing else", () => {
    expect(
      alcoholBar(
        weekOf({ drinks: 3, beerMl: 1500, alcoholFreeDays: 4 }),
        undefined,
        englishWording,
      ),
    ).toEqual({
      label: "Alcohol this week",
      value: "3",
      valueRest: "of 7 max",
      valueTone: "default",
      fraction: 3 / 7,
      detail: "4 of 5 alcohol-free days",
    });
  });

  it("counts the alcohol-free days against the weekly target, not the days elapsed", () => {
    const wednesday = weekOf(
      { drinks: 1, alcoholFreeDays: 2, loggedDays: 3 },
      {},
      { to: "2026-11-11", days: 3 },
    );

    expect(alcoholBar(wednesday, undefined, englishWording).detail).toBe(
      "2 of 5 alcohol-free days",
    );
  });

  it("turns the number red above the max and keeps the bar in ink", () => {
    const over = alcoholBar(
      weekOf({ drinks: 8, alcoholFreeDays: 1 }),
      undefined,
      englishWording,
    );

    expect(over).toMatchObject({
      value: "8",
      valueRest: "of 7 max",
      valueTone: "negative",
      detail: "1 of 5 alcohol-free days",
    });
    expect(over.tone).toBeUndefined();
    expect(over.fraction).toBeCloseTo(8 / 7, 9);
  });

  it("stays neutral exactly at the max", () => {
    expect(
      alcoholBar(
        weekOf({ drinks: 7, alcoholFreeDays: 2 }),
        undefined,
        englishWording,
      ),
    ).toMatchObject({ valueTone: "default", fraction: 1 });
  });

  it("carries no badge and no sentence, whatever the week", () => {
    const weeks = [
      weekOf({ drinks: 0, alcoholFreeDays: 4 }),
      weekOf({ drinks: 2, alcoholFreeDays: 5 }),
      weekOf({ drinks: 9, alcoholFreeDays: 1 }),
      weekOf(
        { drinks: 0, alcoholFreeDays: 7, loggedDays: 7 },
        { alcoholFreeWeeksInARow: 3 },
        { to: "2026-11-15", days: 7, complete: true },
      ),
    ];

    for (const week of weeks) {
      const bar = alcoholBar(week, "2026-11-16", englishWording);
      expect(bar.badges).toBeUndefined();
      expect(Object.keys(bar).sort()).toEqual([
        "detail",
        "fraction",
        "label",
        "value",
        "valueRest",
        "valueTone",
      ]);
      expect(bar.detail).toMatch(/^\d of 5 alcohol-free days$/);
    }
  });

  it("handles a max of zero and no max at all", () => {
    expect(
      alcoholBar(
        weekOf({ drinks: 0 }, { limitDrinks: 0 }),
        undefined,
        englishWording,
      ),
    ).toMatchObject({
      value: "0",
      valueRest: "of 0 max",
      fraction: 0,
      valueTone: "default",
    });
    expect(
      alcoholBar(
        weekOf({ drinks: 2 }, { limitDrinks: 0 }),
        undefined,
        englishWording,
      ),
    ).toMatchObject({ fraction: 1, valueTone: "negative" });
    expect(
      alcoholBar(
        weekOf(
          { drinks: 4, beerMl: 2000, alcoholFreeDays: 2 },
          { limitDrinks: null, alcoholFreeDaysTarget: null },
        ),
        undefined,
        englishWording,
      ),
    ).toEqual({
      label: "Alcohol this week",
      value: "4 drinks",
      fraction: null,
      detail: "2 alcohol-free days",
    });
  });

  it("names its week on a past week", () => {
    const week = weekOf({ drinks: 2, alcoholFreeDays: 2 });

    expect(alcoholBar(week, "2026-11-13", englishWording).label).toBe(
      "Alcohol this week",
    );
    expect(alcoholBar(week, "2026-11-20", englishWording).label).toBe(
      "Alcohol in Week 46",
    );
  });

  it("never reads as an allowance", () => {
    for (let drinks = 0; drinks <= 9; drinks += 1) {
      const bar = alcoholBar(
        weekOf({ drinks, alcoholFreeDays: 2 }),
        undefined,
        englishWording,
      );

      expect(JSON.stringify(bar)).not.toMatch(/left/i);
    }
  });

  it("waits for the week", () => {
    expect(alcoholBar(undefined, undefined, englishWording)).toEqual({
      label: "Alcohol this week",
      value: "–",
      fraction: null,
    });
  });
});

describe("energyBar", () => {
  const week = weekProgress({ comparison: THURSDAY });

  it("gives the energy of alcohol alone, and its weight under the bar", () => {
    const bar = energyBar(week, undefined, englishWording);

    expect(week.comparison.current.drinksKcal).toBe(1900);
    expect(bar).toEqual({
      label: "Alcohol energy",
      value: "1,760 kcal",
      fraction: 1760 / 2080,
      detail: "≈ 0.23 kg",
    });
  });

  it("reads as the figures of the specification for 426 kcal", () => {
    const light = weekProgress({
      comparison: {
        ...THURSDAY,
        current: { ...THURSDAY.current, alcoholicKcal: 425.7 },
      },
    });

    expect(energyBar(light, undefined, englishWording)).toMatchObject({
      value: "426 kcal",
      detail: "≈ 0.06 kg",
    });
  });

  it("fills against the same days of last week, and stays empty when they had no drink", () => {
    const more = weekProgress({
      comparison: {
        ...THURSDAY,
        current: { ...THURSDAY.current, alcoholicKcal: 2600 },
      },
    });
    const sober = weekProgress({
      comparison: {
        ...THURSDAY,
        previous: { ...THURSDAY.previous, alcoholicKcal: 0 },
      },
    });

    expect(energyBar(more, undefined, englishWording).fraction).toBeCloseTo(
      1.25,
      9,
    );
    expect(energyBar(more, undefined, englishWording).tone).toBeUndefined();
    expect(energyBar(sober, undefined, englishWording).fraction).toBe(0);
  });

  it("names its week on a past week only", () => {
    expect(energyBar(week, "2026-11-13", englishWording).label).toBe(
      "Alcohol energy",
    );
    expect(energyBar(week, "2026-11-20", englishWording).label).toBe(
      "Alcohol energy in Week 46",
    );
  });

  it("waits for the week", () => {
    expect(energyBar(undefined, undefined, englishWording)).toEqual({
      label: "Alcohol energy",
      value: "–",
      fraction: null,
    });
  });
});

describe("runningChart", () => {
  const weeks = runningWeeksOf(
    0,
    12,
    20,
    8.4,
    0,
    21.5,
    14,
    10,
    0,
    22,
    16,
    18.4,
  );
  const goals = goalsSchema.parse({ weeklyRunningKm: 20 });

  it("draws one bar per ISO week, oldest first, with the weekly goal as limit", () => {
    const chart = runningChart(weeks, goals, englishWording);

    expect(RUNNING_CHART_WEEKS).toBe(12);
    expect(chart.title).toBe("Running · 12 weeks");
    expect(chart.bars).toHaveLength(12);
    expect(chart.bars.map((bar) => bar.label).slice(-3)).toEqual([
      "W44",
      "W45",
      "W46",
    ]);
    expect(chart.bars.at(-1)).toMatchObject({
      key: "2026-W46",
      value: 18_400,
      valueText: "18.4 km · 2 runs",
    });
    expect(chart.limit).toEqual({ value: 20_000, label: "Goal 20 km" });
  });

  it("notes the weekly average and the weeks that reached the goal", () => {
    const chart = runningChart(weeks, goals, englishWording);

    expect(chart.note).toBe(
      "11.9 km a week on average · goal reached in 3 of 12 weeks",
    );
    expect(chart.summary).toBe(
      "Running distance per week over 12 weeks: 11.9 km a week on average · goal reached in 3 of 12 weeks.",
    );
  });

  it("has no limit line and says so without a weekly goal", () => {
    const chart = runningChart(weeks, goalsSchema.parse({}), englishWording);

    expect(chart.limit).toBeUndefined();
    expect(chart.note).toBe("11.9 km a week on average · No weekly goal set");
  });

  it("is empty with a message when no week holds a run, and while loading", () => {
    expect(
      runningChart(runningWeeksOf(0, 0, 0), goals, englishWording),
    ).toEqual({
      title: "Running · 12 weeks",
      summary: "No run in these 3 weeks.",
      bars: [],
      emptyMessage: "No run in these 3 weeks",
    });
    expect(runningChart(undefined, goals, englishWording)).toMatchObject({
      bars: [],
      emptyMessage: "–",
    });
  });
});

describe("weekRecap", () => {
  const week = weekProgress({ comparison: THURSDAY });

  it("waits for the week with four empty bars and an empty chart", () => {
    const recap = recapOf({});
    expect(recap.span).toBeNull();
    expect(recap.bars.map((bar) => [bar.label, bar.value])).toEqual([
      ["Weight journey", "–"],
      ["Running this week", "–"],
      ["Alcohol this week", "–"],
      ["Alcohol energy", "–"],
    ]);
    expect(recap.title).toBe("This week");
    expect(recap.chart.bars).toEqual([]);
  });

  it("has the elapsed range as its only subtitle", () => {
    expect(recapOf({ week }).span).toBe("Mon–Thu");
    expect(recapOf({ week, today: "2026-11-13" }).title).toBe("This week");
  });

  it("names the week everywhere once the current day is in a later week, without a comparison", () => {
    const recap = recapOf({
      week,
      goals: goalsSchema.parse({ weeklyRunningKm: 20 }),
      runningWeeks: runningWeeksOf(12, 20, 18.4),
      today: "2026-11-20",
    });

    expect(recap.title).toBe("Week 46");
    expect(recap.span).toBe("Mon–Thu");
    expect(recap.bars.map((bar) => bar.label)).toEqual([
      "Weight journey",
      "Running in Week 46",
      "Alcohol in Week 46",
      "Alcohol energy in Week 46",
    ]);
  });

  it("shows one main figure and one short line per block, and nothing else", () => {
    const recap = recapOf({
      week: weekProgress({
        alcohol: {
          ...weekProgress().alcohol,
          limitDrinks: 7,
          alcoholFreeDaysTarget: 5,
        },
        comparison: {
          ...THURSDAY,
          current: {
            ...THURSDAY.current,
            drinks: 3,
            alcoholFreeDays: 4,
            alcoholicKcal: 425.7,
          },
        },
      }),
      plan: planWith({
        startWeightKg: 111.5,
        latestWeightKg: 101,
        targetWeightKg: 80,
      }),
      goals: goalsSchema.parse({ weeklyRunningKm: 20 }),
      runningWeeks: runningWeeksOf(12, 20, 11.9),
    });

    expect(
      recap.bars.map((bar) => [
        bar.label,
        [bar.value, bar.valueRest].filter(Boolean).join(" "),
        bar.detail,
      ]),
    ).toEqual([
      ["Weight journey", "10.5 kg lost of 31.5", "21 kg to go"],
      ["Running this week", "11.9 of 20 km", "2 runs"],
      ["Alcohol this week", "3 of 7 max", "4 of 5 alcohol-free days"],
      ["Alcohol energy", "426 kcal", "≈ 0.06 kg"],
    ]);
    for (const bar of recap.bars) {
      expect(bar.badges).toBeUndefined();
      expect(bar.placeholder).toBeUndefined();
      expect(bar.breakdown).toBeUndefined();
    }
    expect(JSON.stringify(recap.bars)).not.toMatch(/→|%|vs |Water instead/);
    expect(recap.chart.bars).toHaveLength(3);
    expect(recap.chart.limit?.label).toBe("Goal 20 km");
  });

  it("no longer carries the four figures of the old strip", () => {
    expect(Object.keys(recapOf({ week })).sort()).toEqual([
      "bars",
      "chart",
      "span",
      "title",
    ]);
  });
});
