import { describe, expect, it } from "vitest";
import {
  drinksParts,
  cupsParts,
  daysParts,
  formatAbv,
  formatDrinks,
  formatDrinksChange,
  formatDrinksOfMax,
  formatOrdinal,
  formatStandardUnits,
  formatCups,
  formatDateDifference,
  formatDays,
  formatDaysChange,
  formatKilocalories,
  formatKilocaloriesChange,
  formatPercentage,
  formatPercentageChange,
  formatScore,
  formatTimeRange,
  formatVolume,
  formatWeeklyWeightChange,
  formatWeight,
  formatWeightChange,
  formatWeightImpact,
  formatWeightImpactChange,
  formatWeightPath,
  formatKilometres,
  formatWeightRange,
  kilocaloriesParts,
  MINUS_SIGN,
  volumeParts,
  weightChangeParts,
  weightParts,
} from "./quantities";

describe("formatVolume", () => {
  it.each([
    [0, "0 cl"],
    [40, "4 cl"],
    [250, "25 cl"],
    [330, "33 cl"],
    [500, "50 cl"],
    [830, "83 cl"],
    [990, "99 cl"],
  ])("writes %d ml in centilitres", (millilitres, expected) => {
    expect(formatVolume(millilitres)).toBe(expected);
  });

  it.each([
    [125, "12.5 cl"],
    [375, "37.5 cl"],
    [995, "99.5 cl"],
    [999, "99.9 cl"],
  ])("keeps one decimal for %d ml when it is needed", (ml, expected) => {
    expect(formatVolume(ml)).toBe(expected);
  });

  it.each([
    [1000, "1 L"],
    [1500, "1.5 L"],
    [1330, "1.33 L"],
    [2000, "2 L"],
    [2750, "2.75 L"],
    [12000, "12 L"],
  ])("writes %d ml in litres without trailing zeros", (ml, expected) => {
    expect(formatVolume(ml)).toBe(expected);
  });

  it("rounds litres to two decimals", () => {
    expect(formatVolume(1125)).toBe("1.13 L");
    expect(formatVolume(1004)).toBe("1 L");
    expect(formatVolume(1335)).toBe("1.34 L");
  });

  it("gives the number and the unit separately", () => {
    expect(volumeParts(830)).toEqual({ value: "83", unit: "cl" });
    expect(volumeParts(1500)).toEqual({ value: "1.5", unit: "L" });
  });
});

describe("formatDrinks", () => {
  it("counts whole drinks, in the singular for one", () => {
    expect(formatDrinks(0)).toBe("0 drinks");
    expect(formatDrinks(1)).toBe("1 drink");
    expect(formatDrinks(3)).toBe("3 drinks");
  });

  it("gives the number and the unit separately", () => {
    expect(drinksParts(3)).toEqual({ value: "3", unit: "drinks" });
    expect(drinksParts(1)).toEqual({ value: "1", unit: "drink" });
  });

  it("sets the drinks against a max without calling the rest an allowance", () => {
    expect(formatDrinksOfMax(3, 7)).toBe("3 of 7 max");
    expect(formatDrinksOfMax(9, 7)).toBe("9 of 7 max");
    expect(formatDrinksOfMax(3, 7)).not.toMatch(/left/);
  });
});

describe("formatStandardUnits", () => {
  it.each([
    [8.580375, "≈ 8.6 standard units"],
    [0, "≈ 0 standard units"],
    [14.25, "≈ 14.3 standard units"],
    [0.96, "≈ 1 standard unit"],
  ])("rounds %d to one decimal as a secondary detail", (units, expected) => {
    expect(formatStandardUnits(units)).toBe(expected);
  });
});

describe("formatOrdinal", () => {
  it.each([
    [1, "1st"],
    [2, "2nd"],
    [3, "3rd"],
    [4, "4th"],
    [11, "11th"],
    [12, "12th"],
    [13, "13th"],
    [21, "21st"],
    [22, "22nd"],
    [53, "53rd"],
  ])("writes %d as %s", (count, expected) => {
    expect(formatOrdinal(count)).toBe(expected);
  });
});

