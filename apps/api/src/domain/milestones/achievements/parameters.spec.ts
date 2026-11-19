import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../../calendar/calendar-date.js";
import {
  DAY_FILTER_RULES,
  HOLIDAY_KEYS,
  dayFilterOf,
  flagOf,
  numberOf,
  parameterFault,
  parseMonthDay,
  textOf,
  textsOf,
} from "./parameters.js";

describe("parseMonthDay", () => {
  it("reads a day of the year", () => {
    expect(parseMonthDay("02-29")).toEqual({ month: 2, day: 29 });
    expect(parseMonthDay("12-31")).toEqual({ month: 12, day: 31 });
  });

  it("refuses a day that does not exist and another format", () => {
    expect(parseMonthDay("02-30")).toBeNull();
    expect(parseMonthDay("13-01")).toBeNull();
    expect(parseMonthDay("1-1")).toBeNull();
    expect(parseMonthDay("2026-01-01")).toBeNull();
  });
});

describe("parameterFault", () => {
  it("checks a number against its bounds", () => {
    expect(parameterFault({ kind: "number", minimum: 0 }, 10)).toBeNull();
    expect(parameterFault({ kind: "number", minimum: 1 }, 0)).toBe(
      "must be a number of 1 or more",
    );
    expect(
      parameterFault({ kind: "number", minimum: 1, maximum: 12 }, 13),
    ).toBe("must be a number from 1 to 12");
    expect(parameterFault({ kind: "number", minimum: 0 }, "10")).not.toBeNull();
  });

  it("checks a choice, a day of the year and a flag", () => {
    const choice = { kind: "choice", options: ["week", "month"] } as const;

    expect(parameterFault(choice, "week")).toBeNull();
    expect(parameterFault(choice, "year")).toBe("must be one of week, month");
    expect(
      parameterFault({ kind: "monthDay", mayBeMissing: false }, "07-21"),
    ).toBeNull();
    expect(
      parameterFault({ kind: "monthDay", mayBeMissing: false }, null),
    ).toBe("must be a day of the year as MM-DD");
    expect(
      parameterFault({ kind: "monthDay", mayBeMissing: true }, null),
    ).toBeNull();
    expect(parameterFault({ kind: "flag" }, true)).toBeNull();
    expect(parameterFault({ kind: "flag" }, "yes")).toBe(
      "must be true or false",
    );
  });
});

describe("a day of the year that may be the birthday", () => {
  const rule = {
    kind: "monthDay",
    mayBeMissing: true,
    mayBeBirthday: true,
  } as const;
  const fault = 'must be a day of the year as MM-DD, "birthday", or null';

  it("accepts a day of the year, the birthday and nothing", () => {
    expect(parameterFault(rule, "07-21")).toBeNull();
    expect(parameterFault(rule, "birthday")).toBeNull();
    expect(parameterFault(rule, null)).toBeNull();
  });

  it("refuses another text, a day that does not exist and another kind of value", () => {
    expect(parameterFault(rule, "Birthday")).toBe(fault);
    expect(parameterFault(rule, "02-30")).toBe(fault);
    expect(parameterFault(rule, 21)).toBe(fault);
  });

  it("is refused where the rule does not allow the birthday", () => {
    expect(
      parameterFault({ kind: "monthDay", mayBeMissing: true }, "birthday"),
    ).toBe("must be a day of the year as MM-DD, or null");
    expect(
      parameterFault({ kind: "monthDay", mayBeMissing: false }, "birthday"),
    ).toBe("must be a day of the year as MM-DD");
  });

  it("names the birthday alone when the day may not be missing", () => {
    expect(
      parameterFault(
        { kind: "monthDay", mayBeMissing: false, mayBeBirthday: true },
        null,
      ),
    ).toBe('must be a day of the year as MM-DD, or "birthday"');
  });
});

