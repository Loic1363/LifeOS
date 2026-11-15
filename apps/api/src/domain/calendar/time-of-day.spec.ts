import { describe, expect, it } from "vitest";
import {
  MINUTES_PER_DAY,
  fallsOnNextDay,
  formatMinuteOfDay,
  parseMinuteOfDay,
} from "./time-of-day.js";

describe("parseMinuteOfDay", () => {
  it.each([
    ["00:00", 0],
    ["04:59", 299],
    ["05:00", 300],
    ["21:30", 1290],
    ["23:59", 1439],
  ])("reads %s as minute %i", (text, minute) => {
    expect(parseMinuteOfDay(text, ["start"])).toEqual({
      ok: true,
      value: minute,
    });
  });

  it.each(["24:00", "23:60", "9:30", "0930", "09:3", "", "nine"])(
    "refuses %s",
    (text) => {
      expect(parseMinuteOfDay(text, ["start"])).toEqual({
        ok: false,
        issues: [
          {
            path: ["start"],
            message: "must be a time of day in HH:MM format",
          },
        ],
      });
    },
  );
});

describe("formatMinuteOfDay", () => {
  it.each([
    [0, "00:00"],
    [299, "04:59"],
    [1439, "23:59"],
  ])("writes minute %i as %s", (minute, text) => {
    expect(formatMinuteOfDay(minute)).toBe(text);
  });

  it("wraps a minute that falls on the next day", () => {
    expect(formatMinuteOfDay(MINUTES_PER_DAY)).toBe("00:00");
    expect(formatMinuteOfDay(MINUTES_PER_DAY + 90)).toBe("01:30");
    expect(formatMinuteOfDay(2 * MINUTES_PER_DAY - 1)).toBe("23:59");
  });
});

describe("fallsOnNextDay", () => {
  it("separates the minutes of the day from the ones after it", () => {
    expect(fallsOnNextDay(MINUTES_PER_DAY - 1)).toBe(false);
    expect(fallsOnNextDay(MINUTES_PER_DAY)).toBe(true);
  });
});
