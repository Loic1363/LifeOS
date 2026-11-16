import { describe, expect, it } from "vitest";
import type { Validated } from "../validation/issue.js";
import {
  OUTING_DESCRIPTION_MAX_LENGTH,
  type Outing,
  type OutingDraft,
  createOuting,
  createOutings,
  latestOutingEndMinute,
  outingEndMinuteOfLogDay,
  outingEndText,
  outingEndsNextDay,
  outingStartText,
} from "./outing.js";

function draft(overrides: Partial<OutingDraft> = {}): OutingDraft {
  return {
    description: "Dinner with Anne",
    start: null,
    end: null,
    people: [],
    ...overrides,
  };
}

function outing(overrides: Partial<OutingDraft> = {}) {
  return createOuting(draft(overrides), ["outings", "0"]);
}

function issues(result: Validated<unknown>) {
  return result.ok
    ? []
    : result.issues.map((issue) => ({
        path: [...issue.path],
        message: issue.message,
      }));
}

function stored(overrides: Partial<Outing> = {}): Outing {
  return {
    description: "Bar",
    startMinute: null,
    endMinute: null,
    people: [],
    ...overrides,
  };
}

describe("the description of an outing", () => {
  it("is required", () => {
    expect(issues(outing({ description: "" }))).toEqual([
      {
        path: ["outings", "0", "description"],
        message: "must be between 1 and 120 characters",
      },
    ]);
  });

  it("accepts 120 characters and refuses 121", () => {
    expect(
      outing({ description: "x".repeat(OUTING_DESCRIPTION_MAX_LENGTH) }).ok,
    ).toBe(true);
    expect(
      outing({ description: "x".repeat(OUTING_DESCRIPTION_MAX_LENGTH + 1) }).ok,
    ).toBe(false);
  });

  it("is trimmed, and blank space alone is not a description", () => {
    expect(outing({ description: "  Concert  " })).toEqual({
      ok: true,
      value: stored({ description: "Concert" }),
    });
    expect(outing({ description: "   " }).ok).toBe(false);
  });
});

describe("the times of an outing", () => {
  it("accepts an outing without any time", () => {
    expect(outing()).toEqual({
      ok: true,
      value: stored({ description: "Dinner with Anne" }),
    });
  });

  it("accepts a start alone", () => {
    expect(outing({ start: "13:00" })).toEqual({
      ok: true,
      value: stored({ description: "Dinner with Anne", startMinute: 780 }),
    });
  });

  it("refuses an end without a start", () => {
    expect(issues(outing({ end: "16:00" }))).toEqual([
      {
        path: ["outings", "0", "start"],
        message: "an end time needs a start time",
      },
    ]);
  });

  it("accepts a daytime outing that ends after its start on the same day", () => {
    const result = outing({ start: "13:00", end: "16:00" });

    expect(result).toEqual({
      ok: true,
      value: stored({
        description: "Dinner with Anne",
        startMinute: 780,
        endMinute: 960,
      }),
    });
    expect(result.ok && outingEndsNextDay(result.value)).toBe(false);
  });

  it("places an end earlier than the start on the next calendar day", () => {
    const result = outing({ start: "22:00", end: "01:30" });

    expect(result).toEqual({
      ok: true,
      value: stored({
        description: "Dinner with Anne",
        startMinute: 1320,
        endMinute: 1530,
      }),
    });
    expect(result.ok && outingEndsNextDay(result.value)).toBe(true);
    expect(result.ok && outingEndText(result.value)).toBe("01:30");
  });

  it("places an end one minute before the start almost a day later", () => {
    const result = outing({ start: "10:00", end: "09:59" });

    expect(result.ok && result.value.endMinute).toBe(600 + 1439);
  });

  it("refuses an end equal to the start", () => {
    expect(issues(outing({ start: "20:00", end: "20:00" }))).toEqual([
      { path: ["outings", "0", "end"], message: "must differ from the start" },
    ]);
  });

  it("refuses a malformed time once, on its own field", () => {
    expect(issues(outing({ start: "25:00", end: "23:00" }))).toEqual([
      {
        path: ["outings", "0", "start"],
        message: "must be a time of day in HH:MM format",
      },
    ]);
    expect(issues(outing({ start: "20:00", end: "8pm" }))).toEqual([
      {
        path: ["outings", "0", "end"],
        message: "must be a time of day in HH:MM format",
      },
    ]);
  });
});

