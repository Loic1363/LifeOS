import { describe, expect, it } from "vitest";
import { averagesOver, slotHeading, slotLabel, slotsOf } from "./day-slots";
import { englishWording } from "../../style";

const FRIDAY_27_NOVEMBER = 27;
const DAYS = Array.from(
  { length: 12 },
  (_, day) => new Date(2026, 10, FRIDAY_27_NOVEMBER + day),
);

describe("slotsOf", () => {
  it("gives one slot per day", () => {
    expect(slotsOf(DAYS, "day")).toHaveLength(12);
  });

  it("cuts weeks on Monday and months on the first", () => {
    expect(
      slotsOf(DAYS, "week").map(({ first, count }) => [first, count]),
    ).toEqual([
      [0, 3],
      [3, 7],
      [10, 2],
    ]);
    expect(
      slotsOf(DAYS, "month").map(({ first, count }) => [first, count]),
    ).toEqual([
      [0, 4],
      [4, 8],
    ]);
  });
});

describe("averagesOver", () => {
  it("averages the known days, from half of the days on", () => {
    const values = [1, null, 3, 4, 4, 4, 8, null, null, null, 6, null];

    expect(averagesOver(values, slotsOf(DAYS, "week"))).toEqual([2, 5, 6]);
    expect(
      averagesOver([1, null, null], slotsOf(DAYS.slice(0, 3), "week")),
    ).toEqual([null]);
  });

  it("keeps the value of a day, zero included", () => {
    expect(
      averagesOver([0, null, 5], slotsOf(DAYS.slice(0, 3), "day")),
    ).toEqual([0, null, 5]);
  });
});

describe("the words of a slot", () => {
  it("name the day, the week or the month, and say it is an average", () => {
    const [, week] = slotsOf(DAYS, "week");
    const [day] = slotsOf(DAYS, "day");
    const [, month] = slotsOf(DAYS, "month");
    if (week === undefined || day === undefined || month === undefined) {
      throw new Error("A slot is missing");
    }

    expect(slotHeading(day, "day", englishWording)).toBe("Fri 27 Nov 2026");
    expect(slotHeading(week, "week", englishWording)).toBe(
      "30 Nov – 6 Dec, daily average",
    );
    expect(slotHeading(month, "month", englishWording)).toBe(
      "Dec 2026, daily average",
    );
    expect(slotLabel(week, "week", true, englishWording)).toBe("30 Nov");
    expect(slotLabel(month, "month", true, englishWording)).toBe("Dec 2026");
    expect(slotLabel(month, "month", false, englishWording)).toBe("Dec");
  });
});
