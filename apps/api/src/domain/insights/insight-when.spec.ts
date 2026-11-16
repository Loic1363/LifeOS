import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import { shortDate, whenOf } from "./insight-when.js";

const TODAY = unsafeCalendarDate(2026, 11, 16);
const YESTERDAY = unsafeCalendarDate(2026, 11, 15);
const THURSDAY = unsafeCalendarDate(2026, 11, 12);

describe("shortDate", () => {
  it("is the day and the short English month", () => {
    expect(shortDate(THURSDAY)).toBe("12 Nov");
    expect(shortDate(unsafeCalendarDate(2026, 1, 3))).toBe("3 Jan");
  });
});

describe("whenOf", () => {
  it("names the night of today last night, and an older one by its date", () => {
    expect(whenOf("night", TODAY, TODAY)).toBe("last night");
    expect(whenOf("night", YESTERDAY, TODAY)).toBe("on 15 Nov");
  });

  it("names today, yesterday, then the date", () => {
    expect(whenOf("day", TODAY, TODAY)).toBe("today");
    expect(whenOf("day", YESTERDAY, TODAY)).toBe("yesterday");
    expect(whenOf("day", THURSDAY, TODAY)).toBe("on 12 Nov");
    expect(whenOf("weighIn", TODAY, TODAY)).toBe("today");
    expect(whenOf("weighIn", THURSDAY, TODAY)).toBe("on 12 Nov");
  });

  it("names this week, last week, then the week number", () => {
    expect(whenOf("week", TODAY, TODAY)).toBe("this week");
    expect(whenOf("week", unsafeCalendarDate(2026, 11, 9), TODAY)).toBe(
      "last week",
    );
    expect(whenOf("week", unsafeCalendarDate(2026, 11, 2), TODAY)).toBe(
      "in week 45",
    );
  });

  it("reads the week of any of its days", () => {
    expect(whenOf("week", YESTERDAY, TODAY)).toBe("last week");
    expect(whenOf("week", TODAY, unsafeCalendarDate(2026, 11, 22))).toBe(
      "this week",
    );
  });
});