describe("the people of an outing", () => {
  it("are kept in order, trimmed, each once whatever the case or the accents", () => {
    expect(
      outing({ people: [" Romain ", "Zoé", "romain", "ZOE", "Sarah"] }),
    ).toEqual({
      ok: true,
      value: stored({
        description: "Dinner with Anne",
        people: ["Romain", "Zoé", "Sarah"],
      }),
    });
  });

  it("refuse an empty name and a name of 41 characters", () => {
    expect(issues(outing({ people: ["Romain", "  "] }))).toEqual([
      {
        path: ["outings", "0", "people", "1"],
        message: "must be between 1 and 40 characters",
      },
    ]);
    expect(outing({ people: ["x".repeat(40)] }).ok).toBe(true);
    expect(outing({ people: ["x".repeat(41)] }).ok).toBe(false);
  });

  it("are twelve at most", () => {
    const names = Array.from(
      { length: 13 },
      (_, index) => `Person ${String(index)}`,
    );

    expect(outing({ people: names.slice(0, 12) }).ok).toBe(true);
    expect(issues(outing({ people: names }))).toEqual([
      {
        path: ["outings", "0", "people"],
        message: "must name at most 12 people",
      },
    ]);
  });
});

describe("the outings of a day", () => {
  it("are none for an empty list", () => {
    expect(createOutings([], ["outings"])).toEqual({ ok: true, value: [] });
  });

  it("keep their order", () => {
    const result = createOutings(
      [
        draft({ description: "Shopping", start: "13:00", end: "16:00" }),
        draft({ description: "Bar", start: "22:00", end: "01:00" }),
      ],
      ["outings"],
    );

    expect(result.ok && result.value.map((entry) => entry.description)).toEqual(
      ["Shopping", "Bar"],
    );
  });

  it("point at the outing that is wrong by its position", () => {
    expect(
      issues(
        createOutings(
          [draft(), draft({ description: "" }), draft({ end: "10:00" })],
          ["outings"],
        ),
      ).map((issue) => issue.path.join(".")),
    ).toEqual(["outings.1.description", "outings.2.start"]);
  });

  it("are twenty at most", () => {
    const twenty = Array.from({ length: 20 }, () => draft());

    expect(createOutings(twenty, ["outings"]).ok).toBe(true);
    expect(issues(createOutings([...twenty, draft()], ["outings"]))).toEqual([
      { path: ["outings"], message: "must hold at most 20 outings" },
    ]);
  });
});

describe("reading an outing", () => {
  it("gives no time text for an outing without times", () => {
    expect(outingStartText(stored())).toBeNull();
    expect(outingEndText(stored())).toBeNull();
    expect(outingEndsNextDay(stored())).toBe(false);
  });

  it("gives the times of day of its start and end", () => {
    const night = stored({ startMinute: 1320, endMinute: 1530 });

    expect(outingStartText(night)).toBe("22:00");
    expect(outingEndText(night)).toBe("01:30");
  });
});

describe("latestOutingEndMinute", () => {
  it("is nothing without an outing or without an end", () => {
    expect(latestOutingEndMinute([])).toBeNull();
    expect(
      latestOutingEndMinute([stored(), stored({ startMinute: 780 })]),
    ).toBeNull();
  });

  it("is the latest end among the outings, whatever their order", () => {
    expect(
      latestOutingEndMinute([
        stored({ startMinute: 1320, endMinute: 1530 }),
        stored({ startMinute: 780, endMinute: 960 }),
        stored(),
      ]),
    ).toBe(1530);
    expect(
      latestOutingEndMinute([
        stored({ startMinute: 780, endMinute: 960 }),
        stored({ startMinute: 1140, endMinute: 1380 }),
      ]),
    ).toBe(1380);
  });

  it("counts an outing that starts before five on the next calendar date", () => {
    expect(
      latestOutingEndMinute([
        stored({ startMinute: 1140, endMinute: 1425 }),
        stored({ startMinute: 60, endMinute: 210 }),
      ]),
    ).toBe(24 * 60 + 210);
    expect(
      latestOutingEndMinute([stored({ startMinute: 300, endMinute: 360 })]),
    ).toBe(360);
  });
});

describe("outingEndMinuteOfLogDay", () => {
  it("is nothing without an end", () => {
    expect(outingEndMinuteOfLogDay(stored())).toBeNull();
    expect(outingEndMinuteOfLogDay(stored({ startMinute: 60 }))).toBeNull();
  });

  it("is the end as stored for a start from five onwards", () => {
    expect(
      outingEndMinuteOfLogDay(stored({ startMinute: 1320, endMinute: 1530 })),
    ).toBe(1530);
  });

  it("is a day later for a start before five", () => {
    expect(
      outingEndMinuteOfLogDay(
        stored({ startMinute: 4 * 60 + 59, endMinute: 6 * 60 }),
      ),
    ).toBe(24 * 60 + 6 * 60);
  });
});