describe("a list of choices", () => {
  const rule = { kind: "choices", options: ["pushUp", "plank"] } as const;
  const fault = "must be a list of one or more of pushUp, plank, each once";

  it("accepts one or more of the options, each once", () => {
    expect(parameterFault(rule, ["pushUp"])).toBeNull();
    expect(parameterFault(rule, ["plank", "pushUp"])).toBeNull();
  });

  it("refuses an empty list, a repeat, an unknown option and a single text", () => {
    expect(parameterFault(rule, [])).toBe(fault);
    expect(parameterFault(rule, ["pushUp", "pushUp"])).toBe(fault);
    expect(parameterFault(rule, ["pushUp", "jump"])).toBe(fault);
    expect(parameterFault(rule, "pushUp")).toBe(fault);
  });

  it("is read as a list, or as nothing", () => {
    expect(textsOf({ exercises: ["pushUp", "plank"] }, "exercises")).toEqual([
      "pushUp",
      "plank",
    ]);
    expect(textsOf({ exercises: "pushUp" }, "exercises")).toBeNull();
    expect(textsOf({ exercises: null }, "exercises")).toBeNull();
    expect(textsOf({}, "exercises")).toBeNull();
  });
});

describe("reading parameters", () => {
  it("gives a value of the right kind, or nothing", () => {
    const parameters = {
      minKm: 10,
      period: "week",
      onPlan: true,
      around: null,
    };

    expect(numberOf(parameters, "minKm")).toBe(10);
    expect(numberOf(parameters, "period")).toBeNull();
    expect(textOf(parameters, "period")).toBe("week");
    expect(textOf(parameters, "missing")).toBeNull();
    expect(flagOf(parameters, "onPlan")).toBe(true);
    expect(flagOf(parameters, "minKm")).toBe(false);
  });
});

describe("dayFilterOf", () => {
  const day = (year: number, month: number, date: number) =>
    unsafeCalendarDate(year, month, date);

  it("accepts every day without a parameter", () => {
    expect(dayFilterOf({})(day(2026, 3, 3))).toBe(true);
  });

  it("knows the ten Belgian holidays, fixed and moving", () => {
    expect(HOLIDAY_KEYS).toHaveLength(10);
    expect(DAY_FILTER_RULES["holiday"]).toMatchObject({ kind: "choice" });
    expect(dayFilterOf({ holiday: "any" })(day(2026, 11, 11))).toBe(true);
    expect(dayFilterOf({ holiday: "any" })(day(2026, 11, 12))).toBe(false);
    expect(dayFilterOf({ holiday: "easter-monday" })(day(2026, 4, 6))).toBe(
      true,
    );
    expect(dayFilterOf({ holiday: "easter-monday" })(day(2027, 3, 29))).toBe(
      true,
    );
    expect(dayFilterOf({ holiday: "easter-monday" })(day(2026, 11, 11))).toBe(
      false,
    );
  });

  it("matches a day of the year, or a span that may cross the new year", () => {
    expect(dayFilterOf({ monthDay: "12-31" })(day(2026, 12, 31))).toBe(true);
    expect(dayFilterOf({ monthDay: "12-31" })(day(2026, 12, 30))).toBe(false);
    const firstWeek = dayFilterOf({
      monthDay: "01-01",
      untilMonthDay: "01-07",
    });
    expect(firstWeek(day(2027, 1, 7))).toBe(true);
    expect(firstWeek(day(2027, 1, 8))).toBe(false);
    const holidays = dayFilterOf({ monthDay: "12-24", untilMonthDay: "01-02" });
    expect(holidays(day(2026, 12, 27))).toBe(true);
    expect(holidays(day(2027, 1, 2))).toBe(true);
    expect(holidays(day(2027, 1, 3))).toBe(false);
  });

  it("matches a weekday and a day of the month together", () => {
    const fridayThe13th = dayFilterOf({ weekday: "friday", dayOfMonth: 13 });

    expect(fridayThe13th(day(2026, 11, 13))).toBe(true);
    expect(fridayThe13th(day(2026, 10, 13))).toBe(false);
    expect(fridayThe13th(day(2026, 11, 6))).toBe(false);
  });
});
