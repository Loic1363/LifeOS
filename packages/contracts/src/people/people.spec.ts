import { describe, expect, it } from "vitest";
import {
  PEOPLE_SEEN_WINDOW_DAYS,
  peopleResponseSchema,
  peopleSeenQuerySchema,
  peopleSeenResponseSchema,
  personNameSchema,
} from "./people.js";

describe("personNameSchema", () => {
  it("accepts a name of 1 to 40 characters", () => {
    expect(personNameSchema.parse("Zoé")).toBe("Zoé");
    expect(personNameSchema.safeParse("x".repeat(40)).success).toBe(true);
    expect(personNameSchema.safeParse("").success).toBe(false);
    expect(personNameSchema.safeParse("x".repeat(41)).success).toBe(false);
  });
});

describe("peopleResponseSchema", () => {
  it("lists the known people with their identifier and name", () => {
    const response = {
      people: [
        { id: 1, name: "Romain" },
        { id: 2, name: "Sarah" },
      ],
    };

    expect(peopleResponseSchema.parse(response)).toEqual(response);
    expect(peopleResponseSchema.parse({ people: [] })).toEqual({ people: [] });
  });

  it("refuses a person without a name or with an unknown field", () => {
    expect(
      peopleResponseSchema.safeParse({ people: [{ id: 1 }] }).success,
    ).toBe(false);
    expect(
      peopleResponseSchema.safeParse({
        people: [{ id: 1, name: "Romain", outings: 4 }],
      }).success,
    ).toBe(false);
  });
});

describe("peopleSeenQuerySchema", () => {
  it("accepts a calendar date or nothing", () => {
    expect(peopleSeenQuerySchema.parse({})).toEqual({});
    expect(peopleSeenQuerySchema.parse({ date: "2026-11-15" })).toEqual({
      date: "2026-11-15",
    });
    expect(peopleSeenQuerySchema.safeParse({ date: "15/11" }).success).toBe(
      false,
    );
    expect(peopleSeenQuerySchema.safeParse({ days: 30 }).success).toBe(false);
  });
});

describe("peopleSeenResponseSchema", () => {
  it("gives each person seen in the window with a number of outings", () => {
    const response = {
      from: "2026-10-17",
      to: "2026-11-15",
      people: [
        { name: "Romain", outings: 4 },
        { name: "Sarah", outings: 1 },
      ],
    };

    expect(peopleSeenResponseSchema.parse(response)).toEqual(response);
    expect(PEOPLE_SEEN_WINDOW_DAYS).toBe(30);
  });

  it("refuses a person seen on no outing", () => {
    expect(
      peopleSeenResponseSchema.safeParse({
        from: "2026-10-17",
        to: "2026-11-15",
        people: [{ name: "Romain", outings: 0 }],
      }).success,
    ).toBe(false);
  });
});
