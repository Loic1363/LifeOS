import { describe, expect, it } from "vitest";
import { daysSince, periodsSince } from "./tracked-periods";

const WEEKS = [
  { isoWeek: "2026-W46", from: "2026-11-09", to: "2026-11-15" },
  { isoWeek: "2026-W47", from: "2026-11-16", to: "2026-11-22" },
  { isoWeek: "2026-W48", from: "2026-11-23", to: "2026-11-29" },
];
const DAYS = [
  { date: "2026-11-25" },
  { date: "2026-11-26" },
  { date: "2026-11-27" },
];

describe("periodsSince", () => {
  it("keeps every period when the category was never reset", () => {
    expect(periodsSince(WEEKS, null)).toBe(WEEKS);
    expect(periodsSince(WEEKS, undefined)).toBe(WEEKS);
  });

  it("starts at the week that holds the start date", () => {
    expect(
      periodsSince(WEEKS, "2026-11-27").map((week) => week.isoWeek),
    ).toEqual(["2026-W48"]);
    expect(
      periodsSince(WEEKS, "2026-11-22").map((week) => week.isoWeek),
    ).toEqual(["2026-W47", "2026-W48"]);
  });
});

describe("daysSince", () => {
  it("starts on the start date", () => {
    expect(daysSince(DAYS, "2026-11-26")).toEqual(DAYS.slice(1));
    expect(daysSince(DAYS, null)).toBe(DAYS);
  });
});
