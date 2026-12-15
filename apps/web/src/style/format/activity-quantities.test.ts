import { describe, expect, it } from "vitest";
import {
  distanceParts,
  durationParts,
  formatCountChange,
  formatPointsOutOf,
  formatDistance,
  formatDuration,
  formatHeartRate,
  formatPace,
  formatSteps,
  formatWholeKilometres,
  kilometresParts,
  stepsParts,
} from "./quantities";

describe("kilometresParts", () => {
  it("gives the kilometres with one decimal at most, apart from the unit", () => {
    expect(kilometresParts(18.44)).toEqual({ value: "18.4", unit: "km" });
    expect(kilometresParts(20)).toEqual({ value: "20", unit: "km" });
  });
});

describe("formatDuration", () => {
  it("writes hours and minutes", () => {
    expect(formatDuration(7 * 3600 + 12 * 60)).toBe("7 h 12 min");
    expect(formatDuration(7 * 3600 + 12 * 60 + 29)).toBe("7 h 12 min");
    expect(formatDuration(7 * 3600 + 12 * 60 + 30)).toBe("7 h 13 min");
  });

  it("drops the empty part", () => {
    expect(formatDuration(45 * 60)).toBe("45 min");
    expect(formatDuration(8 * 3600)).toBe("8 h");
    expect(formatDuration(0)).toBe("0 min");
    expect(formatDuration(3599.6)).toBe("1 h");
  });

  it("gives the parts for figures", () => {
    expect(durationParts(5400)).toEqual([
      { value: "1", unit: "h" },
      { value: "30", unit: "min" },
    ]);
  });
});

describe("formatPace", () => {
  it("writes minutes and seconds per kilometre", () => {
    expect(formatPace(322)).toBe("5:22 /km");
    expect(formatPace(322.58)).toBe("5:23 /km");
    expect(formatPace(305)).toBe("5:05 /km");
  });

  it("carries rounded seconds into the minutes", () => {
    expect(formatPace(359.6)).toBe("6:00 /km");
  });
});

describe("formatDistance", () => {
  it("writes metres below a kilometre", () => {
    expect(formatDistance(850)).toBe("850 m");
    expect(formatDistance(849.6)).toBe("850 m");
    expect(formatDistance(0)).toBe("0 m");
  });

  it("writes kilometres with one decimal at most", () => {
    expect(formatDistance(8200)).toBe("8.2 km");
    expect(formatDistance(8249)).toBe("8.2 km");
    expect(formatDistance(10000)).toBe("10 km");
    expect(formatDistance(999.6)).toBe("1 km");
    expect(distanceParts(21097)).toEqual({ value: "21.1", unit: "km" });
  });
});

describe("formatWholeKilometres", () => {
  it("rounds to whole kilometres and groups thousands", () => {
    expect(formatWholeKilometres(14_187_740)).toBe("14,188 km");
    expect(formatWholeKilometres(613_740)).toBe("614 km");
    expect(formatWholeKilometres(0)).toBe("0 km");
  });
});

describe("formatSteps", () => {
  it("groups thousands", () => {
    expect(formatSteps(9842)).toBe("9,842 steps");
    expect(formatSteps(12345678)).toBe("12,345,678 steps");
    expect(formatSteps(1)).toBe("1 step");
    expect(stepsParts(980.4)).toEqual({ value: "980", unit: "steps" });
  });
});

describe("formatHeartRate", () => {
  it("writes beats per minute", () => {
    expect(formatHeartRate(52)).toBe("52 bpm");
    expect(formatHeartRate(147.6)).toBe("148 bpm");
  });
});

describe("formatCountChange", () => {
  it("signs a whole change", () => {
    expect(formatCountChange(6)).toBe("+6");
    expect(formatCountChange(-2)).toBe("−2");
    expect(formatCountChange(0.3)).toBe("0");
  });
});

describe("formatPointsOutOf", () => {
  it("writes points against their maximum", () => {
    expect(formatPointsOutOf(236, 400)).toBe("236 / 400");
    expect(formatPointsOutOf(0, 300)).toBe("0 / 300");
  });
});
