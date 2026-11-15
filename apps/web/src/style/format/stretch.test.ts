import { describe, expect, it } from "vitest";
import {
  formatLongestStretch,
  formatStretch,
  formatStretchDates,
  stretchSlots,
  type StretchDuration,
} from "./stretch";

function duration(parts: Partial<StretchDuration>): StretchDuration {
  return { months: 0, days: 0, hours: 0, minutes: 0, seconds: 0, ...parts };
}

describe("formatStretch", () => {
  it("shows hours, minutes and seconds under one day, the last two on two digits", () => {
    expect(formatStretch(duration({ hours: 5, minutes: 12, seconds: 8 }))).toBe(
      "5 h 12 min 08 s",
    );
    expect(formatStretch(duration({}))).toBe("0 h 00 min 00 s");
    expect(formatStretch(duration({ minutes: 59, seconds: 59 }))).toBe(
      "0 h 59 min 59 s",
    );
    expect(formatStretch(duration({ hours: 1 }))).toBe("1 h 00 min 00 s");
    expect(
      formatStretch(duration({ hours: 23, minutes: 59, seconds: 59 })),
    ).toBe("23 h 59 min 59 s");
  });

  it("keeps the hours of the 25-hour day under one day", () => {
    expect(formatStretch(duration({ hours: 24, minutes: 30 }))).toBe(
      "24 h 30 min 00 s",
    );
  });

  it("shows days, hours and minutes from one day, dropping the seconds", () => {
    expect(formatStretch(duration({ days: 1 }))).toBe("1 d 0 h 00 min");
    expect(
      formatStretch(duration({ days: 3, hours: 4, minutes: 12, seconds: 40 })),
    ).toBe("3 d 4 h 12 min");
    expect(
      formatStretch(
        duration({ days: 30, hours: 23, minutes: 59, seconds: 59 }),
      ),
    ).toBe("30 d 23 h 59 min");
  });

  it("shows months, days and hours from one calendar month, dropping the minutes", () => {
    expect(formatStretch(duration({ months: 1 }))).toBe("1 mo 0 d 0 h");
    expect(
      formatStretch(
        duration({ months: 2, days: 3, hours: 4, minutes: 50, seconds: 9 }),
      ),
    ).toBe("2 mo 3 d 4 h");
    expect(formatStretch(duration({ months: 14, days: 30, hours: 23 }))).toBe(
      "14 mo 30 d 23 h",
    );
  });
});

describe("stretchSlots", () => {
  it("always gives three units with their values apart", () => {
    expect(
      stretchSlots(duration({ hours: 5, minutes: 12, seconds: 8 })),
    ).toEqual([
      { value: "5", unit: "h" },
      { value: "12", unit: "min" },
      { value: "08", unit: "s" },
    ]);
    expect(
      stretchSlots(duration({ days: 3, hours: 4 })).map((slot) => slot.unit),
    ).toEqual(["d", "h", "min"]);
    expect(
      stretchSlots(duration({ months: 2 })).map((slot) => slot.unit),
    ).toEqual(["mo", "d", "h"]);
  });
});

describe("formatLongestStretch", () => {
  it("keeps the two largest units", () => {
    expect(
      formatLongestStretch(duration({ days: 18, hours: 4, minutes: 20 })),
    ).toBe("18 d 4 h");
    expect(
      formatLongestStretch(duration({ hours: 5, minutes: 7, seconds: 30 })),
    ).toBe("5 h 07 min");
    expect(
      formatLongestStretch(duration({ months: 2, days: 3, hours: 4 })),
    ).toBe("2 mo 3 d");
  });
});

describe("formatStretchDates", () => {
  it("names the month once for a stretch inside one month", () => {
    expect(
      formatStretchDates(new Date(2026, 9, 6), new Date(2026, 9, 24), 2026),
    ).toBe("6 to 24 Oct");
  });

  it("names both months when the stretch crosses a month", () => {
    expect(
      formatStretchDates(new Date(2026, 8, 28), new Date(2026, 9, 16), 2026),
    ).toBe("28 Sep to 16 Oct");
  });

  it("says since when the stretch is still going", () => {
    expect(formatStretchDates(new Date(2026, 9, 6), null, 2026)).toBe(
      "since 6 Oct",
    );
  });

  it("adds the year when it is not the current one", () => {
    expect(
      formatStretchDates(new Date(2025, 11, 28), new Date(2026, 0, 16), 2026),
    ).toBe("28 Dec 2025 to 16 Jan");
    expect(
      formatStretchDates(new Date(2025, 9, 6), new Date(2025, 9, 24), 2026),
    ).toBe("6 to 24 Oct 2025");
    expect(formatStretchDates(new Date(2025, 9, 6), null, 2026)).toBe(
      "since 6 Oct 2025",
    );
  });
});
