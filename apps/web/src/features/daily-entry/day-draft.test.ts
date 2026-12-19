import { dayInputSchema } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { dayResponse } from "../../../test/fake-api";
import {
  draftOf,
  isAbvText,
  isWeightText,
  parseDecimal,
  toSentDay,
  type DayDraft,
} from "./day-draft";
import {
  addServing,
  canAddServing,
  groupServings,
  lineKey,
  linesOfType,
  quantityOf,
  removeServing,
  toSentServings,
  type DrinkLine,
} from "./drink-lines";
import { fieldKeys, toFieldErrors } from "./field-errors";
import { englishWording } from "../../style";

const DAY = "2026-11-10";
const BEER_HALF = { type: "beer", sizeMl: 500, abvPercent: 5 } as const;
const BEER_STRONG = { type: "beer", sizeMl: 330, abvPercent: 8.5 } as const;
const COFFEE = { type: "coffee", sizeMl: null, abvPercent: null } as const;
const WATER = { type: "water", sizeMl: 250, abvPercent: null } as const;

const EMPTY_DRAFT: DayDraft = draftOf(dayResponse(DAY), englishWording);

describe("drink lines", () => {
  it("groups identical servings into one line, in catalog order", () => {
    const day = dayResponse(DAY, {
      drinks: [
        { type: "beer", quantity: 2 },
        { type: "coffee", quantity: 1 },
        { type: "beer", sizeMl: 330, quantity: 1, abvPercent: 8.5 },
        { type: "beer", quantity: 1 },
        { type: "water", quantity: 4 },
        { type: "coffee", quantity: 1 },
      ],
    });

    expect(groupServings(day.drinks)).toEqual([
      { ...WATER, quantity: 4 },
      { ...COFFEE, quantity: 2 },
      { ...BEER_HALF, quantity: 3 },
      { ...BEER_STRONG, quantity: 1 },
    ]);
  });

  it("keeps servings with different sizes or ABVs apart", () => {
    const lines = [
      BEER_HALF,
      BEER_STRONG,
      { ...BEER_HALF, abvPercent: 6 },
    ].reduce<readonly DrinkLine[]>(
      (current, identity) => addServing(current, identity),
      [],
    );

    expect(lines).toHaveLength(3);
    expect(new Set(lines.map(lineKey)).size).toBe(3);
    expect(linesOfType(lines, "beer")).toHaveLength(3);
    expect(linesOfType(lines, "wine")).toEqual([]);
  });

  it("adds and removes one serving at a time", () => {
    const one = addServing([], BEER_HALF);
    const two = addServing(one, BEER_HALF);

    expect(quantityOf(two, BEER_HALF)).toBe(2);
    expect(quantityOf(removeServing(two, BEER_HALF), BEER_HALF)).toBe(1);
    expect(removeServing(one, BEER_HALF)).toEqual([]);
    expect(removeServing([], BEER_HALF)).toEqual([]);
    expect(quantityOf(two, BEER_STRONG)).toBe(0);
  });

  it("stops at 50 servings per line", () => {
    const full = [{ ...BEER_HALF, quantity: 50 }];

    expect(canAddServing(full, BEER_HALF)).toBe(false);
    expect(addServing(full, BEER_HALF)).toBe(full);
    expect(canAddServing(full, BEER_STRONG)).toBe(true);
  });

  it("sends grouped servings that the contract accepts", () => {
    const { servings, lineKeys } = toSentServings([
      { ...BEER_STRONG, quantity: 1 },
      { ...COFFEE, quantity: 2 },
      { ...BEER_HALF, quantity: 3 },
    ]);

    expect(servings).toEqual([
      { type: "coffee", sizeMl: null, abvPercent: null, quantity: 2 },
      { type: "beer", sizeMl: 500, abvPercent: 5, quantity: 3 },
      { type: "beer", sizeMl: 330, abvPercent: 8.5, quantity: 1 },
    ]);
    expect(lineKeys).toEqual([
      lineKey(COFFEE),
      lineKey(BEER_HALF),
      lineKey(BEER_STRONG),
    ]);
    expect(dayInputSchema.safeParse({ drinks: servings }).success).toBe(true);
  });

  it("splits a line above 50 so that it can still be saved", () => {
    const { servings, lineKeys } = toSentServings([
      { ...WATER, quantity: 120 },
    ]);

    expect(servings.map((serving) => serving.quantity)).toEqual([50, 50, 20]);
    expect(lineKeys).toEqual([lineKey(WATER), lineKey(WATER), lineKey(WATER)]);
  });
});

