import { describe, expect, it } from "vitest";
import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { scoreWindowEndingOn } from "./score-window.js";
import {
  type DatedCount,
  weekPartsOf,
  weeklyCappedCriterion,
  weeklyCappedInputs,
} from "./weekly-capped.js";

const SUNDAY = unsafeCalendarDate(2026, 11, 15);
const FRIDAY = unsafeCalendarDate(2026, 11, 13);
const WHOLE_WEEKS = scoreWindowEndingOn(SUNDAY);
const TWO_EDGES = scoreWindowEndingOn(FRIDAY);
const FIRST_MONDAY = unsafeCalendarDate(2026, 10, 19);
const SECOND_MONDAY = unsafeCalendarDate(2026, 10, 26);
const THIRD_MONDAY = unsafeCalendarDate(2026, 11, 2);
const FOURTH_MONDAY = unsafeCalendarDate(2026, 11, 9);
const FULL_MONDAYS = [FIRST_MONDAY, SECOND_MONDAY, THIRD_MONDAY, FOURTH_MONDAY];
const THIRTY_DAYS_OF_TWO_A_WEEK = (2 * 30) / 7;

function on(date: CalendarDate, count = 1): DatedCount {
  return { date, count };
}

function eachFullWeek(count: number): readonly DatedCount[] {
  return FULL_MONDAYS.map((monday) => on(monday, count));
}

function parts(window = WHOLE_WEEKS) {
  return weekPartsOf(window).map(({ from, to, days }) => [
    formatCalendarDate(from),
    formatCalendarDate(to),
    days,
  ]);
}

describe("weekPartsOf", () => {
  it("cuts a window ending on a Sunday into a two-day edge and four full weeks", () => {
    expect(parts()).toEqual([
      ["2026-10-17", "2026-10-18", 2],
      ["2026-10-19", "2026-10-25", 7],
      ["2026-10-26", "2026-11-01", 7],
      ["2026-11-02", "2026-11-08", 7],
      ["2026-11-09", "2026-11-15", 7],
    ]);
  });

  it("cuts a window ending on a Friday into an edge at each end", () => {
    expect(parts(TWO_EDGES)).toEqual([
      ["2026-10-15", "2026-10-18", 4],
      ["2026-10-19", "2026-10-25", 7],
      ["2026-10-26", "2026-11-01", 7],
      ["2026-11-02", "2026-11-08", 7],
      ["2026-11-09", "2026-11-13", 5],
    ]);
  });

  it("always covers the thirty days of the window, across a year change too", () => {
    for (let offset = 0; offset < 14; offset += 1) {
      const window = scoreWindowEndingOn(
        addDays(unsafeCalendarDate(2027, 1, 3), offset),
      );

      expect(
        weekPartsOf(window).reduce((total, part) => total + part.days, 0),
      ).toBe(30);
    }
  });
});

