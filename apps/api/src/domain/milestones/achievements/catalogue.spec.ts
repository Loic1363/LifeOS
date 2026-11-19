import { describe, expect, it } from "vitest";
import { catalogueFaultMessage, parseCatalogue } from "./catalogue.js";

const DISTANCE = {
  id: "running-distance",
  family: "running-distance",
  category: "running",
  name: "Distance run",
  description: "Kilometres run in total.",
  tiers: [25, 100, 300, 1000, 2500],
};

const FIRST_10K = {
  id: "first-10k",
  family: "longest-run",
  category: "running",
  name: "First 10 km",
  description: "A run of 10 km.",
  tiers: [10],
};

function faultsOf(content: unknown): readonly string[] {
  const parsed = parseCatalogue(content);
  return parsed.ok ? [] : parsed.issues.map(catalogueFaultMessage);
}

describe("parseCatalogue", () => {
  it("reads an achievement with five tiers from bronze to diamond", () => {
    const parsed = parseCatalogue([DISTANCE]);

    expect(parsed).toEqual({
      ok: true,
      value: [
        {
          ...DISTANCE,
          tiers: [
            { tier: "bronze", threshold: 25 },
            { tier: "silver", threshold: 100 },
            { tier: "gold", threshold: 300 },
            { tier: "platinum", threshold: 1000 },
            { tier: "diamond", threshold: 2500 },
          ],
          parameters: {},
        },
      ],
    });
  });

  it("reads an achievement with one tier, gold unless the file names it", () => {
    const parsed = parseCatalogue([
      FIRST_10K,
      { ...FIRST_10K, id: "first-5k", tiers: [5], tier: "bronze" },
    ]);

    expect(parsed.ok && parsed.value.map((entry) => entry.tiers)).toEqual([
      [{ tier: "gold", threshold: 10 }],
      [{ tier: "bronze", threshold: 5 }],
    ]);
  });

  it("reads the parameters of the family", () => {
    const parsed = parseCatalogue([
      {
        ...FIRST_10K,
        id: "dry-friday-13",
        family: "alcohol-free-days",
        category: "drinks",
        tiers: [1],
        parameters: { weekday: "friday", dayOfMonth: 13 },
      },
      {
        ...FIRST_10K,
        id: "dry-birthday-week",
        family: "alcohol-free-periods",
        category: "drinks",
        tiers: [1],
        parameters: { period: "week", around: null },
      },
    ]);

    expect(parsed.ok && parsed.value.map((entry) => entry.parameters)).toEqual([
      { weekday: "friday", dayOfMonth: 13 },
      { period: "week", around: null },
    ]);
  });

  it("accepts the birthday as the day a dry week is around, and nowhere else", () => {
    const birthdayWeek = {
      ...FIRST_10K,
      id: "dry-birthday-week",
      family: "alcohol-free-periods",
      category: "drinks",
      tiers: [1],
      parameters: { period: "week", around: "birthday" },
    };

    expect(faultsOf([birthdayWeek])).toEqual([]);
    expect(
      faultsOf([
        { ...birthdayWeek, parameters: { period: "week", around: "soon" } },
        {
          ...birthdayWeek,
          id: "dry-birthday",
          family: "alcohol-free-days",
          parameters: { monthDay: "birthday" },
        },
      ]),
    ).toEqual([
      'achievements catalogue, entry 1 "dry-birthday-week": parameter "around" must be a day of the year as MM-DD, "birthday", or null',
      'achievements catalogue, entry 2 "dry-birthday": parameter "monthDay" must be a day of the year as MM-DD',
    ]);
  });

  it("names the entry whose tiers are not five increasing numbers or one number", () => {
    expect(
      faultsOf([
        DISTANCE,
        { ...FIRST_10K, id: "longest-run", tiers: [5, 10, 10, 21.1, 42.2] },
      ]),
    ).toEqual([
      'achievements catalogue, entry 2 "longest-run": tiers must be five increasing numbers, or one number',
    ]);
    expect(faultsOf([{ ...DISTANCE, tiers: [1, 2, 3] }])).toHaveLength(1);
    expect(faultsOf([{ ...DISTANCE, tiers: [0] }])).toHaveLength(1);
    expect(faultsOf([{ ...DISTANCE, tiers: "many" }])).toHaveLength(1);
  });

  it("refuses an unknown family, an unknown category and an id used twice", () => {
    const faults = faultsOf([
      DISTANCE,
      { ...DISTANCE, family: "steps" },
      { ...FIRST_10K, category: "body" },
    ]);

    expect(faults).toHaveLength(3);
    expect(faults[0]).toMatch(
      /^achievements catalogue, entry 2 "running-distance": family must be one of running-distance, /,
    );
    expect(faults[1]).toBe(
      'achievements catalogue, entry 2 "running-distance": id is already used by an earlier entry',
    );
    expect(faults[2]).toMatch(
      /^achievements catalogue, entry 3 "first-10k": category must be one of running, sleep, /,
    );
  });

  it("refuses a parameter the family does not know and a value of the wrong kind", () => {
    expect(
      faultsOf([
        { ...DISTANCE, parameters: { minKm: 10 } },
        {
          ...FIRST_10K,
          family: "runs",
          parameters: { minKm: "ten", holiday: "easter" },
        },
      ]),
    ).toEqual([
      'achievements catalogue, entry 1 "running-distance": parameter "minKm" is not known to the family "running-distance"',
      'achievements catalogue, entry 2 "first-10k": parameter "minKm" must be a number of 0 or more',
      expect.stringMatching(
        /^achievements catalogue, entry 2 "first-10k": parameter "holiday" must be one of any, new-years-day, /,
      ),
    ]);
  });

  it("refuses a missing text, a malformed id, an unknown field and a tier on five tiers", () => {
    expect(
      faultsOf([
        { ...DISTANCE, name: " ", tier: "gold", colour: "red" },
        { ...FIRST_10K, id: "First 10k", description: 12 },
        { ...FIRST_10K, id: "first-5k", tier: "wood" },
        "running",
      ]),
    ).toEqual([
      'achievements catalogue, entry 1 "running-distance": unknown field "colour"',
      'achievements catalogue, entry 1 "running-distance": name must be a text',
      'achievements catalogue, entry 1 "running-distance": tier is only for an achievement with one number in tiers',
      'achievements catalogue, entry 2 "First 10k": id must be lower-case words joined by hyphens, at most 80 characters',
      'achievements catalogue, entry 2 "First 10k": description must be a text',
      'achievements catalogue, entry 3 "first-5k": tier must be one of bronze, silver, gold, platinum, diamond',
      "achievements catalogue, entry 4: must be an object",
    ]);
  });

  it("refuses a file that is not a list", () => {
    expect(faultsOf({ achievements: [] })).toEqual([
      "achievements catalogue: must be a list of achievements",
    ]);
  });

  it("accepts an empty list", () => {
    expect(parseCatalogue([])).toEqual({ ok: true, value: [] });
  });
});
