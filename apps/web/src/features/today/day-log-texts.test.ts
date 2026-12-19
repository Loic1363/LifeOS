import type {
  GymDayResponse,
  GymWorkout,
  LearningDayResponse,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { dayResponse } from "../../../test/fake-api";
import { typicalWorkout } from "../../../test/gym-fixtures";
import {
  drinksTexts,
  learningTexts,
  outingsTexts,
  scoresTexts,
  workoutsTexts,
} from "./day-log-texts";
import { englishWording } from "../../style";

const DAY = "2026-11-11";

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

describe("the mood and energy of a day", () => {
  it("are one value, with what was given", () => {
    expect(
      scoresTexts(dayResponse(DAY, { mood: 4, energy: 2 }), englishWording),
    ).toEqual({
      value: "Mood 4/5 · Energy 2/5",
    });
    expect(
      scoresTexts(dayResponse(DAY, { energy: 3 }), englishWording),
    ).toEqual({
      value: "Energy 3/5",
    });
  });

  it("are nothing while neither is given", () => {
    expect(scoresTexts(dayResponse(DAY), englishWording)).toBeNull();
  });
});

describe("the drinks of a day", () => {
  const drinksOf = (drinks: Parameters<typeof dayResponse>[1]) =>
    drinksTexts(dayResponse(DAY, drinks), englishWording);

  it("are nothing without a serving", () => {
    expect(drinksOf({})).toBeNull();
  });

  it("show the alcohol as the value, then water, coffee and soda as the detail", () => {
    expect(
      drinksOf({
        drinks: [
          { type: "water", quantity: 9 },
          { type: "coffee", quantity: 2 },
          { type: "beer", sizeMl: 330, quantity: 1 },
        ],
      }),
    ).toEqual({
      value: "1 beer · 33 cl",
      detail: "Water 2.25 L · coffee 2 cups",
    });
  });

  it("count each alcohol type, then give their volume together", () => {
    expect(
      drinksOf({
        drinks: [
          { type: "beer", sizeMl: 330, quantity: 2 },
          { type: "wine", quantity: 1 },
          { type: "soda", quantity: 1 },
        ],
      }),
    ).toEqual({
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

  it("have no detail without water, coffee or soda", () => {
    expect(drinksOf({ drinks: [{ type: "spirits", quantity: 1 }] })).toEqual({
      value: "1 spirit · 4 cl",
    });
  });

  it("say when a day with water or coffee holds no alcohol", () => {
    expect(
      drinksOf({
        drinks: [
          { type: "water", quantity: 2 },
          { type: "coffee", quantity: 1 },
          { type: "soda", quantity: 1 },
        ],
      }),
    ).toEqual({
      value: "No alcohol",
      detail: "Water 50 cl · coffee 1 cup · soda 33 cl",
    });
  });
});

describe("the outings of a day", () => {
  const outingsOf = (
    outings: NonNullable<Parameters<typeof dayResponse>[1]>["outings"],
  ) => outingsTexts(dayResponse(DAY, { outings }), englishWording);

  it("are nothing on a day without an outing", () => {
    expect(outingsOf([])).toBeNull();
  });

  it("show one outing with its times and its people", () => {
    expect(
      outingsOf([
        {
          description: "Housewarming at Julie and Sacha’s",
          start: "21:15",
          end: "00:45",
          people: ["Julie", "Sacha"],
        },
      ]),
    ).toEqual({
      value: "Housewarming at Julie and Sacha’s",
      detail: "21:15 to 00:45 · with Julie, Sacha",
    });
  });

  it.each([
    [{ start: "19:30", end: "23:45" }, "19:30 to 23:45"],
    [{ start: "19:30" }, "from 19:30"],
    [{ people: ["Anne"] }, "with Anne"],
    [{}, undefined],
  ])(
    "show the times and the people of an outing that are known",
    (details, detail) => {
      const texts = outingsOf([{ description: "Dinner", ...details }]);

      expect(texts?.value).toBe("Dinner");
      expect(texts?.detail).toBe(detail);
    },
  );

  it("count several outings, from the first start to the last end, with everyone once", () => {
    expect(
      outingsOf([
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
    ).toEqual({
      value: "2 outings",
      detail: "13:00 to 02:30 · with Romain, Sarah",
    });
  });

  it("count an outing that starts before five after the evening of its log day", () => {
    expect(
      outingsOf([
        { description: "Club", start: "01:00", end: "03:30" },
        { description: "Dinner", start: "19:30", end: "23:45" },
      ])?.detail,
    ).toBe("19:30 to 03:30");
  });
});

describe("the learning of a day", () => {
  it("shows the episodes as the value and the pages as the detail", () => {
    expect(learningTexts(learningDay(2, 0, 30), englishWording)).toEqual({
      value: "2 episodes in English",
      detail: "30 pages",
    });
  });

  it("shows the pages as the value when no episode was watched", () => {
    expect(learningTexts(learningDay(0, 0, 12), englishWording)).toEqual({
      value: "12 pages",
    });
  });

  it("is nothing without an episode or a page, and while the day is loading", () => {
    expect(learningTexts(learningDay(0, 0, 0), englishWording)).toBeNull();
    expect(learningTexts(undefined, englishWording)).toBeNull();
  });
});

describe("the workouts of a day", () => {
  const workoutsOf = (workouts: readonly GymWorkout[]) =>
    workoutsTexts(gymDay(workouts), englishWording);

  it("are nothing on a day without a workout, and while the day is loading", () => {
    expect(workoutsOf([])).toBeNull();
    expect(workoutsTexts(undefined, englishWording)).toBeNull();
  });

  it("show the routine, then the start, the sets and the duration", () => {
    expect(
      workoutsOf([
        typicalWorkout({
          routineName: "Core and legs",
          start: "19:15",
          durationSeconds: 1200,
        }),
      ]),
    ).toEqual({ value: "Core and legs", detail: "19:15 · 9 sets · 20 min" });
  });

  it("are named Workout without a routine and leave out what is not known", () => {
    expect(workoutsOf([typicalWorkout()])).toEqual({
      value: "Workout",
      detail: "9 sets",
    });
  });

  it("count several workouts, with the first start, every set and the whole duration", () => {
    expect(
      workoutsOf([
        typicalWorkout({ id: 1, start: "19:15", durationSeconds: 1200 }),
        typicalWorkout({ id: 2 }),
        typicalWorkout({ id: 3, start: "07:30", durationSeconds: 600 }),
      ]),
    ).toEqual({ value: "3 workouts", detail: "07:30 · 27 sets · 30 min" });
  });

  it("take a start before five as later than the evening of its log day", () => {
    expect(
      workoutsOf([
        typicalWorkout({ id: 1, start: "01:00" }),
        typicalWorkout({ id: 2, start: "23:00" }),
      ])?.detail,
    ).toBe("23:00 · 18 sets");
  });
});
