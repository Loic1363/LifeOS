import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import { journeyProgress, weightJourney } from "./journey.js";

describe("journeyProgress", () => {
  it("is the share of the way from the journey start to the target", () => {
    expect(journeyProgress(111.5, 103, 80)).toBeCloseTo(0.26984127, 8);
    expect((journeyProgress(111.5, 103, 80) ?? 0) * 100).toBeCloseTo(26.98, 2);
  });

  it("is 0 at the start and 1 at the target", () => {
    expect(journeyProgress(111.5, 111.5, 80)).toBe(0);
    expect(journeyProgress(111.5, 80, 80)).toBe(1);
  });

  it("goes below 0 when the weight moves away and above 1 past the target", () => {
    expect(journeyProgress(100, 105, 80)).toBeCloseTo(-0.25, 9);
    expect(journeyProgress(100, 75, 80)).toBeCloseTo(1.25, 9);
  });

  it("works for a journey that gains weight", () => {
    expect(journeyProgress(60, 65, 70)).toBeCloseTo(0.5, 9);
  });

  it("is null when an input is missing", () => {
    expect(journeyProgress(null, 103, 80)).toBeNull();
    expect(journeyProgress(111.5, null, 80)).toBeNull();
    expect(journeyProgress(111.5, 103, null)).toBeNull();
  });

  it("is null when the journey starts on the target", () => {
    expect(journeyProgress(80, 82, 80)).toBeNull();
  });
});

describe("weightJourney", () => {
  const earliest = { date: unsafeCalendarDate(2026, 2, 1), weightKg: 111.5 };
  const latest = { date: unsafeCalendarDate(2026, 11, 12), weightKg: 103 };

  it("starts at the earliest logged weight", () => {
    expect(weightJourney(earliest, latest, 80)).toEqual({
      start: earliest,
      latest,
      targetWeightKg: 80,
      progress: journeyProgress(111.5, 103, 80),
    });
  });

  it("has no progress without a weight or without a target", () => {
    expect(weightJourney(null, null, 80).progress).toBeNull();
    expect(weightJourney(earliest, latest, null).progress).toBeNull();
  });
});
