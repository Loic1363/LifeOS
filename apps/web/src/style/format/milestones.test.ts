import { describe, expect, it } from "vitest";
import {
  formatCapitalized,
  formatCountOf,
  formatWholeNumber,
  formatXp,
  formatXpGain,
  formatXpOfLevel,
} from "./milestones";

describe("milestone formats", () => {
  it("writes whole numbers with a separator for thousands", () => {
    expect(formatWholeNumber(11160)).toBe("11,160");
    expect(formatWholeNumber(660)).toBe("660");
    expect(formatWholeNumber(0)).toBe("0");
  });

  it("writes experience, alone, within a level and as a gain", () => {
    expect(formatXp(3000)).toBe("3,000 XP");
    expect(formatXpOfLevel(2340, 3000)).toBe("2,340 / 3,000 XP");
    expect(formatXpGain(84)).toBe("+84 XP");
  });

  it("writes a count out of a total", () => {
    expect(formatCountOf(23, 104)).toBe("23 of 104");
    expect(formatCountOf(1200, 3500)).toBe("1,200 of 3,500");
  });

  it("capitalizes the first letter only", () => {
    expect(formatCapitalized("first clothes and a tool")).toBe(
      "First clothes and a tool",
    );
    expect(formatCapitalized("")).toBe("");
  });
});
