import { describe, expect, it } from "vitest";
import { socialOuting } from "../../../test/social-outings.js";
import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { formatIsoWeek } from "../calendar/iso-week.js";
import {
  type SocialWeek,
  averagePerWeek,
  busiestWeekday,
  completedWeeks,
  completedWeeksPeriod,
  outingWeeks,
  weekdayCounts,
  weeksAtGoal,
  weeksAtGoalInARow,
} from "./outing-weeks.js";

const FRIDAY = unsafeCalendarDate(2026, 12, 25);
const MONDAY = unsafeCalendarDate(2026, 12, 21);

function weeksOf(counts: readonly number[]): readonly SocialWeek[] {
  return counts.map((count, index) => {
    const monday = addDays(MONDAY, (index - counts.length + 1) * 7);
    return {
      week: { year: 2026, week: 52 - counts.length + 1 + index },
      monday,
      count,
      current: index === counts.length - 1,
    };
  });
}

function outingsOn(...dates: CalendarDate[]) {
  return dates.map((date, position) => socialOuting(date, { position }));
}

describe("outingWeeks", () => {
  it("is the current week alone when nothing is logged", () => {
    const weeks = outingWeeks([], null, FRIDAY);

    expect(weeks).toHaveLength(1);
    expect(weeks[0]).toMatchObject({ count: 0, current: true });
    expect(formatIsoWeek(weeks[0]?.week ?? { year: 0, week: 0 })).toBe(
      "2026-W52",
    );
  });

  it("counts each week from Monday to Sunday by log day, empty weeks included", () => {
    const sunday = addDays(MONDAY, -1);
    const weeks = outingWeeks(
      outingsOn(addDays(MONDAY, -14), sunday, sunday, MONDAY),
      addDays(MONDAY, -14),
      FRIDAY,
    );

    expect(weeks.map(({ count }) => count)).toEqual([1, 2, 1]);
    expect(weeks.map(({ current }) => current)).toEqual([false, false, true]);
  });

  it("starts with the week of the first counted day and leaves out later outings", () => {
    const weeks = outingWeeks(
      outingsOn(addDays(MONDAY, -30), addDays(FRIDAY, 1)),
      addDays(MONDAY, -3),
      FRIDAY,
    );

    expect(weeks.map(({ count }) => count)).toEqual([0, 0]);
    expect(formatCalendarDate(weeks[0]?.monday ?? FRIDAY)).toBe("2026-12-14");
  });
});

describe("weeksAtGoalInARow", () => {
  it("counts the current week only once it reaches the goal", () => {
    expect(weeksAtGoalInARow(weeksOf([2, 3, 1]), 2)).toBe(2);
    expect(weeksAtGoalInARow(weeksOf([2, 3, 2]), 2)).toBe(3);
  });

  it("stops at the first completed week below the goal", () => {
    expect(weeksAtGoalInARow(weeksOf([2, 0, 2, 2, 0]), 2)).toBe(2);
    expect(weeksAtGoalInARow(weeksOf([2, 1, 0]), 2)).toBe(0);
  });

  it("is zero without any week", () => {
    expect(weeksAtGoalInARow([], 2)).toBe(0);
  });
});

describe("averages over completed weeks", () => {
  it("leaves out the current week and reads at most 12 weeks", () => {
    const counts = [9, ...Array.from({ length: 12 }, () => 1), 6];

    expect(completedWeeks(weeksOf(counts))).toHaveLength(12);
    expect(averagePerWeek(weeksOf(counts))).toEqual({ average: 1, weeks: 12 });
  });

  it("has no average before a week is completed", () => {
    expect(averagePerWeek(weeksOf([3]))).toEqual({ average: null, weeks: 0 });
  });

  it("counts completed weeks at goal, empty weeks included", () => {
    expect(weeksAtGoal(weeksOf([2, 0, 3, 1, 5]), 2)).toEqual({
      atGoal: 2,
      weeks: 4,
    });
  });
});

describe("weekdays", () => {
  it("reads the 12 completed weeks, never before the first counted day", () => {
    const period = completedWeeksPeriod(FRIDAY, null);

    expect(period && formatCalendarDate(period.from)).toBe("2026-09-28");
    expect(period && formatCalendarDate(period.to)).toBe("2026-12-20");
    const later = completedWeeksPeriod(FRIDAY, addDays(MONDAY, -10));
    expect(later && formatCalendarDate(later.from)).toBe("2026-12-07");
    expect(completedWeeksPeriod(FRIDAY, MONDAY)).toBeNull();
  });

  it("counts outings per log weekday, Monday first", () => {
    const saturday = addDays(MONDAY, -2);
    const counts = weekdayCounts(
      outingsOn(saturday, saturday, addDays(MONDAY, -7), MONDAY),
      completedWeeksPeriod(FRIDAY, null),
    );

    expect(counts).toEqual([1, 0, 0, 0, 0, 2, 0]);
    expect(busiestWeekday(counts)).toEqual({
      weekday: 6,
      outings: 2,
      share: 2 / 3,
    });
  });

  it("has no busiest weekday without an outing and takes the earliest on a tie", () => {
    expect(busiestWeekday([0, 0, 0, 0, 0, 0, 0])).toBeNull();
    expect(busiestWeekday([0, 2, 0, 0, 2, 0, 0])?.weekday).toBe(2);
    expect(weekdayCounts(outingsOn(MONDAY), null)).toEqual([
      0, 0, 0, 0, 0, 0, 0,
    ]);
  });
});
