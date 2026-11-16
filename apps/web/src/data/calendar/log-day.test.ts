import { describe, expect, it } from "vitest";
import { minuteOfDay, minuteOfLogDay, timeOfMinute } from "./log-day";

describe("minuteOfDay", () => {
  it("counts the minutes since midnight", () => {
    expect(minuteOfDay("00:00")).toBe(0);
    expect(minuteOfDay("09:54")).toBe(594);
    expect(minuteOfDay("23:59")).toBe(1439);
  });
});

describe("minuteOfLogDay", () => {
  it("places a time before five after the evening of its log day", () => {
    expect(minuteOfLogDay("01:00")).toBe(1500);
    expect(minuteOfLogDay("04:59")).toBe(1739);
    expect(minuteOfLogDay("01:00")).toBeGreaterThan(minuteOfLogDay("23:00"));
  });

  it("leaves a time from five onwards where it is", () => {
    expect(minuteOfLogDay("05:00")).toBe(300);
    expect(minuteOfLogDay("21:15")).toBe(1275);
  });
});

describe("timeOfMinute", () => {
  it("writes a minute of the day on 24 hours", () => {
    expect(timeOfMinute(594)).toBe("09:54");
    expect(timeOfMinute(0)).toBe("00:00");
  });

  it("wraps past midnight", () => {
    expect(timeOfMinute(1500)).toBe("01:00");
    expect(timeOfMinute(1440)).toBe("00:00");
  });
});
