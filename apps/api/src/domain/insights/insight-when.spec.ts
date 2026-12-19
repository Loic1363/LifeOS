import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import { shortDate, whenOf } from "./insight-when.js";

const TODAY = unsafeCalendarDate(2026, 11, 16);
const YESTERDAY = unsafeCalendarDate(2026, 11, 15);
const THURSDAY = unsafeCalendarDate(2026, 11, 12);

describe("shortDate", () => {
  it("is the day and the short English month", () => {
    expect(shortDate(THURSDAY, "en")).toBe("12 Nov");
    expect(shortDate(unsafeCalendarDate(2026, 1, 3), "en")).toBe("3 Jan");
  });
});

describe("whenOf", () => {
  it("names the night of today last night, and an older one by its date", () => {
    expect(whenOf("night", TODAY, TODAY, "en")).toBe("last night");
    expect(whenOf("night", YESTERDAY, TODAY, "en")).toBe("on 15 Nov");
  });

  it("names today, yesterday, then the date", () => {
    expect(whenOf("day", TODAY, TODAY, "en")).toBe("today");
    expect(whenOf("day", YESTERDAY, TODAY, "en")).toBe("yesterday");
    expect(whenOf("day", THURSDAY, TODAY, "en")).toBe("on 12 Nov");
    expect(whenOf("weighIn", TODAY, TODAY, "en")).toBe("today");
    expect(whenOf("weighIn", THURSDAY, TODAY, "en")).toBe("on 12 Nov");
  });

  it("names this week, last week, then the week number", () => {
    expect(whenOf("week", TODAY, TODAY, "en")).toBe("this week");
    expect(whenOf("week", unsafeCalendarDate(2026, 11, 9), TODAY, "en")).toBe(
      "last week",
    );
    expect(whenOf("week", unsafeCalendarDate(2026, 11, 2), TODAY, "en")).toBe(
      "in week 45",
    );
  });

  it("reads the week of any of its days", () => {
    expect(whenOf("week", YESTERDAY, TODAY, "en")).toBe("last week");
    expect(whenOf("week", TODAY, unsafeCalendarDate(2026, 11, 22), "en")).toBe(
      "this week",
    );
  });
});
