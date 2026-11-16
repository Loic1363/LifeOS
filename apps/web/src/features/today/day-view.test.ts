import {
  goalsSchema,
  type GymDayResponse,
  type GymWorkout,
  type LearningDayResponse,
  type WeekProgressResponse,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { dayResponse } from "../../../test/fake-api";
import { typicalWorkout } from "../../../test/gym-fixtures";
import {
  weekComparison,
  weekFigures,
  weekProgress,
} from "../../../test/week-fixtures";
import {
  alcoholFreeDaysText,
  dayKpis,
  drinksComparison,
  loggedInWeek,
  weekWeightDelta,
  weightDelta,
} from "./day-kpis";
import {
  arrangedTiles,
  dayTiles,
  NO_ALCOHOL,
  NO_GARMIN_DATA,
  NO_OUTING,
  NOT_LOGGED,
  type DayTileView,
} from "./day-tiles";

const DAY = "2026-11-11";
const EARLIER = { date: "2026-11-09", weightKg: 82.45 };
const NO_GOALS = goalsSchema.parse({});

function weekWith(
  drinks: number,
  limitDrinks: number | null,
  alcoholFreeDaysTarget: number | null = null,
): WeekProgressResponse {
  return weekProgress({
    loggedDays: 2,
    alcohol: {
      ...weekProgress().alcohol,
      drinks,
      limitDrinks,
      overLimit: limitDrinks === null ? null : drinks > limitDrinks,
      alcoholFreeDaysTarget,
    },
  });
}

function weekChanging(
  weightChangeKg: number | null,
  startWeightKg: number | null = 82.45,
  loggedDays = 3,
): WeekProgressResponse {
  const week = weekWith(4, 7, 5);
  return {
    ...week,
    weight: { ...week.weight, startWeightKg },
    comparison: weekComparison({
      to: "2026-11-11",
      days: 3,
      complete: false,
      current: weekFigures({
        drinks: 4,
        beerMl: 2000,
        alcoholFreeDays: 1,
        weightChangeKg,
        loggedDays,
      }),
      previous: {
        isoWeek: "2026-W45",
        from: "2026-11-02",
        to: "2026-11-04",
        ...weekFigures({ drinks: 6, loggedDays: 3 }),
      },
    }),
  };
}

function comparing(
  drinks: number,
  previousDrinks: number,
  overrides: Partial<WeekProgressResponse["comparison"]> = {},
): WeekProgressResponse["comparison"] {
  return weekComparison({
    to: "2026-11-11",
    days: 3,
    complete: false,
    current: weekFigures({ drinks, loggedDays: 3 }),
    previous: {
      isoWeek: "2026-W45",
      from: "2026-11-02",
      to: "2026-11-04",
      ...weekFigures({ drinks: previousDrinks, loggedDays: 3 }),
    },
    ...overrides,
  });
}

function kpisOf(sources: Partial<Parameters<typeof dayKpis>[0]>) {
  return dayKpis({
    day: undefined,
    goals: undefined,
    week: undefined,
    streak: undefined,
    ...sources,
  });
}

describe("weightDelta", () => {
  it("is neutral without a weight goal, with the arrow of the change", () => {
    expect(weightDelta(82.1, EARLIER, NO_GOALS)).toEqual({
      direction: "neutral",
      trend: "down",
      label: "0.35 kg",
    });
    expect(weightDelta(83, EARLIER, undefined)).toEqual({
      direction: "neutral",
      trend: "up",
      label: "0.55 kg",
    });
  });

  it("is positive towards a weekly loss target and negative away from it", () => {
    const losing = goalsSchema.parse({ weeklyWeightChangeKg: -0.35 });

    expect(weightDelta(82.1, EARLIER, losing)).toMatchObject({
      direction: "positive",
      trend: "down",
    });
    expect(weightDelta(82.9, EARLIER, losing)).toMatchObject({
      direction: "negative",
      trend: "up",
    });
  });

  it("is positive towards a weekly gain target", () => {
    const gaining = goalsSchema.parse({ weeklyWeightChangeKg: 0.25 });

    expect(weightDelta(82.9, EARLIER, gaining)).toMatchObject({
      direction: "positive",
      trend: "up",
    });
    expect(weightDelta(82.1, EARLIER, gaining)).toMatchObject({
      direction: "negative",
      trend: "down",
    });
  });

  it("follows the target weight when there is no weekly target", () => {
    const lighter = goalsSchema.parse({ targetWeightKg: 78.5 });
    const heavier = goalsSchema.parse({ targetWeightKg: 85 });

    expect(weightDelta(82.1, EARLIER, lighter).direction).toBe("positive");
    expect(weightDelta(82.1, EARLIER, heavier).direction).toBe("negative");
    expect(
      weightDelta(82.1, EARLIER, goalsSchema.parse({ targetWeightKg: 82.45 }))
        .direction,
    ).toBe("neutral");
  });

  it("is neutral and flat when the weight did not change", () => {
    const losing = goalsSchema.parse({ weeklyWeightChangeKg: -0.35 });

    expect(weightDelta(82.45, EARLIER, losing)).toEqual({
      direction: "neutral",
      trend: "flat",
      label: "0 kg",
    });
  });
});

describe("drinksComparison", () => {
  it("is a positive figure with fewer drinks than the same days of last week, the rest as plain text", () => {
    expect(drinksComparison(comparing(3, 5), "last week")).toEqual({
      delta: { direction: "positive", trend: "down", label: "2 fewer" },
      comparison: "than last week",
    });
  });

  it("is a negative figure with more drinks", () => {
    expect(drinksComparison(comparing(6, 5), "last week")).toEqual({
      delta: { direction: "negative", trend: "up", label: "1 more" },
      comparison: "than last week",
    });
  });

  it("is plain text, without a figure, with as many drinks", () => {
    expect(drinksComparison(comparing(5, 5), "last week")).toEqual({
      comparison: "Same as last week",
    });
  });

  it("states an alcohol-free week so far until the week is over, then a complete one, as plain text", () => {
    const sunday = comparing(0, 5, {
      to: "2026-11-15",
      days: 7,
      complete: true,
    });

    expect(drinksComparison(comparing(0, 5), "last week")).toEqual({
      comparison: "Alcohol-free so far",
    });
    expect(drinksComparison(sunday, "last week")).toEqual({
      comparison: "Alcohol-free so far",
    });
    expect(drinksComparison(sunday, "Week 45", true)).toEqual({
      comparison: "Alcohol-free week",
    });
  });

  it("is empty while nothing is logged in one of the two spans", () => {
    expect(drinksComparison(weekComparison(), "last week")).toEqual({});
    expect(
      drinksComparison(
        weekComparison({ current: weekFigures({ drinks: 2, loggedDays: 1 }) }),
        "last week",
      ),
    ).toEqual({});
  });

  it("names the compared week when asked to", () => {
    expect(drinksComparison(comparing(3, 5), "Week 44").comparison).toBe(
      "than Week 44",
    );
  });

  it("never reads as an allowance", () => {
    for (const comparison of [
      comparing(0, 5),
      comparing(3, 5),
      comparing(5, 5),
      comparing(6, 5),
    ]) {
      expect(
        JSON.stringify(drinksComparison(comparison, "last week")),
      ).not.toMatch(/left/i);
    }
  });
});

describe("alcoholFreeDaysText", () => {
  it("sets the days against the target", () => {
    expect(alcoholFreeDaysText(4, 5)).toBe("4 of 5 alcohol-free days");
    expect(alcoholFreeDaysText(0, 5)).toBe("0 of 5 alcohol-free days");
    expect(alcoholFreeDaysText(1, 1)).toBe("1 of 1 alcohol-free days");
  });

  it("counts the days alone without a target", () => {
    expect(alcoholFreeDaysText(3, null)).toBe("3 alcohol-free days");
    expect(alcoholFreeDaysText(1, null)).toBe("1 alcohol-free day");
  });
});

describe("weekWeightDelta", () => {
  it("is the change from Monday to the selected day, coloured by the weekly target", () => {
    const losing = goalsSchema.parse({ weeklyWeightChangeKg: -0.35 });
    const gaining = goalsSchema.parse({ weeklyWeightChangeKg: 0.25 });

    expect(weekWeightDelta(weekChanging(-0.8), losing)).toEqual({
      direction: "positive",
      trend: "down",
      label: "0.8 kg",
    });
    expect(weekWeightDelta(weekChanging(-0.8), gaining)).toMatchObject({
      direction: "negative",
      trend: "down",
    });
    expect(weekWeightDelta(weekChanging(0.4), losing)).toMatchObject({
      direction: "negative",
      trend: "up",
      label: "0.4 kg",
    });
  });

  it("follows the target weight from the weight before the week when there is no weekly target", () => {
    const lighter = goalsSchema.parse({ targetWeightKg: 78.5 });

    expect(weekWeightDelta(weekChanging(-0.8), lighter)?.direction).toBe(
      "positive",
    );
    expect(weekWeightDelta(weekChanging(-0.8, null), lighter)?.direction).toBe(
      "neutral",
    );
    expect(weekWeightDelta(weekChanging(-0.8), NO_GOALS)?.direction).toBe(
      "neutral",
    );
  });

  it("is flat when the weight did not move and absent without a change", () => {
    expect(weekWeightDelta(weekChanging(0), NO_GOALS)).toEqual({
      direction: "neutral",
      trend: "flat",
      label: "0 kg",
    });
    expect(weekWeightDelta(weekChanging(null), NO_GOALS)).toBeNull();
  });
});

describe("loggedInWeek", () => {
  it("counts the days logged from Monday to the selected day", () => {
    expect(loggedInWeek(weekChanging(-0.8, 82.45, 5))).toBe(
      "5 days logged this week",
    );
    expect(loggedInWeek(weekChanging(-0.8, 82.45, 1))).toBe(
      "1 day logged this week",
    );
  });

  it("names the week when it is not the current one", () => {
    expect(loggedInWeek(weekChanging(-0.8, 82.45, 5), "2026-11-11")).toBe(
      "5 days logged this week",
    );
    expect(loggedInWeek(weekChanging(-0.8, 82.45, 5), "2026-11-16")).toBe(
      "5 days logged in Week 46",
    );
  });
});

describe("the footers of a past week", () => {
  const week = weekChanging(-0.8);
  const weighed = { ...dayResponse("2026-11-11"), weightKg: 82.1 };

  it("read this week while the selected week is the current one", () => {
    const [weight, , streak] = kpisOf({
      day: weighed,
      week,
      streak: { current: 3, longest: 12 },
      today: "2026-11-13",
    });

    expect(weight?.comparison).toBe("this week");
    expect(streak?.comparison).toBe("3 days logged this week");
  });

  it("name the week of the alcohol figure and the week it is compared with", () => {
    const [, current] = kpisOf({ week, today: "2026-11-13" });
    const [, past] = kpisOf({ week, today: "2026-11-18" });

    expect(current).toMatchObject({
      label: "Alcohol this week",
      delta: { label: "2 fewer" },
      comparison: "than last week",
    });
    expect(past).toMatchObject({
      label: "Alcohol in Week 46",
      delta: { label: "2 fewer" },
      comparison: "than Week 45",
      note: "1 of 5 alcohol-free days",
    });
  });

  it("name the week once the current day is in a later week", () => {
    const [weight, , streak] = kpisOf({
      day: weighed,
      week,
      streak: { current: 3, longest: 12 },
      today: "2026-11-18",
    });

    expect(weight).toMatchObject({
      delta: { label: "0.8 kg", trend: "down" },
      comparison: "in Week 46",
    });
    expect(streak?.comparison).toBe("3 days logged in Week 46");
  });
});

describe("dayKpis", () => {
  it("is the weight, the alcohol of the week and the streak, without mood and energy", () => {
    expect(kpisOf({}).map((kpi) => kpi.label)).toEqual([
      "Weight",
      "Alcohol this week",
      "Streak",
    ]);
  });

  it("shows placeholders while nothing is loaded", () => {
    expect(kpisOf({})).toEqual([
      { label: "Weight", marker: "body", value: "–" },
      { label: "Alcohol this week", marker: "drinks", value: "–" },
      { label: "Streak", marker: "neutral", value: "–" },
    ]);
  });

  it("shows an empty day", () => {
    const [weight, alcohol, streak] = kpisOf({
      day: dayResponse(DAY),
      goals: NO_GOALS,
      week: weekProgress(),
      streak: { current: 0, longest: 0 },
    });

    expect(weight).toEqual({
      label: "Weight",
      marker: "body",
      value: "–",
      placeholder: "Not logged",
    });
    expect(alcohol).toEqual({
      label: "Alcohol this week",
      marker: "drinks",
      value: "0",
      unit: "drinks",
      note: "0 alcohol-free days",
    });
    expect(streak).toEqual({
      label: "Streak",
      marker: "neutral",
      value: "0",
      unit: "days",
      comparison: "0 days logged this week",
    });
  });

  it("shows a filled day against its goals, with the footers of the week", () => {
    const [weight, alcohol, streak] = kpisOf({
      day: dayResponse(DAY, { weightKg: 82.1, mood: 4, energy: 2 }),
      goals: goalsSchema.parse({
        weeklyDrinkLimit: 7,
        weeklyAlcoholFreeDays: 5,
        weeklyWeightChangeKg: -0.35,
      }),
      week: weekChanging(-0.35),
      streak: { current: 1, longest: 12 },
    });

    expect(weight).toEqual({
      label: "Weight",
      marker: "body",
      value: "82.1",
      unit: "kg",
      delta: { direction: "positive", trend: "down", label: "0.35 kg" },
      comparison: "this week",
    });
    expect(alcohol).toEqual({
      label: "Alcohol this week",
      marker: "drinks",
      value: "4",
      unit: "drinks",
      delta: { direction: "positive", trend: "down", label: "2 fewer" },
      comparison: "than last week",
      note: "1 of 5 alcohol-free days",
    });
    expect(streak).toEqual({
      label: "Streak",
      marker: "neutral",
      value: "1",
      unit: "day",
      comparison: "3 days logged this week",
    });
  });

  it("says when no earlier weight exists, once the week is known", () => {
    const day = dayResponse(DAY, { weightKg: 82.1 });

    expect(kpisOf({ day })[0]).toEqual({
      label: "Weight",
      marker: "body",
      value: "82.1",
      unit: "kg",
    });
    expect(kpisOf({ day, week: weekChanging(null, null) })[0]).toEqual({
      label: "Weight",
      marker: "body",
      value: "82.1",
      unit: "kg",
      comparison: "No earlier weight",
    });
  });

  it("keeps the change of the week on a day without a weight", () => {
    expect(
      kpisOf({ day: dayResponse(DAY), week: weekChanging(-0.8) })[0],
    ).toEqual({
      label: "Weight",
      marker: "body",
      value: "–",
      placeholder: "Not logged",
      delta: { direction: "neutral", trend: "down", label: "0.8 kg" },
      comparison: "this week",
    });
  });
});

function tileOf(
  id: string,
  tiles: readonly DayTileView[],
): DayTileView | undefined {
  return tiles.find((tile) => tile.id === id);
}

function shown(tile: DayTileView | undefined): unknown {
  return [tile?.title, tile?.value, tile?.detail, tile?.empty];
}

function gymDay(workouts: readonly GymWorkout[]): GymDayResponse {
  return {
    date: DAY,
    workouts: [...workouts],
    summary: {
      workouts: workouts.length,
      exercises: 3,
      sets: workouts.reduce((sum, workout) => sum + workout.sets.length, 0),
      session: workouts.length > 0,
    },
  };
}

function learningDay(
  english: number,
  french: number,
  pagesRead: number,
): LearningDayResponse {
  return {
    date: DAY,
    viewings: [],
    reading: [],
    totals: {
      episodes: english + french,
      episodesByAudio: { english, french },
      pagesRead,
    },
    watching: [],
    books: [],
  };
}

describe("dayTiles", () => {
  it("come in the order Weight, Sleep, Activity, Heart, Drinks, Social, Learning, Gym, Mood and energy", () => {
    expect(
      dayTiles(dayResponse(DAY)).map((tile) => [
        tile.id,
        tile.title,
        tile.value,
        tile.empty,
      ]),
    ).toEqual([
      ["body", "Weight", undefined, NOT_LOGGED],
      ["sleep", "Sleep", undefined, NO_GARMIN_DATA],
      ["activity", "Activity", undefined, NO_GARMIN_DATA],
      ["heart", "Heart", undefined, NO_GARMIN_DATA],
      ["drinks", "Drinks", undefined, NOT_LOGGED],
      ["social", "Social", NO_OUTING, undefined],
      ["learning", "Learning", undefined, NOT_LOGGED],
      ["gym", "Gym", "No workout", undefined],
      ["scores", "Mood and energy", undefined, NOT_LOGGED],
    ]);
  });

  it("open their section of the entry panel, or their area page for the three Garmin tiles", () => {
    expect(
      dayTiles(dayResponse(DAY)).map((tile) => [
        tile.id,
        tile.opens,
        tile.openLabel,
      ]),
    ).toEqual([
      ["body", { kind: "section", section: "body" }, "Log body"],
      ["sleep", { kind: "area", area: "sleep" }, "Open Sleep"],
      ["activity", { kind: "area", area: "activity" }, "Open Activity"],
      ["heart", { kind: "area", area: "heart" }, "Open Heart"],
      ["drinks", { kind: "section", section: "drinks" }, "Log drinks"],
      ["social", { kind: "section", section: "outings" }, "Log outings"],
      ["learning", { kind: "section", section: "learning" }, "Log learning"],
      ["gym", { kind: "section", section: "gym" }, "Log workout"],
      ["scores", { kind: "section", section: "scores" }, "Log mood and energy"],
    ]);
  });

  it("keeps the area colour of each tile and leaves Mood and energy neutral", () => {
    expect(dayTiles(dayResponse(DAY)).map((tile) => tile.area)).toEqual([
      "body",
      "sleep",
      "activity",
      "heart",
      "drinks",
      "social",
      "learning",
      "gym",
      undefined,
    ]);
  });

  it("shows the weight and the two scores as a value without a detail", () => {
    const tiles = dayTiles(
      dayResponse(DAY, { weightKg: 82.45, mood: 4, energy: 2 }),
    );

    expect(shown(tileOf("body", tiles))).toEqual([
      "Weight",
      "82.45 kg",
      undefined,
      undefined,
    ]);
    expect(shown(tileOf("scores", tiles))).toEqual([
      "Mood and energy",
      "Mood 4/5 · Energy 2/5",
      undefined,
      undefined,
    ]);
    expect(
      tileOf("scores", dayTiles(dayResponse(DAY, { energy: 3 })))?.value,
    ).toBe("Energy 3/5");
  });
});

describe("the Drinks tile", () => {
  const drinksOf = (drinks: Parameters<typeof dayResponse>[1]) =>
    tileOf("drinks", dayTiles(dayResponse(DAY, drinks)));

  it("shows the alcohol as its value, then water, coffee and soda as its detail", () => {
    expect(
      shown(
        drinksOf({
          drinks: [
            { type: "water", quantity: 9 },
            { type: "coffee", quantity: 2 },
            { type: "beer", sizeMl: 330, quantity: 1 },
          ],
        }),
      ),
    ).toEqual([
      "Drinks",
      "1 beer · 33 cl",
      "Water 2.25 L · coffee 2 cups",
      undefined,
    ]);
  });

  it("counts each alcohol type, then gives their volume together", () => {
    expect(
      drinksOf({
        drinks: [
          { type: "beer", sizeMl: 330, quantity: 2 },
          { type: "wine", quantity: 1 },
          { type: "soda", quantity: 1 },
        ],
      }),
    ).toMatchObject({
      value: "2 beers · 1 wine · 78.5 cl",
      detail: "Soda 33 cl",
    });
    expect(
      drinksOf({
        drinks: [
          { type: "beer", quantity: 1 },
          { type: "wine", quantity: 2 },
          { type: "spirits", quantity: 2 },
        ],
      })?.value,
    ).toBe("1 beer · 2 wines · 2 spirits · 83 cl");
  });

  it("has no detail without water, coffee or soda", () => {
    const tile = drinksOf({ drinks: [{ type: "spirits", quantity: 1 }] });

    expect(tile?.value).toBe("1 spirit · 4 cl");
    expect(tile?.detail).toBeUndefined();
  });

  it("says when a day with water or coffee holds no alcohol", () => {
    expect(
      shown(
        drinksOf({
          drinks: [
            { type: "water", quantity: 2 },
            { type: "coffee", quantity: 1 },
            { type: "soda", quantity: 1 },
          ],
        }),
      ),
    ).toEqual([
      "Drinks",
      NO_ALCOHOL,
      "Water 50 cl · coffee 1 cup · soda 33 cl",
      undefined,
    ]);
  });
});

describe("the Social tile", () => {
  const socialOf = (
    outings: NonNullable<Parameters<typeof dayResponse>[1]>["outings"],
  ) => tileOf("social", dayTiles(dayResponse(DAY, { outings })));

  it("shows one outing with its times and its people", () => {
    expect(
      shown(
        socialOf([
          {
            description: "Housewarming at Julie and Sacha’s",
            start: "21:15",
            end: "00:45",
            people: ["Julie", "Sacha"],
          },
        ]),
      ),
    ).toEqual([
      "Social",
      "Housewarming at Julie and Sacha’s",
      "21:15 to 00:45 · with Julie, Sacha",
      undefined,
    ]);
  });

  it.each([
    [{ start: "19:30", end: "23:45" }, "19:30 to 23:45"],
    [{ start: "19:30" }, "from 19:30"],
    [{ people: ["Anne"] }, "with Anne"],
    [{}, undefined],
  ])(
    "shows the times and the people of an outing that are known",
    (details, detail) => {
      const tile = socialOf([{ description: "Dinner", ...details }]);

      expect(tile?.value).toBe("Dinner");
      expect(tile?.detail).toBe(detail);
    },
  );

  it("counts several outings, from the first start to the last end, with everyone once", () => {
    expect(
      shown(
        socialOf([
          {
            description: "Birthday at Chez Franz",
            start: "22:00",
            end: "02:30",
            people: ["Romain", "Sarah"],
          },
          {
            description: "Shopping at Rive Gauche",
            start: "13:00",
            end: "16:00",
            people: ["Romain"],
          },
        ]),
      ),
    ).toEqual([
      "Social",
      "2 outings",
      "13:00 to 02:30 · with Romain, Sarah",
      undefined,
    ]);
  });

  it("counts an outing that starts before five after the evening of its log day", () => {
    expect(
      socialOf([
        { description: "Club", start: "01:00", end: "03:30" },
        { description: "Dinner", start: "19:30", end: "23:45" },
      ])?.detail,
    ).toBe("19:30 to 03:30");
  });

  it("says when a day has no outing, as a plain value and not as an empty tile", () => {
    const tile = socialOf([]);

    expect(tile?.value).toBe(NO_OUTING);
    expect(tile?.empty).toBeUndefined();
    expect(tile?.detail).toBeUndefined();
    expect(tile?.singleLines).toBeUndefined();
    expect(tile?.fullText).toBeUndefined();
    expect(tile?.openLabel).toBe("Log outings");
  });

  it("keeps its outing text on two single lines, whole in the tooltip and in the name of its control", () => {
    const description =
      "Housewarming at Julie and Sacha’s new flat on the other side of town";
    const tile = socialOf([
      {
        description,
        start: "21:15",
        end: "00:45",
        people: ["Julie", "Sacha"],
      },
    ]);

    expect(tile?.value).toBe(description);
    expect(tile?.detail).toBe("21:15 to 00:45 · with Julie, Sacha");
    expect(tile?.singleLines).toBe(true);
    expect(tile?.fullText).toBe(
      `${description} · 21:15 to 00:45 · with Julie, Sacha`,
    );
    expect(tile?.openLabel).toBe(
      `Log outings: ${description} · 21:15 to 00:45 · with Julie, Sacha`,
    );
  });

  it("names an outing without times or people by its description alone", () => {
    const tile = socialOf([{ description: "Dinner" }]);

    expect(tile?.fullText).toBe("Dinner");
    expect(tile?.openLabel).toBe("Log outings: Dinner");
  });

  it("is the only tile kept on single lines", () => {
    const tiles = dayTiles(
      dayResponse(DAY, {
        weightKg: 82.1,
        outings: [{ description: "Dinner" }],
        mood: 4,
      }),
    );

    expect(
      tiles.filter((tile) => tile.singleLines === true).map((tile) => tile.id),
    ).toEqual(["social"]);
  });
});

describe("the Learning tile", () => {
  const learningOf = (learning: LearningDayResponse | undefined) =>
    tileOf("learning", dayTiles(dayResponse(DAY), undefined, learning));

  it("shows the episodes as its value and the pages as its detail", () => {
    expect(shown(learningOf(learningDay(2, 0, 30)))).toEqual([
      "Learning",
      "2 episodes in English",
      "30 pages",
      undefined,
    ]);
  });

  it("shows the pages as its value when no episode was watched", () => {
    expect(shown(learningOf(learningDay(0, 0, 12)))).toEqual([
      "Learning",
      "12 pages",
      undefined,
      undefined,
    ]);
  });

  it("is not logged without an episode or a page, and while the day is loading", () => {
    expect(learningOf(learningDay(0, 0, 0))?.empty).toBe(NOT_LOGGED);
    expect(learningOf(undefined)?.empty).toBe(NOT_LOGGED);
  });
});

describe("the Gym tile", () => {
  const gymOf = (workouts: readonly GymWorkout[]) =>
    tileOf(
      "gym",
      dayTiles(dayResponse(DAY), undefined, undefined, gymDay(workouts)),
    );

  it("shows the routine, then the start, the sets and the duration", () => {
    expect(
      shown(
        gymOf([
          typicalWorkout({
            routineName: "Core and legs",
            start: "19:15",
            durationSeconds: 1200,
          }),
        ]),
      ),
    ).toEqual(["Gym", "Core and legs", "19:15 · 9 sets · 20 min", undefined]);
  });

  it("is named Workout without a routine and leaves out what is not known", () => {
    expect(shown(gymOf([typicalWorkout()]))).toEqual([
      "Gym",
      "Workout",
      "9 sets",
      undefined,
    ]);
  });

  it("counts several workouts, with the first start, every set and the whole duration", () => {
    expect(
      shown(
        gymOf([
          typicalWorkout({ id: 1, start: "19:15", durationSeconds: 1200 }),
          typicalWorkout({ id: 2 }),
          typicalWorkout({ id: 3, start: "07:30", durationSeconds: 600 }),
        ]),
      ),
    ).toEqual(["Gym", "3 workouts", "07:30 · 27 sets · 30 min", undefined]);
  });

  it("takes a start before five as later than the evening of its log day", () => {
    expect(
      gymOf([
        typicalWorkout({ id: 1, start: "01:00" }),
        typicalWorkout({ id: 2, start: "23:00" }),
      ])?.detail,
    ).toBe("23:00 · 18 sets");
  });

  it("says when a day has no workout, as a plain value", () => {
    const tile = gymOf([]);

    expect(tile?.value).toBe("No workout");
    expect(tile?.empty).toBeUndefined();
  });
});

describe("arrangedTiles", () => {
  const tiles = dayTiles(dayResponse(DAY));
  const ids = (arranged: readonly DayTileView[]) =>
    arranged.map((tile) => tile.id);

  it("keeps the order of the row and of the grid", () => {
    expect(arrangedTiles(tiles, "row")).toEqual(tiles);
    expect(arrangedTiles(tiles, "grid")).toEqual(tiles);
  });

  it("puts Social after Learning in the two columns of a phone, where it spans both", () => {
    expect(ids(arrangedTiles(tiles, "pairs"))).toEqual([
      "body",
      "sleep",
      "activity",
      "heart",
      "drinks",
      "learning",
      "social",
      "gym",
      "scores",
    ]);
    expect(
      arrangedTiles(tiles, "pairs")
        .filter((tile) => tile.acrossColumns === true)
        .map((tile) => tile.id),
    ).toEqual(["social"]);
  });

  it("leaves no tile alone on a row of two columns", () => {
    const arranged = arrangedTiles(tiles, "pairs");
    const across = arranged.findIndex((tile) => tile.acrossColumns === true);

    expect(across % 2).toBe(0);
    expect((arranged.length - across - 1) % 2).toBe(0);
  });
});
