import type { DrinkTimes } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  forgetLatestDrink,
  holdsAlcohol,
  isAlcoholicType,
  lastDrinkOfDay,
  laterThanNow,
  moveLastDrinkOfDay,
  recordDrink,
} from "./drink-times";
import type { DrinkLine } from "./drink-lines";
import { toFieldErrors, fieldKeys } from "./field-errors";
import { englishWording } from "../../style";

const FRIDAY = "2026-11-13";
const NONE: DrinkTimes = { beer: [], wine: [], spirits: [] };
const AFTERNOON = "2026-11-13T15:28:07.000Z";
const EVENING = "2026-11-13T19:05:00.000Z";
const NIGHT = "2026-11-13T22:40:00.000Z";
const BEERS: DrinkLine = {
  type: "beer",
  sizeMl: 500,
  abvPercent: 5,
  quantity: 2,
};
const WINE: DrinkLine = {
  type: "wine",
  sizeMl: 125,
  abvPercent: 12,
  quantity: 1,
};
const SPIRIT: DrinkLine = {
  type: "spirits",
  sizeMl: 40,
  abvPercent: 40,
  quantity: 1,
};
const WATER: DrinkLine = {
  type: "water",
  sizeMl: 250,
  abvPercent: null,
  quantity: 4,
};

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
    expect(lastDrinkOfDay(afterRemoval)).toBe("20:05");
    expect(lastDrinkOfDay(forgetLatestDrink(afterRemoval, "wine"))).toBe(
      "16:28",
    );
  });

  it("leaves the times alone when the type has none, or has no time at all", () => {
    expect(forgetLatestDrink(NONE, "beer")).toBe(NONE);
    expect(forgetLatestDrink(NONE, "coffee")).toBe(NONE);
  });
});

describe("lastDrinkOfDay", () => {
  it("is the Brussels time of the latest recorded drink of the day, on 24 hours", () => {
    expect(lastDrinkOfDay({ ...NONE, beer: [AFTERNOON, EVENING] })).toBe(
      "20:05",
    );
    expect(
      lastDrinkOfDay({ ...NONE, beer: ["2026-07-01T22:05:00.000Z"] }),
    ).toBe("00:05");
  });

  it("is the latest among all types, whatever the type that holds it", () => {
    expect(
      lastDrinkOfDay({ beer: [EVENING], wine: [AFTERNOON], spirits: [] }),
    ).toBe("20:05");
    expect(
      lastDrinkOfDay({ beer: [AFTERNOON], wine: [], spirits: [NIGHT] }),
    ).toBe("23:40");
  });

  it("is nothing while no time is recorded", () => {
    expect(lastDrinkOfDay(NONE)).toBeNull();
  });
});

describe("moveLastDrinkOfDay", () => {
  it("changes the latest instant of the day in the type that holds it", () => {
    const times = {
      beer: [AFTERNOON, EVENING],
      wine: [AFTERNOON],
      spirits: [],
    };

    expect(moveLastDrinkOfDay(times, [BEERS, WINE], FRIDAY, "21:15")).toEqual({
      beer: [AFTERNOON, "2026-11-13T20:15:00.000Z"],
      wine: [AFTERNOON],
      spirits: [],
    });
  });

  it("moves a spirit when the latest drink of the day is a spirit, and leaves the beers alone", () => {
    const times = { beer: [AFTERNOON, EVENING], wine: [], spirits: [NIGHT] };

    expect(moveLastDrinkOfDay(times, [BEERS, SPIRIT], FRIDAY, "23:00")).toEqual(
      {
        beer: [AFTERNOON, EVENING],
        wine: [],
        spirits: ["2026-11-13T22:00:00.000Z"],
      },
    );
  });

  it("gives a first time to the first alcoholic type that holds a drink", () => {
    expect(
      moveLastDrinkOfDay(NONE, [WATER, WINE, SPIRIT], "2026-11-07", "22:30"),
    ).toEqual({ ...NONE, wine: ["2026-11-07T21:30:00.000Z"] });
    expect(
      moveLastDrinkOfDay(NONE, [BEERS, WINE], FRIDAY, "19:00").beer,
    ).toEqual(["2026-11-13T18:00:00.000Z"]);
  });

  it("records nothing on a day without an alcoholic drink", () => {
    expect(moveLastDrinkOfDay(NONE, [WATER], FRIDAY, "19:00")).toBe(NONE);
    expect(moveLastDrinkOfDay(NONE, [], FRIDAY, "19:00")).toBe(NONE);
  });

  it("lands a time before five on the next calendar day", () => {
    expect(moveLastDrinkOfDay(NONE, [BEERS], FRIDAY, "01:30").beer).toEqual([
      "2026-11-14T00:30:00.000Z",
    ]);
  });

  it("keeps the times in order when the latest moves before another, which becomes the latest", () => {
    const times = { ...NONE, beer: [AFTERNOON, EVENING] };

    const moved = moveLastDrinkOfDay(times, [BEERS], FRIDAY, "12:00");

    expect(moved.beer).toEqual(["2026-11-13T11:00:00.000Z", AFTERNOON]);
    expect(lastDrinkOfDay(moved)).toBe("16:28");
  });
});

describe("holdsAlcohol", () => {
  it("is true as soon as one alcoholic drink is counted", () => {
    expect(holdsAlcohol([WATER, WINE])).toBe(true);
    expect(holdsAlcohol([WATER])).toBe(false);
    expect(holdsAlcohol([{ ...BEERS, quantity: 0 }])).toBe(false);
    expect(holdsAlcohol([])).toBe(false);
  });
});

describe("laterThanNow", () => {
  it("refuses a time after the current one and accepts the current minute", () => {
    const now = at("2026-11-13T20:00:30.000Z");

    expect(laterThanNow(FRIDAY, "21:00", now, englishWording)).toBeUndefined();
    expect(laterThanNow(FRIDAY, "21:01", now, englishWording)).toBe(
      "Can't be later than now",
    );
    expect(laterThanNow(FRIDAY, "01:30", now, englishWording)).toBe(
      "Can't be later than now",
    );
    expect(
      laterThanNow("2026-11-12", "01:30", now, englishWording),
    ).toBeUndefined();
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
        [],
        englishWording,
      ),
    ).toEqual({ [fieldKeys.drinks]: "holds 2 times for 1 drinks" });
  });
});
