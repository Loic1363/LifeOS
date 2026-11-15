import type { DrinkTimes } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  LATER_THAN_NOW,
  forgetLatestDrink,
  isAlcoholicType,
  lastDrinkTime,
  laterThanNow,
  moveLatestDrink,
  recordDrink,
} from "./drink-times";
import { toFieldErrors, fieldKeys } from "./field-errors";

const FRIDAY = "2026-11-13";
const NONE: DrinkTimes = { beer: [], wine: [], spirits: [] };
const AFTERNOON = "2026-11-13T15:28:07.000Z";
const EVENING = "2026-11-13T19:05:00.000Z";

function at(text: string): Date {
  return new Date(text);
}

describe("recordDrink", () => {
  it("stamps an alcoholic drink added to the log of today with the current time", () => {
    expect(recordDrink(NONE, "beer", FRIDAY, at(AFTERNOON))).toEqual({
      ...NONE,
      beer: [AFTERNOON],
    });
  });

  it("adds each drink after the earlier ones of its type", () => {
    const one = recordDrink(NONE, "beer", FRIDAY, at(AFTERNOON));
    const two = recordDrink(one, "beer", FRIDAY, at(EVENING));

    expect(recordDrink(two, "wine", FRIDAY, at(EVENING))).toEqual({
      beer: [AFTERNOON, EVENING],
      wine: [EVENING],
      spirits: [],
    });
  });

  it("gives no time to water, coffee or soda", () => {
    for (const type of ["water", "coffee", "soda"] as const) {
      expect(recordDrink(NONE, type, FRIDAY, at(AFTERNOON))).toBe(NONE);
    }
  });

  it("stamps a drink of half past one at night on the log of the day before", () => {
    const halfPastOne = "2026-11-14T00:30:00.000Z";

    expect(recordDrink(NONE, "beer", FRIDAY, at(halfPastOne)).beer).toEqual([
      halfPastOne,
    ]);
  });

  it("records no time when the stamp falls outside the window of the log that is edited", () => {
    expect(recordDrink(NONE, "beer", "2026-11-10", at(AFTERNOON))).toBe(NONE);
    expect(
      recordDrink(NONE, "beer", FRIDAY, at("2026-11-14T04:00:00.000Z")),
    ).toBe(NONE);
    expect(
      recordDrink(NONE, "beer", FRIDAY, at("2026-11-13T03:59:59.000Z")),
    ).toBe(NONE);
  });
});

describe("forgetLatestDrink", () => {
  it("removes the most recent time of the type, so the previous one is the latest again", () => {
    const times = { ...NONE, beer: [AFTERNOON, EVENING], wine: [EVENING] };

    const afterRemoval = forgetLatestDrink(times, "beer");

    expect(afterRemoval).toEqual({
      ...NONE,
      beer: [AFTERNOON],
      wine: [EVENING],
    });
    expect(lastDrinkTime(afterRemoval, "beer")).toBe("16:28");
  });

  it("leaves the times alone when the type has none, or has no time at all", () => {
    expect(forgetLatestDrink(NONE, "beer")).toBe(NONE);
    expect(forgetLatestDrink(NONE, "coffee")).toBe(NONE);
  });
});

describe("moveLatestDrink", () => {
  it("changes the instant of the latest drink of the type on that day", () => {
    const times = { ...NONE, beer: [AFTERNOON, EVENING] };

    expect(moveLatestDrink(times, "beer", FRIDAY, "21:15")).toEqual({
      ...NONE,
      beer: [AFTERNOON, "2026-11-13T20:15:00.000Z"],
    });
  });

  it("records a first time for drinks that had none", () => {
    expect(moveLatestDrink(NONE, "wine", "2026-11-07", "22:30")).toEqual({
      ...NONE,
      wine: ["2026-11-07T21:30:00.000Z"],
    });
  });

  it("lands a time before five on the next calendar day", () => {
    expect(moveLatestDrink(NONE, "beer", FRIDAY, "01:30").beer).toEqual([
      "2026-11-14T00:30:00.000Z",
    ]);
  });

  it("keeps the times in order when the latest moves before another", () => {
    const times = { ...NONE, beer: [AFTERNOON, EVENING] };

    const moved = moveLatestDrink(times, "beer", FRIDAY, "12:00");

    expect(moved.beer).toEqual(["2026-11-13T11:00:00.000Z", AFTERNOON]);
    expect(lastDrinkTime(moved, "beer")).toBe("16:28");
  });
});

describe("lastDrinkTime", () => {
  it("is the Brussels time of the latest recorded drink, on 24 hours", () => {
    expect(lastDrinkTime({ ...NONE, beer: [AFTERNOON, EVENING] }, "beer")).toBe(
      "20:05",
    );
    expect(
      lastDrinkTime({ ...NONE, beer: ["2026-07-01T22:05:00.000Z"] }, "beer"),
    ).toBe("00:05");
  });

  it("is nothing while no time is recorded", () => {
    expect(lastDrinkTime(NONE, "spirits")).toBeNull();
  });
});

describe("laterThanNow", () => {
  it("refuses a time after the current one and accepts the current minute", () => {
    const now = at("2026-11-13T20:00:30.000Z");

    expect(laterThanNow(FRIDAY, "21:00", now)).toBeUndefined();
    expect(laterThanNow(FRIDAY, "21:01", now)).toBe(LATER_THAN_NOW);
    expect(laterThanNow(FRIDAY, "01:30", now)).toBe(LATER_THAN_NOW);
    expect(laterThanNow("2026-11-12", "01:30", now)).toBeUndefined();
  });
});

describe("isAlcoholicType", () => {
  it("names beer, wine and spirits", () => {
    expect(
      (["water", "coffee", "soda", "beer", "wine", "spirits"] as const).filter(
        isAlcoholicType,
      ),
    ).toEqual(["beer", "wine", "spirits"]);
  });
});

describe("a refusal of the drink times by the API", () => {
  it("is shown on the drinks section", () => {
    expect(
      toFieldErrors(
        [{ path: "drinkTimes.beer", message: "holds 2 times for 1 drinks" }],
        [],
      ),
    ).toEqual({ [fieldKeys.drinks]: "holds 2 times for 1 drinks" });
  });
});
