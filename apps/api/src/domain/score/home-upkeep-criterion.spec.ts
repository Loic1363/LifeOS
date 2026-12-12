import { describe, expect, it } from "vitest";
import { settledHomeOccurrence } from "../../../test/plan-samples.js";
import { addDays, unsafeCalendarDate } from "../calendar/calendar-date.js";
import { settledHomeOccurrences } from "../plans/home-upkeep.js";
import { homeUpkeepCriterion } from "./home-upkeep-criterion.js";
import { scoreWindowEndingOn } from "./score-window.js";
import {
  ONCE_A_WEEK,
  day,
  onWeekdays,
  samplePlan,
  timelineOf,
} from "../../../test/plan-samples.js";

const FRIDAY = unsafeCalendarDate(2026, 11, 13);
const WINDOW = scoreWindowEndingOn(FRIDAY);

function settled(
  states: readonly ("done" | "declined" | "missed")[],
  on = FRIDAY,
) {
  return states.map((state, index) =>
    settledHomeOccurrence(state, addDays(on, -index)),
  );
}

describe("the home upkeep criterion", () => {
  it("is worth 65 points and full when every settled home task was done", () => {
    expect(
      homeUpkeepCriterion(settled(["done", "done", "done"]), WINDOW),
    ).toEqual({
      key: "homeUpkeep",
      points: 65,
      maximum: 65,
      inputs: { done: 3, declined: 0, missed: 0, tracked: true },
    });
  });

  it("is 0 and not tracked while no home task was settled in the window", () => {
    expect(homeUpkeepCriterion([], WINDOW)).toEqual({
      key: "homeUpkeep",
      points: 0,
      maximum: 65,
      inputs: { done: 0, declined: 0, missed: 0, tracked: false },
    });
  });

  it("loses its share for each missed occurrence", () => {
    expect(
      homeUpkeepCriterion(settled(["done", "done", "done", "missed"]), WINDOW)
        .points,
    ).toBeCloseTo(65 * 0.75, 10);
    expect(homeUpkeepCriterion(settled(["missed"]), WINDOW).points).toBe(0);
  });

  it("loses half as much for a declined occurrence as for a missed one", () => {
    const withMiss = homeUpkeepCriterion(
      settled(["done", "done", "done", "missed"]),
      WINDOW,
    );
    const withDecline = homeUpkeepCriterion(
      settled(["done", "done", "done", "declined"]),
      WINDOW,
    );

    expect(65 - withDecline.points).toBeCloseTo((65 - withMiss.points) / 2, 10);
    expect(withDecline.inputs).toEqual({
      done: 3,
      declined: 1,
      missed: 0,
      tracked: true,
    });
  });

  it("counts the occurrences settled in the 30 days of the window only", () => {
    const criterion = homeUpkeepCriterion(
      [
        settledHomeOccurrence("done", FRIDAY),
        settledHomeOccurrence("missed", addDays(FRIDAY, -29), 2),
        settledHomeOccurrence("missed", addDays(FRIDAY, -30), 3),
        settledHomeOccurrence("missed", addDays(FRIDAY, 1), 4),
      ],
      WINDOW,
    );

    expect(criterion.inputs).toMatchObject({ done: 1, missed: 1 });
    expect(criterion.points).toBeCloseTo(32.5, 10);
  });
});

describe("the settled home occurrences", () => {
  it("come from the home plans only, a miss counting from the day after its day", () => {
    const home = samplePlan({ activeFrom: day("2026-11-01") });
    const gym = samplePlan({
      id: 2,
      category: "gym",
      activeFrom: day("2026-11-01"),
    });
    const timelines = [home, gym].map((plan) => ({
      plan,
      timeline: timelineOf({ plan, today: "2026-11-13" }),
    }));

    expect(
      settledHomeOccurrences(timelines).map((occurrence) => [
        occurrence.planId,
        occurrence.state,
        occurrence.settledOn,
      ]),
    ).toEqual([
      [1, "missed", day("2026-11-04")],
      [1, "missed", day("2026-11-11")],
    ]);
  });

  it("count a missed time of a home frequency from the day after its period", () => {
    const home = samplePlan({
      rhythm: ONCE_A_WEEK,
      activeFrom: day("2026-11-02"),
    });

    expect(
      settledHomeOccurrences([
        {
          plan: home,
          timeline: timelineOf({ plan: home, today: "2026-11-13" }),
        },
      ]).map((occurrence) => [occurrence.state, occurrence.settledOn]),
    ).toEqual([["missed", day("2026-11-09")]]);
  });

  it("do not count a task that is planned today or still open in its period", () => {
    const onFriday = samplePlan({
      rhythm: onWeekdays([5]),
      activeFrom: day("2026-11-12"),
    });
    const thisWeek = samplePlan({
      id: 2,
      rhythm: ONCE_A_WEEK,
      activeFrom: day("2026-11-09"),
    });
    const timelines = [onFriday, thisWeek].map((plan) => ({
      plan,
      timeline: timelineOf({ plan, today: "2026-11-13" }),
    }));

    expect(timelines.map(({ timeline }) => timeline.length)).toEqual([1, 1]);
    expect(settledHomeOccurrences(timelines)).toEqual([]);
  });
});
