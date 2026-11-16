import { describe, expect, it } from "vitest";
import {
  averageText,
  formatInsightValue,
  valueText,
} from "./insight-values.js";

describe("formatInsightValue", () => {
  it("writes scores and levels as whole numbers", () => {
    expect(formatInsightValue(79, "score")).toBe("79");
    expect(formatInsightValue(59.6, "score")).toBe("60");
  });

  it("writes durations in hours and minutes", () => {
    expect(formatInsightValue(22260, "duration")).toBe("6 h 11 min");
    expect(formatInsightValue(25200, "duration")).toBe("7 h");
    expect(formatInsightValue(2880, "duration")).toBe("48 min");
  });

  it("groups steps and kilocalories by thousands", () => {
    expect(formatInsightValue(12480, "steps")).toBe("12,480 steps");
    expect(formatInsightValue(1, "steps")).toBe("1 step");
    expect(formatInsightValue(9870.4, "steps")).toBe("9,870 steps");
    expect(formatInsightValue(1240.4, "kilocalories")).toBe("1,240 kcal");
  });

  it("writes distances in metres under a kilometre, then kilometres", () => {
    expect(formatInsightValue(850, "distance")).toBe("850 m");
    expect(formatInsightValue(10000, "distance")).toBe("10 km");
    expect(formatInsightValue(24460, "distance")).toBe("24.5 km");
  });

  it("writes heart rates in beats per minute", () => {
    expect(formatInsightValue(52, "heartRate")).toBe("52 bpm");
    expect(formatInsightValue(55.4, "heartRate")).toBe("55 bpm");
  });

  it("counts drinks, days and cups, with one decimal for an average", () => {
    expect(formatInsightValue(1, "drinks")).toBe("1 drink");
    expect(formatInsightValue(9, "drinks")).toBe("9 drinks");
    expect(formatInsightValue(5, "days")).toBe("5 days");
    expect(formatInsightValue(1, "days")).toBe("1 day");
    expect(formatInsightValue(2, "cups")).toBe("2 cups");
    expect(formatInsightValue(1.66, "cups")).toBe("1.7 cups");
  });

  it("writes volumes in centilitres under a litre, then litres", () => {
    expect(formatInsightValue(330, "volume")).toBe("33 cl");
    expect(formatInsightValue(2250, "volume")).toBe("2.25 L");
    expect(formatInsightValue(1000, "volume")).toBe("1 L");
  });

  it("writes weights and loads in kilograms", () => {
    expect(formatInsightValue(101, "weight")).toBe("101 kg");
    expect(formatInsightValue(100.75, "weight")).toBe("100.75 kg");
    expect(formatInsightValue(100.912, "weight")).toBe("100.91 kg");
    expect(formatInsightValue(1200, "load")).toBe("1,200 kg");
    expect(formatInsightValue(1187.5, "load")).toBe("1,187.5 kg");
  });

  it("writes repetitions and holds", () => {
    expect(formatInsightValue(114, "reps")).toBe("114 reps");
    expect(formatInsightValue(1, "reps")).toBe("1 rep");
    expect(formatInsightValue(45, "hold")).toBe("45 s");
    expect(formatInsightValue(125, "hold")).toBe("2 min 05 s");
  });
});

describe("valueText", () => {
  it("separates the number from its unit", () => {
    expect(valueText(12480, "steps")).toEqual({
      figure: "12,480",
      unit: " steps",
    });
    expect(valueText(52, "heartRate")).toEqual({ figure: "52", unit: " bpm" });
    expect(valueText(79, "score")).toEqual({ figure: "79", unit: "" });
  });

  it("keeps a duration whole", () => {
    expect(valueText(28080, "duration")).toEqual({
      figure: "7 h 48 min",
      unit: "",
    });
    expect(valueText(125, "hold")).toEqual({ figure: "2 min 05 s", unit: "" });
  });
});

describe("averageText", () => {
  it("rounds an average weight to a tenth and an average load to a kilogram", () => {
    expect(averageText(100.912, "weight")).toEqual({
      figure: "100.9",
      unit: " kg",
    });
    expect(averageText(923.33, "load")).toEqual({ figure: "923", unit: " kg" });
  });

  it("writes every other average as a value", () => {
    expect(averageText(9870.4, "steps")).toEqual(valueText(9870.4, "steps"));
    expect(averageText(1860, "volume")).toEqual({ figure: "1.86", unit: " L" });
  });
});
