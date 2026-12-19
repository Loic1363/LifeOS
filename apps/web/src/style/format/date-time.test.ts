import { describe, expect, it } from "vitest";
import { englishWording } from "..";
import {
  formatCalendarRange,
  formatDayDistance,
  formatDayHeading,
  formatFullMonthYear,
  formatHourLabel,
  formatDate,
  formatDayMonth,
  formatDayMonthYear,
  formatDayRange,
  formatLongDate,
  formatMonth,
  formatMonthYear,
  formatShortDate,
  formatTime,
  formatTimeAgo,
  formatWeekday,
  formatWeekdaySpan,
  formatWeekName,
  formatWeekNumber,
} from "./date-time";

describe("formatTime", () => {
  it("uses the 24-hour format", () => {
    expect(formatTime(new Date(2026, 10, 11, 14, 0))).toBe("14:00");
    expect(formatTime(new Date(2026, 10, 11, 23, 59))).toBe("23:59");
  });

  it("pads hours and minutes to two digits", () => {
    expect(formatTime(new Date(2026, 10, 11, 0, 0))).toBe("00:00");
    expect(formatTime(new Date(2026, 10, 11, 7, 5))).toBe("07:05");
  });
});

describe("formatDate", () => {
  it("writes the weekday, the day and the month", () => {
    expect(formatDate(new Date(2026, 10, 11))).toBe("Wed 11 Nov");
  });

  it("does not pad a single-digit day", () => {
    expect(formatDate(new Date(2026, 2, 5))).toBe("Thu 5 Mar");
  });

  it.each([
    [new Date(2026, 10, 8), "Sun 8 Nov"],
    [new Date(2026, 10, 9), "Mon 9 Nov"],
    [new Date(2026, 10, 10), "Tue 10 Nov"],
    [new Date(2026, 10, 12), "Thu 12 Nov"],
    [new Date(2026, 10, 13), "Fri 13 Nov"],
    [new Date(2026, 10, 14), "Sat 14 Nov"],
  ])("names the weekday of %s", (date, expected) => {
    expect(formatDate(date)).toBe(expected);
  });

  it("names every month", () => {
    const months = Array.from({ length: 12 }, (_, month) =>
      formatDate(new Date(2026, month, 15))
        .split(" ")
        .at(-1),
    );
    expect(months).toEqual([
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ]);
  });
});

describe("formatShortDate", () => {
  it("uses the day-month-year order", () => {
    expect(formatShortDate(new Date(2026, 10, 11))).toBe("11/11/2026");
    expect(formatShortDate(new Date(2026, 11, 31))).toBe("31/12/2026");
  });

  it("pads the day and the month to two digits", () => {
    expect(formatShortDate(new Date(2026, 2, 5))).toBe("05/03/2026");
  });
});

describe("chart and recap dates", () => {
  const thursday = new Date(2026, 10, 12);

  it("writes the weekday alone", () => {
    expect(formatWeekday(thursday)).toBe("Thu");
  });

  it("writes the day and the month", () => {
    expect(formatDayMonth(thursday)).toBe("12 Nov");
    expect(formatDayMonth(new Date(2026, 2, 5))).toBe("5 Mar");
  });

  it("writes the number of an ISO week", () => {
    expect(formatWeekNumber("2026-W46")).toBe("W46");
    expect(formatWeekNumber("2027-W01")).toBe("W01");
  });

  it("names an ISO week by its number", () => {
    expect(formatWeekName("2026-W45")).toBe("Week 45");
    expect(formatWeekName("2027-W01")).toBe("Week 1");
  });

  it("writes the month alone", () => {
    expect(formatMonth(thursday)).toBe("Nov");
  });

  it("writes the month and the year", () => {
    expect(formatMonthYear(thursday)).toBe("Nov 2026");
  });

  it("writes a date with its year", () => {
    expect(formatLongDate(thursday)).toBe("Thu 12 Nov 2026");
  });

  it("joins two days with an en dash", () => {
    expect(formatDayRange(new Date(2026, 10, 9), new Date(2026, 10, 15))).toBe(
      "9 Nov – 15 Nov",
    );
  });

  it("writes a span of weekdays, or one weekday for a single day", () => {
    expect(formatWeekdaySpan(new Date(2026, 10, 9), thursday)).toBe("Mon–Thu");
    expect(
      formatWeekdaySpan(new Date(2026, 10, 9), new Date(2026, 10, 15)),
    ).toBe("Mon–Sun");
    expect(
      formatWeekdaySpan(new Date(2026, 10, 9), new Date(2026, 10, 9)),
    ).toBe("Mon");
  });

  it("tells how far back a day is", () => {
    expect(formatDayDistance(0)).toBe("Today");
    expect(formatDayDistance(1)).toBe("Yesterday");
    expect(formatDayDistance(2)).toBe("2 days ago");
    expect(formatDayDistance(30)).toBe("30 days ago");
  });
});

