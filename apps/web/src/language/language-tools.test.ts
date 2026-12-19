import { describe, expect, it } from "vitest";
import { dateWordsOf, isLanguage, LANGUAGE_NAMES, toolsOf } from ".";

const drink = { one: "drink", several: "drinks" };
const verre = { one: "verre", several: "verres" };

describe("the languages", () => {
  it("are written each in its own language", () => {
    expect(LANGUAGE_NAMES).toEqual({ en: "English", fr: "Français" });
    expect(isLanguage("fr")).toBe(true);
    expect(isLanguage("de")).toBe(false);
  });
});

describe("numbers", () => {
  it("follow the language: the point or the comma, and the thousands", () => {
    expect(toolsOf("en").figure(1234.5)).toBe("1234.5");
    expect(toolsOf("en").grouped(1234.5)).toBe("1,234.5");
    expect(toolsOf("fr").figure(1234.5)).toBe("1\u202f234,5");
    expect(toolsOf("fr").grouped(12345678)).toBe("12\u202f345\u202f678");
    expect(toolsOf("fr").fixed(2, 1)).toBe("2,0");
  });

  it("never write a negative zero", () => {
    expect(toolsOf("en").figure(-0)).toBe("0");
    expect(toolsOf("fr").grouped(-0)).toBe("0");
  });
});

describe("plurals", () => {
  it("follow the rules of each language", () => {
    expect([0, 1, 1.5, 2].map((n) => toolsOf("en").count(n, drink))).toEqual([
      "0 drinks",
      "1 drink",
      "1.5 drinks",
      "2 drinks",
    ]);
    expect(
      [0, 1, 1.5, 2, 1_000_000].map((n) => toolsOf("fr").count(n, verre)),
    ).toEqual([
      "0 verre",
      "1 verre",
      "1,5 verre",
      "2 verres",
      "1\u202f000\u202f000 verres",
    ]);
  });
});

describe("the words of dates", () => {
  it("come from the platform in both languages", () => {
    const saturday = new Date(2026, 11, 19);
    const french = dateWordsOf("fr");

    expect(french.weekday(saturday)).toBe("sam.");
    expect(french.weekdayInFull(saturday)).toBe("samedi");
    expect(french.month(saturday)).toBe("déc.");
    expect(french.monthInFull(saturday)).toBe("décembre");
    expect(french.weekdaysInFullFromMonday[0]).toBe("lundi");
    expect(dateWordsOf("en").weekdaysFromMonday).toEqual([
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
    ]);
  });

  it("write the first day of a month in the French way", () => {
    expect(dateWordsOf("fr").dayOfMonth(new Date(2026, 11, 1))).toBe("1er");
    expect(dateWordsOf("en").dayOfMonth(new Date(2026, 11, 1))).toBe("1");
  });
});