describe("formatWeight", () => {
  it.each([
    [82.45, "82.45 kg"],
    [82.1, "82.1 kg"],
    [82, "82 kg"],
    [82.5, "82.5 kg"],
    [100.05, "100.05 kg"],
    [78.456, "78.46 kg"],
  ])("writes %d with two decimals at most", (kilograms, expected) => {
    expect(formatWeight(kilograms)).toBe(expected);
  });

  it("gives the number and the unit separately", () => {
    expect(weightParts(82.1)).toEqual({ value: "82.1", unit: "kg" });
  });
});

describe("formatWeightChange", () => {
  it("signs the change, with a true minus sign", () => {
    expect(formatWeightChange(0.35)).toBe("+0.35 kg");
    expect(formatWeightChange(-0.35)).toBe("−0.35 kg");
    expect(formatWeightChange(-1)).toBe("−1 kg");
    expect(formatWeightChange(0)).toBe("0 kg");
  });

  it("hides floating point noise", () => {
    expect(formatWeightChange(82.1 - 82.45)).toBe("−0.35 kg");
    expect(formatWeightChange(82.45 - 82.1)).toBe("+0.35 kg");
    expect(formatWeightChange(-0.001)).toBe("0 kg");
  });

  it("writes an impact on weight with one decimal, always", () => {
    expect(formatWeightImpact(0.3)).toBe("0.3 kg");
    expect(formatWeightImpact(1)).toBe("1.0 kg");
    expect(formatWeightImpact(0)).toBe("0.0 kg");
    expect(formatWeightImpact(0.349)).toBe("0.3 kg");
  });

  it("signs a change of weight with one decimal, except zero", () => {
    expect(formatWeightImpactChange(-1.2)).toBe("−1.2 kg");
    expect(formatWeightImpactChange(0.4)).toBe("+0.4 kg");
    expect(formatWeightImpactChange(2)).toBe("+2.0 kg");
    expect(formatWeightImpactChange(0)).toBe("0.0 kg");
    expect(formatWeightImpactChange(-0.04)).toBe("0.0 kg");
  });

  it("gives the signed number and the unit separately", () => {
    expect(weightChangeParts(-0.6)).toEqual({
      value: `${MINUS_SIGN}0.6`,
      unit: "kg",
    });
  });

  it("never writes a hyphen for a negative number", () => {
    expect(MINUS_SIGN).toBe("−");
    for (const text of [
      formatWeightChange(-0.35),
      formatWeeklyWeightChange(-0.41),
      formatDrinksChange(-2),
      formatKilocaloriesChange(-320),
      formatPercentage(-0.196),
      formatPercentageChange(-0.196),
      formatDaysChange(-2),
    ]) {
      expect(text).toContain(MINUS_SIGN);
      expect(text).not.toContain("-");
    }
  });
});

describe("formatWeeklyWeightChange", () => {
  it("writes kilograms per week, signed", () => {
    expect(formatWeeklyWeightChange(-0.41)).toBe("−0.41 kg/week");
    expect(formatWeeklyWeightChange(0.5)).toBe("+0.5 kg/week");
    expect(formatWeeklyWeightChange(-0.4149)).toBe("−0.41 kg/week");
    expect(formatWeeklyWeightChange(0)).toBe("0 kg/week");
  });
});

describe("formatWeightPath", () => {
  it("joins the steps of a weight journey", () => {
    expect(formatWeightPath([111.5, 101, 80])).toBe("111.5 → 101 → 80 kg");
    expect(formatWeightPath([111.5, 80])).toBe("111.5 → 80 kg");
  });
});

describe("formatDrinksChange", () => {
  it("signs the change and keeps the singular for one drink", () => {
    expect(formatDrinksChange(-2)).toBe("−2 drinks");
    expect(formatDrinksChange(1)).toBe("+1 drink");
    expect(formatDrinksChange(0)).toBe("0 drinks");
  });
});

describe("formatKilocalories", () => {
  it.each([
    [1760, "1,760 kcal"],
    [0, "0 kcal"],
    [999, "999 kcal"],
    [1000, "1,000 kcal"],
    [12345.6, "12,346 kcal"],
    [1234567, "1,234,567 kcal"],
  ])("writes %d with a thousands separator", (kilocalories, expected) => {
    expect(formatKilocalories(kilocalories)).toBe(expected);
  });

  it("gives the number and the unit separately", () => {
    expect(kilocaloriesParts(1760)).toEqual({ value: "1,760", unit: "kcal" });
  });

  it("signs a change", () => {
    expect(formatKilocaloriesChange(-1320)).toBe("−1,320 kcal");
    expect(formatKilocaloriesChange(320)).toBe("+320 kcal");
    expect(formatKilocaloriesChange(0.2)).toBe("0 kcal");
  });
});