describe("formatDayMonthYear", () => {
  it("writes the day, the short month and the year", () => {
    expect(formatDayMonthYear(new Date(2027, 10, 20))).toBe("20 Nov 2027");
  });
});

describe("formatTimeAgo", () => {
  const now = new Date(2026, 10, 13, 14, 30);

  it("counts minutes, then hours", () => {
    expect(formatTimeAgo(new Date(2026, 10, 13, 14, 29, 30), now)).toBe(
      "just now",
    );
    expect(formatTimeAgo(new Date(2026, 10, 13, 14, 18), now)).toBe(
      "12 min ago",
    );
    expect(formatTimeAgo(new Date(2026, 10, 13, 11, 29), now)).toBe("3 h ago");
  });

  it("gives the date and time after a day", () => {
    expect(formatTimeAgo(new Date(2026, 10, 12, 9, 5), now)).toBe(
      "on 12 Nov at 09:05",
    );
  });

  it("reads a moment in the future as just now", () => {
    expect(formatTimeAgo(new Date(2026, 10, 13, 14, 31), now)).toBe("just now");
  });
});

describe("calendar dates", () => {
  it("heads a day column with the weekday and the day", () => {
    expect(formatDayHeading(new Date(2026, 10, 16))).toBe("Mon 16");
    expect(formatDayHeading(new Date(2026, 10, 1))).toBe("Sun 1");
  });

  it("names a month in full", () => {
    expect(formatFullMonthYear(new Date(2026, 10, 14))).toBe("November 2026");
  });

  it("names a day in full, with and without its year", () => {
    const formats = englishWording.formats;
    const day = new Date(2026, 10, 14);
    expect(formats.formatWeekdayInFull(day)).toBe("Saturday");
    expect(formats.formatMonthInFull(day)).toBe("November");
    expect(formats.formatDayOfMonth(day)).toBe("14");
    expect(formats.formatDayInFull(day)).toBe("Saturday 14 November");
    expect(formats.formatFullDate(day)).toBe("Saturday 14 November 2026");
  });

  it("labels the hours on 24 hours", () => {
    expect(formatHourLabel(0)).toBe("00:00");
    expect(formatHourLabel(8)).toBe("08:00");
    expect(formatHourLabel(23)).toBe("23:00");
  });

  it("writes a range inside a month, across months and across years", () => {
    expect(
      formatCalendarRange(new Date(2026, 10, 16), new Date(2026, 10, 22)),
    ).toBe("16 – 22 Nov 2026");
    expect(
      formatCalendarRange(new Date(2026, 10, 30), new Date(2026, 11, 6)),
    ).toBe("30 Nov – 6 Dec 2026");
    expect(
      formatCalendarRange(new Date(2026, 11, 28), new Date(2027, 0, 3)),
    ).toBe("28 Dec 2026 – 3 Jan 2027");
  });
});