describe("weeklyCappedInputs", () => {
  it("counts nothing in an empty window and still asks for thirty days of the target", () => {
    const inputs = weeklyCappedInputs([], WHOLE_WEEKS, 2);

    expect(inputs.count).toBe(0);
    expect(inputs.cappedCount).toBe(0);
    expect(inputs.weeklyTarget).toBe(2);
    expect(inputs.windowTarget).toBeCloseTo(THIRTY_DAYS_OF_TWO_A_WEEK, 10);
  });

  it("counts every full week that reaches its target in full", () => {
    const inputs = weeklyCappedInputs(eachFullWeek(2), WHOLE_WEEKS, 2);

    expect(inputs.count).toBe(8);
    expect(inputs.cappedCount).toBe(8);
  });

  it("caps a week at its target, so a busy week does not make up for a quiet one", () => {
    const inputs = weeklyCappedInputs(
      [
        on(FIRST_MONDAY, 3),
        on(SECOND_MONDAY, 1),
        on(THIRD_MONDAY, 2),
        on(FOURTH_MONDAY, 2),
      ],
      WHOLE_WEEKS,
      2,
    );

    expect(inputs.count).toBe(8);
    expect(inputs.cappedCount).toBe(7);
  });

  it("caps a burst week: eight in one week count as two", () => {
    const inputs = weeklyCappedInputs(
      [on(unsafeCalendarDate(2026, 11, 4), 8)],
      WHOLE_WEEKS,
      2,
    );

    expect(inputs.count).toBe(8);
    expect(inputs.cappedCount).toBe(2);
  });

  it("adds the counts of the different days of a week before capping", () => {
    const inputs = weeklyCappedInputs(
      [
        on(unsafeCalendarDate(2026, 11, 2)),
        on(unsafeCalendarDate(2026, 11, 5)),
        on(unsafeCalendarDate(2026, 11, 8)),
      ],
      WHOLE_WEEKS,
      2,
    );

    expect(inputs.count).toBe(3);
    expect(inputs.cappedCount).toBe(2);
  });

  it("prorates the target of the edge week at the start by its days in the window", () => {
    const capped = weeklyCappedInputs([on(WHOLE_WEEKS.from)], WHOLE_WEEKS, 2);
    const below = weeklyCappedInputs([on(WHOLE_WEEKS.from)], WHOLE_WEEKS, 7);

    expect(capped.cappedCount).toBeCloseTo((2 * 2) / 7, 10);
    expect(below.cappedCount).toBe(1);
  });

  it("prorates the target of the edge week at the end by its days in the window", () => {
    const inputs = weeklyCappedInputs(
      [on(FOURTH_MONDAY), on(addDays(FOURTH_MONDAY, 1))],
      TWO_EDGES,
      2,
    );

    expect(inputs.count).toBe(2);
    expect(inputs.cappedCount).toBeCloseTo((2 * 5) / 7, 10);
  });

  it("reaches the whole target when every full week and every edge reach theirs", () => {
    const inputs = weeklyCappedInputs(
      [
        on(TWO_EDGES.from, 2),
        on(FIRST_MONDAY, 2),
        on(SECOND_MONDAY, 2),
        on(THIRD_MONDAY, 2),
        on(FRIDAY, 2),
      ],
      TWO_EDGES,
      2,
    );

    expect(inputs.cappedCount).toBeCloseTo(inputs.windowTarget, 10);
    expect(inputs.windowTarget).toBeCloseTo(THIRTY_DAYS_OF_TWO_A_WEEK, 10);
  });

  it("leaves out what lies before and after the window, even in its edge weeks", () => {
    const inputs = weeklyCappedInputs(
      [
        on(addDays(TWO_EDGES.from, -1), 5),
        on(addDays(FRIDAY, 1), 5),
        on(addDays(FRIDAY, 2), 5),
      ],
      TWO_EDGES,
      2,
    );

    expect(inputs.count).toBe(0);
    expect(inputs.cappedCount).toBe(0);
  });

  it("asks for thirty days of the weekly target whatever the day the window ends", () => {
    for (let offset = 0; offset < 7; offset += 1) {
      const window = scoreWindowEndingOn(addDays(FRIDAY, offset));

      expect(weeklyCappedInputs([], window, 5).windowTarget).toBeCloseTo(
        (5 * 30) / 7,
        10,
      );
    }
  });
});

describe("weeklyCappedCriterion", () => {
  it("earns nothing in an empty window", () => {
    const criterion = weeklyCappedCriterion("outings", [], WHOLE_WEEKS, 2);

    expect(criterion.key).toBe("outings");
    expect(criterion.maximum).toBe(300);
    expect(criterion.points).toBe(0);
  });

  it("earns its maximum times the capped total over the total target", () => {
    const criterion = weeklyCappedCriterion(
      "outings",
      eachFullWeek(2),
      WHOLE_WEEKS,
      2,
    );

    expect(criterion.points).toBeCloseTo(
      (300 * 8) / THIRTY_DAYS_OF_TWO_A_WEEK,
      10,
    );
    expect(criterion.points).toBeCloseTo(280, 10);
  });

  it("earns 70 of 300 for a burst week alone", () => {
    const criterion = weeklyCappedCriterion(
      "outings",
      [on(unsafeCalendarDate(2026, 11, 4), 8)],
      WHOLE_WEEKS,
      2,
    );

    expect(criterion.points).toBeCloseTo(70, 10);
  });

  it("reaches its maximum when every week reaches its target, and never passes it", () => {
    const regular = weeklyCappedCriterion(
      "outings",
      [on(WHOLE_WEEKS.from), ...eachFullWeek(2)],
      WHOLE_WEEKS,
      2,
    );
    const plenty = weeklyCappedCriterion(
      "outings",
      [on(WHOLE_WEEKS.from, 9), ...eachFullWeek(9)],
      WHOLE_WEEKS,
      2,
    );

    expect(regular.points).toBeCloseTo(300, 10);
    expect(plenty.points).toBeLessThanOrEqual(300);
    expect(plenty.points).toBeCloseTo(300, 10);
    expect(plenty.inputs.count).toBe(45);
  });

  it("takes the maximum of the criterion it is asked for", () => {
    expect(
      weeklyCappedCriterion("englishEpisodes", [], WHOLE_WEEKS, 5).maximum,
    ).toBe(120);
    expect(weeklyCappedCriterion("reading", [], WHOLE_WEEKS, 100).maximum).toBe(
      120,
    );
    expect(
      weeklyCappedCriterion("vocabulary", [], WHOLE_WEEKS, 30).maximum,
    ).toBe(60);
  });
});