describe("formatPercentage", () => {
  it.each([
    [0.27, "27 %"],
    [0.2698, "27 %"],
    [0.269, "26.9 %"],
    [0.2694, "26.9 %"],
    [0.005, "0.5 %"],
    [0, "0 %"],
    [1, "100 %"],
    [1.234, "123 %"],
    [0.9996, "100 %"],
  ])("writes the fraction %d without trailing zeros", (fraction, expected) => {
    expect(formatPercentage(fraction)).toBe(expected);
  });

  it("signs a change", () => {
    expect(formatPercentageChange(-0.196)).toBe("−19.6 %");
    expect(formatPercentageChange(0.5)).toBe("+50 %");
    expect(formatPercentageChange(2.345)).toBe("+235 %");
    expect(formatPercentageChange(0)).toBe("0 %");
  });
});

describe("formatDaysChange", () => {
  it("signs a number of days", () => {
    expect(formatDaysChange(1)).toBe("+1 day");
    expect(formatDaysChange(-3)).toBe("−3 days");
    expect(formatDaysChange(0)).toBe("0 days");
  });
});

describe("formatCups", () => {
  it("counts cups", () => {
    expect(formatCups(1)).toBe("1 cup");
    expect(formatCups(2)).toBe("2 cups");
    expect(formatCups(0)).toBe("0 cups");
    expect(cupsParts(3)).toEqual({ value: "3", unit: "cups" });
  });
});

describe("formatDays", () => {
  it("counts days", () => {
    expect(formatDays(1)).toBe("1 day");
    expect(formatDays(12)).toBe("12 days");
    expect(daysParts(0)).toEqual({ value: "0", unit: "days" });
  });
});

describe("formatAbv", () => {
  it("writes a percentage with one decimal at most", () => {
    expect(formatAbv(5)).toBe("5 %");
    expect(formatAbv(8.5)).toBe("8.5 %");
    expect(formatAbv(40)).toBe("40 %");
  });
});

describe("formatScore", () => {
  it("writes a score out of its highest value", () => {
    expect(formatScore(4, 5)).toBe("4/5");
  });
});

describe("formatTimeRange", () => {
  it("joins two times with an en dash and no spaces", () => {
    expect(formatTimeRange("22:00", "02:30")).toBe("22:00–02:30");
    expect(formatTimeRange("19:30", "23:45")).toBe("19:30–23:45");
  });
});

describe("formatWeightRange", () => {
  it("joins two weights with one decimal and an en dash", () => {
    expect(formatWeightRange(96.7749, 106.3408)).toBe("96.8–106.3 kg");
    expect(formatWeightRange(80, 82.04)).toBe("80–82 kg");
  });
});

describe("formatDateDifference", () => {
  it("names the target date itself", () => {
    expect(formatDateDifference(0)).toBe("on the target date");
  });

  it("counts days up to two weeks", () => {
    expect(formatDateDifference(-1)).toBe("1 day early");
    expect(formatDateDifference(9)).toBe("9 days late");
    expect(formatDateDifference(-14)).toBe("14 days early");
  });

  it("counts weeks up to about two months", () => {
    expect(formatDateDifference(15)).toBe("2 weeks late");
    expect(formatDateDifference(-59)).toBe("8 weeks early");
  });

  it("counts months beyond", () => {
    expect(formatDateDifference(-60)).toBe("2 months early");
    expect(formatDateDifference(-165)).toBe("5 months early");
    expect(formatDateDifference(-200)).toBe("7 months early");
    expect(formatDateDifference(400)).toBe("13 months late");
  });
});

describe("formatKilometres", () => {
  it("writes kilometres with one decimal at most", () => {
    expect(formatKilometres(20)).toBe("20 km");
    expect(formatKilometres(18.4)).toBe("18.4 km");
    expect(formatKilometres(25.55)).toBe("25.6 km");
  });
});