describe("draftOf", () => {
  it("starts empty for a day nothing was written in", () => {
    expect(EMPTY_DRAFT).toEqual({
      weight: "",
      drinks: [],
      drinkTimes: { beer: [], wine: [], spirits: [] },
      outings: [],
      mood: null,
      energy: null,
      memo: "",
    });
  });

  it("mirrors a filled day", () => {
    const draft = draftOf(
      dayResponse(DAY, {
        weightKg: 82.45,
        drinks: [{ type: "beer", quantity: 3 }],
        drinkTimes: { beer: ["2026-11-10T19:05:00.000Z"] },
        outings: [
          { description: "Shopping", people: ["Romain", "Sarah"] },
          { description: "Birthday", start: "22:00", end: "02:30" },
        ],
        mood: 4,
        energy: 2,
        memo: "Late",
      }),
      englishWording,
    );

    expect(draft).toEqual({
      weight: "82.45",
      drinks: [{ ...BEER_HALF, quantity: 3 }],
      drinkTimes: {
        beer: ["2026-11-10T19:05:00.000Z"],
        wine: [],
        spirits: [],
      },
      outings: [
        {
          key: 0,
          description: "Shopping",
          savedDescription: "Shopping",
          start: "",
          end: "",
          people: "Romain, Sarah",
          completedPeople: "Romain, Sarah",
        },
        {
          key: 1,
          description: "Birthday",
          savedDescription: "Birthday",
          start: "22:00",
          end: "02:30",
          people: "",
          completedPeople: "",
        },
      ],
      mood: 4,
      energy: 2,
      memo: "Late",
    });
  });
});

describe("toSentDay", () => {
  it("sends an empty day as empty fields", () => {
    expect(toSentDay(EMPTY_DRAFT).input).toEqual({
      weightKg: null,
      drinks: [],
      drinkTimes: { beer: [], wine: [], spirits: [] },
      outings: [],
      mood: null,
      energy: null,
      memo: null,
    });
    expect(toSentDay(EMPTY_DRAFT).outingKeys).toEqual([]);
  });

  it("sends the recorded drink times with the day", () => {
    const day = dayResponse(DAY, {
      drinks: [{ type: "wine", quantity: 2 }],
      drinkTimes: {
        wine: ["2026-11-10T19:05:00.000Z", "2026-11-10T20:40:00.000Z"],
      },
    });

    expect(toSentDay(draftOf(day, englishWording)).input.drinkTimes).toEqual(
      day.drinkTimes,
    );
  });

  it("round-trips a filled day", () => {
    const day = dayResponse(DAY, {
      weightKg: 82.45,
      drinks: [
        { type: "coffee", quantity: 2 },
        { type: "beer", quantity: 3 },
      ],
      outings: [
        {
          description: "Shopping at Rive Gauche",
          start: "13:00",
          end: "16:00",
          people: ["Romain", "Sarah"],
        },
        { description: "Birthday", start: "22:00", end: "02:30" },
      ],
      mood: 4,
      energy: 2,
      memo: "Late",
    });

    const { input, outingKeys } = toSentDay(draftOf(day, englishWording));

    expect(outingKeys).toEqual([0, 1]);

    expect(dayResponse(DAY, input)).toEqual(day);
  });

  it("reads a weight typed with a comma or a point", () => {
    expect(toSentDay({ ...EMPTY_DRAFT, weight: "82,45" }).input.weightKg).toBe(
      82.45,
    );
    expect(toSentDay({ ...EMPTY_DRAFT, weight: "82.1" }).input.weightKg).toBe(
      82.1,
    );
    expect(toSentDay({ ...EMPTY_DRAFT, weight: "." }).input.weightKg).toBe(
      null,
    );
  });

  it("sends the outings that have a description and holds the others back, keeping the rest of the day", () => {
    const outings = [
      {
        key: 0,
        description: "Dinner",
        savedDescription: "Dinner",
        start: "",
        end: "",
        people: "",
        completedPeople: "",
      },
      {
        key: 1,
        description: "   ",
        savedDescription: "",
        start: "22:00",
        end: "",
        people: "Romain",
        completedPeople: "Romain",
      },
      {
        key: 2,
        description: "Party",
        savedDescription: "Party",
        start: "22:00",
        end: "02:30",
        people: "Romain,  sarah , romain",
        completedPeople: "Romain,  sarah , romain",
      },
    ];

    const sent = toSentDay({ ...EMPTY_DRAFT, weight: "82", outings });

    expect(sent.input).toMatchObject({
      weightKg: 82,
      outings: [
        { description: "Dinner", start: null, end: null, people: [] },
        {
          description: "Party",
          start: "22:00",
          end: "02:30",
          people: ["Romain", "sarah"],
        },
      ],
    });
    expect(sent.outingKeys).toEqual([0, 2]);
    expect(dayInputSchema.safeParse(sent.input).success).toBe(true);
  });
});

