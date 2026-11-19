import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import {
  BIRTH_DATE_IN_FUTURE_MESSAGE,
  BIRTH_DATE_TOO_EARLY_MESSAGE,
  DISPLAY_NAME_MESSAGE,
  INITIAL_PROFILE,
  type ProfileDraft,
  ageOf,
  birthdayOfProfile,
  createProfile,
} from "./profile.js";

const TODAY = unsafeCalendarDate(2026, 11, 18);

const DRAFT: ProfileDraft = {
  displayName: "Loïc",
  birthDate: "1990-06-15",
  heightCm: 182,
};

function issuesOf(draft: ProfileDraft) {
  const created = createProfile(draft, TODAY);
  return created.ok ? [] : created.issues;
}

describe("createProfile", () => {
  it("keeps a name, a birth date and a height", () => {
    expect(createProfile(DRAFT, TODAY)).toEqual({
      ok: true,
      value: {
        displayName: "Loïc",
        birthDate: unsafeCalendarDate(1990, 6, 15),
        heightCm: 182,
      },
    });
  });

  it("accepts a profile without a birth date and without a height", () => {
    expect(
      createProfile(
        { displayName: "Loïc", birthDate: null, heightCm: null },
        TODAY,
      ),
    ).toEqual({ ok: true, value: INITIAL_PROFILE });
  });

  it("trims the display name", () => {
    const created = createProfile({ ...DRAFT, displayName: "  Loïc  " }, TODAY);

    expect(created.ok && created.value.displayName).toBe("Loïc");
  });

  it("accepts a display name of 1 to 40 characters once trimmed", () => {
    expect(issuesOf({ ...DRAFT, displayName: "L" })).toEqual([]);
    expect(issuesOf({ ...DRAFT, displayName: "a".repeat(40) })).toEqual([]);
    expect(issuesOf({ ...DRAFT, displayName: ` ${"a".repeat(40)} ` })).toEqual(
      [],
    );
  });

  it("refuses a blank display name and one above 40 characters", () => {
    const refused = [{ path: ["displayName"], message: DISPLAY_NAME_MESSAGE }];

    expect(issuesOf({ ...DRAFT, displayName: "" })).toEqual(refused);
    expect(issuesOf({ ...DRAFT, displayName: "   " })).toEqual(refused);
    expect(issuesOf({ ...DRAFT, displayName: "a".repeat(41) })).toEqual(
      refused,
    );
  });

  it("accepts a birth date from 1900-01-01 to today", () => {
    expect(issuesOf({ ...DRAFT, birthDate: "1900-01-01" })).toEqual([]);
    expect(issuesOf({ ...DRAFT, birthDate: "2026-11-18" })).toEqual([]);
  });

  it("refuses a birth date before 1900, after today, or that does not exist", () => {
    expect(issuesOf({ ...DRAFT, birthDate: "1899-12-31" })).toEqual([
      { path: ["birthDate"], message: BIRTH_DATE_TOO_EARLY_MESSAGE },
    ]);
    expect(issuesOf({ ...DRAFT, birthDate: "2026-11-19" })).toEqual([
      { path: ["birthDate"], message: BIRTH_DATE_IN_FUTURE_MESSAGE },
    ]);
    expect(issuesOf({ ...DRAFT, birthDate: "1990-02-30" })).toEqual([
      { path: ["birthDate"], message: "must be an existing calendar date" },
    ]);
    expect(issuesOf({ ...DRAFT, birthDate: "15/06/1990" })).toEqual([
      {
        path: ["birthDate"],
        message: "must be a calendar date in YYYY-MM-DD format",
      },
    ]);
  });

  it("accepts a height from 50 to 260 cm and refuses the rest", () => {
    const refused = [
      {
        path: ["heightCm"],
        message: "heightCm must be a whole number between 50 and 260",
      },
    ];

    expect(issuesOf({ ...DRAFT, heightCm: 50 })).toEqual([]);
    expect(issuesOf({ ...DRAFT, heightCm: 260 })).toEqual([]);
    expect(issuesOf({ ...DRAFT, heightCm: 49 })).toEqual(refused);
    expect(issuesOf({ ...DRAFT, heightCm: 261 })).toEqual(refused);
    expect(issuesOf({ ...DRAFT, heightCm: 181.5 })).toEqual(refused);
  });

  it("reports every field that is wrong", () => {
    expect(
      issuesOf({ displayName: " ", birthDate: "2030-01-01", heightCm: 10 }).map(
        (issue) => issue.path,
      ),
    ).toEqual([["displayName"], ["birthDate"], ["heightCm"]]);
  });
});

describe("the age and the birthday of a profile", () => {
  it("come from the birth date", () => {
    const profile = { birthDate: unsafeCalendarDate(1990, 6, 15) };

    expect(ageOf(profile, TODAY)).toBe(36);
    expect(birthdayOfProfile(profile)).toEqual({ month: 6, day: 15 });
  });

  it("do not exist without a birth date", () => {
    expect(ageOf(INITIAL_PROFILE, TODAY)).toBeNull();
    expect(birthdayOfProfile(INITIAL_PROFILE)).toBeNull();
  });
});
