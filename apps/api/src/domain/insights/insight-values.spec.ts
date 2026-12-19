import { describe, expect, it } from "vitest";
import {
  averageText,
  formatInsightValue,
  valueText,
} from "./insight-values.js";

describe("formatInsightValue", () => {
  it("writes scores and levels as whole numbers", () => {
    expect(formatInsightValue(79, "score", "en")).toBe("79");
    expect(formatInsightValue(59.6, "score", "en")).toBe("60");
  });

  it("writes durations in hours and minutes", () => {
    expect(formatInsightValue(22260, "duration", "en")).toBe("6 h 11 min");
    expect(formatInsightValue(25200, "duration", "en")).toBe("7 h");
    expect(formatInsightValue(2880, "duration", "en")).toBe("48 min");
  });

  it("groups steps and kilocalories by thousands", () => {
    expect(formatInsightValue(12480, "steps", "en")).toBe("12,480 steps");
    expect(formatInsightValue(1, "steps", "en")).toBe("1 step");
    expect(formatInsightValue(9870.4, "steps", "en")).toBe("9,870 steps");
    expect(formatInsightValue(1240.4, "kilocalories", "en")).toBe("1,240 kcal");
  });

  it("writes distances in metres under a kilometre, then kilometres", () => {
    expect(formatInsightValue(850, "distance", "en")).toBe("850 m");
    expect(formatInsightValue(10000, "distance", "en")).toBe("10 km");
    expect(formatInsightValue(24460, "distance", "en")).toBe("24.5 km");
  });

  it("writes heart rates in beats per minute", () => {
    expect(formatInsightValue(52, "heartRate", "en")).toBe("52 bpm");
    expect(formatInsightValue(55.4, "heartRate", "en")).toBe("55 bpm");
  });

  it("counts drinks, days and cups, with one decimal for an average", () => {
    expect(formatInsightValue(1, "drinks", "en")).toBe("1 drink");
    expect(formatInsightValue(9, "drinks", "en")).toBe("9 drinks");
    expect(formatInsightValue(5, "days", "en")).toBe("5 days");
    expect(formatInsightValue(1, "days", "en")).toBe("1 day");
    expect(formatInsightValue(2, "cups", "en")).toBe("2 cups");
    expect(formatInsightValue(1.66, "cups", "en")).toBe("1.7 cups");
  });

  it("writes volumes in centilitres under a litre, then litres", () => {
    expect(formatInsightValue(330, "volume", "en")).toBe("33 cl");
    expect(formatInsightValue(2250, "volume", "en")).toBe("2.25 L");
    expect(formatInsightValue(1000, "volume", "en")).toBe("1 L");
  });

  it("writes weights and loads in kilograms", () => {
    expect(formatInsightValue(101, "weight", "en")).toBe("101 kg");
    expect(formatInsightValue(100.75, "weight", "en")).toBe("100.75 kg");
    expect(formatInsightValue(100.912, "weight", "en")).toBe("100.91 kg");
    expect(formatInsightValue(1200, "load", "en")).toBe("1,200 kg");
    expect(formatInsightValue(1187.5, "load", "en")).toBe("1,187.5 kg");
  });

  it("writes repetitions and holds", () => {
    expect(formatInsightValue(114, "reps", "en")).toBe("114 reps");
    expect(formatInsightValue(1, "reps", "en")).toBe("1 rep");
    expect(formatInsightValue(45, "hold", "en")).toBe("45 s");
    expect(formatInsightValue(125, "hold", "en")).toBe("2 min 05 s");
  });
});

describe("valueText", () => {
  it("separates the number from its unit", () => {
    expect(valueText(12480, "steps", "en")).toEqual({
      figure: "12,480",
      unit: " steps",
    });
    expect(valueText(52, "heartRate", "en")).toEqual({
      figure: "52",
      unit: " bpm",
    });
    expect(valueText(79, "score", "en")).toEqual({ figure: "79", unit: "" });
  });

  it("keeps a duration whole", () => {
    expect(valueText(28080, "duration", "en")).toEqual({
      figure: "7 h 48 min",
      unit: "",
    });
    expect(valueText(125, "hold", "en")).toEqual({
      figure: "2 min 05 s",
      unit: "",
    });
  });
});

describe("averageText", () => {
  it("rounds an average weight to a tenth and an average load to a kilogram", () => {
    expect(averageText(100.912, "weight", "en")).toEqual({
      figure: "100.9",
      unit: " kg",
    });
    expect(averageText(923.33, "load", "en")).toEqual({
      figure: "923",
      unit: " kg",
    });
  });

  it("writes every other average as a value", () => {
    expect(averageText(9870.4, "steps", "en")).toEqual(
      valueText(9870.4, "steps", "en"),
    );
    expect(averageText(1860, "volume", "en")).toEqual({
      figure: "1.86",
      unit: " L",
    });
  });
});