describe("typed numbers", () => {
  it("accepts a weight with two decimals at most", () => {
    for (const text of ["", "8", "82", "82.", "82,4", "82.45", "120.5"]) {
      expect(isWeightText(text), text).toBe(true);
    }
    for (const text of ["82.456", "1000", "8a", "-82", "82..4", " 82"]) {
      expect(isWeightText(text), text).toBe(false);
    }
  });

  it("accepts an ABV with one decimal at most", () => {
    for (const text of ["", "5", "8.5", "8,5", "40", "12."]) {
      expect(isAbvText(text), text).toBe(true);
    }
    for (const text of ["8.55", "100", "x", "-5"]) {
      expect(isAbvText(text), text).toBe(false);
    }
  });

  it("parses decimals and treats an empty text as nothing", () => {
    expect(parseDecimal("8,5")).toBe(8.5);
    expect(parseDecimal("82.")).toBe(82);
    expect(parseDecimal("")).toBeNull();
    expect(parseDecimal(",")).toBeNull();
  });
});

describe("toFieldErrors", () => {
  const lineKeys = [lineKey(COFFEE), lineKey(BEER_HALF)];

  it("puts each issue on the field it belongs to", () => {
    expect(
      toFieldErrors(
        [
          { path: "weightKg", message: "Too big" },
          { path: "outings.0.description", message: "Too long" },
          {
            path: "outings.1.start",
            message: "an end time needs a start time",
          },
          { path: "outings.1.end", message: "must differ from the start" },
          { path: "outings.1.people.2", message: "Too long a name" },
          { path: "outings.1", message: "Unknown field" },
          { path: "outings", message: "Too many outings" },
          { path: "outings.9.description", message: "Unknown outing" },
          { path: "mood", message: "Too big" },
          { path: "energy", message: "Too small" },
          { path: "memo", message: "Too long" },
        ],
        lineKeys,
        [4, 7],
        englishWording,
      ),
    ).toEqual({
      [fieldKeys.weight]: "Too big",
      [fieldKeys.outing(4, "description")]: "Too long",
      [fieldKeys.outing(7, "start")]: "an end time needs a start time",
      [fieldKeys.outing(7, "end")]: "must differ from the start",
      [fieldKeys.outing(7, "people")]: "Too long a name",
      [fieldKeys.outing(7, "description")]: "Unknown field",
      [fieldKeys.outings]: "Too many outings",
      [fieldKeys.mood]: "Too big",
      [fieldKeys.energy]: "Too small",
      [fieldKeys.memo]: "Too long",
    });
  });

  it("puts a serving issue on the line that was sent at that position", () => {
    expect(
      toFieldErrors(
        [{ path: "drinks.1.abvPercent", message: "Too big" }],
        lineKeys,
        [],
        englishWording,
      ),
    ).toEqual({ [fieldKeys.drinkLine(lineKey(BEER_HALF))]: "Too big" });
  });

  it("falls back to the section or the day for anything else", () => {
    expect(
      toFieldErrors(
        [
          { path: "drinks", message: "Too many" },
          { path: "drinks.7.quantity", message: "Unknown line" },
          { path: "date", message: "must not be in the future" },
          { path: "", message: "Unexpected token" },
        ],
        lineKeys,
        [],
        englishWording,
      ),
    ).toEqual({
      [fieldKeys.drinks]: "Too many",
      [fieldKeys.day]: "must not be in the future",
    });
  });

  it("keeps the first message of a field", () => {
    expect(
      toFieldErrors(
        [
          { path: "weightKg", message: "first" },
          { path: "weightKg", message: "second" },
        ],
        [],
        [],
        englishWording,
      ),
    ).toEqual({ [fieldKeys.weight]: "first" });
  });
});
