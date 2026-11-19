import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import { ageOn, birthdayIn, birthdayOf, isBirthday } from "./birthday.js";

const day = (year: number, month: number, date: number) =>
  unsafeCalendarDate(year, month, date);

describe("a birthday", () => {
  it("is the month and the day of the birth date", () => {
    expect(birthdayOf(day(1990, 6, 15))).toEqual({ month: 6, day: 15 });
  });

  it("falls on the same day every year", () => {
    expect(birthdayIn(2026, { month: 6, day: 15 })).toEqual(day(2026, 6, 15));
    expect(isBirthday(day(2026, 6, 15), { month: 6, day: 15 })).toBe(true);
    expect(isBirthday(day(2026, 6, 14), { month: 6, day: 15 })).toBe(false);
  });

  it("of 29 February falls on 28 February in a year without it", () => {
    const leapDay = { month: 2, day: 29 };

    expect(birthdayIn(2024, leapDay)).toEqual(day(2024, 2, 29));
    expect(birthdayIn(2026, leapDay)).toEqual(day(2026, 2, 28));
    expect(birthdayIn(2100, leapDay)).toEqual(day(2100, 2, 28));
    expect(isBirthday(day(2026, 2, 28), leapDay)).toBe(true);
    expect(isBirthday(day(2024, 2, 28), leapDay)).toBe(false);
    expect(isBirthday(day(2024, 2, 29), leapDay)).toBe(true);
  });
});

describe("ageOn", () => {
  it("counts the whole years, the birthday included", () => {
    const born = day(1990, 6, 15);

    expect(ageOn(born, day(2026, 6, 14))).toBe(35);
    expect(ageOn(born, day(2026, 6, 15))).toBe(36);
    expect(ageOn(born, day(2026, 11, 18))).toBe(36);
  });

  it("is zero during the first year, from the day of birth", () => {
    expect(ageOn(day(2026, 11, 18), day(2026, 11, 18))).toBe(0);
    expect(ageOn(day(2025, 11, 19), day(2026, 11, 18))).toBe(0);
    expect(ageOn(day(2025, 11, 18), day(2026, 11, 18))).toBe(1);
  });

  it("turns a year older on 28 February for a 29 February birth, in a year without it", () => {
    const born = day(2000, 2, 29);

    expect(ageOn(born, day(2026, 2, 27))).toBe(25);
    expect(ageOn(born, day(2026, 2, 28))).toBe(26);
    expect(ageOn(born, day(2028, 2, 28))).toBe(27);
    expect(ageOn(born, day(2028, 2, 29))).toBe(28);
  });
});
