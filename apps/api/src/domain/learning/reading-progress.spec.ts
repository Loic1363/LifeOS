import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import { learningDayTotals } from "./learning-day.js";
import {
  type ReadingMark,
  currentPage,
  markOn,
  pageBefore,
  pageCountCovering,
  placeMark,
  reachesLastPage,
  startedOn,
  withPagesRead,
} from "./reading-progress.js";

function mark(day: number, page: number): ReadingMark {
  return { day: unsafeCalendarDate(2026, 11, day), page };
}

const MARKS = [mark(12, 142), mark(3, 40), mark(8, 112)];

function pagesRead(marks: readonly ReadingMark[]): readonly number[] {
  return withPagesRead(marks).map((entry) => entry.pagesRead);
}

function placed(
  marks: readonly ReadingMark[],
  added: ReadingMark,
  pageCount: number | null = 320,
): readonly ReadingMark[] {
  const result = placeMark(marks, added, pageCount);
  if (!result.ok) {
    throw new Error(result.issues[0]?.message);
  }
  return result.value;
}

function refusal(
  marks: readonly ReadingMark[],
  added: ReadingMark,
  pageCount: number | null = 320,
): string | undefined {
  const result = placeMark(marks, added, pageCount);
  return result.ok ? undefined : result.issues[0]?.message;
}

describe("pages read", () => {
  it("are derived from the previous entry, the first one counting from the start", () => {
    expect(pagesRead(MARKS)).toEqual([40, 72, 30]);
  });

  it("follow an edited entry", () => {
    expect(pagesRead(placed(MARKS, mark(8, 100)))).toEqual([40, 60, 42]);
  });

  it("follow a deleted entry", () => {
    const withoutTheMiddle = MARKS.filter((each) => each.page !== 112);
    expect(pagesRead(withoutTheMiddle)).toEqual([40, 102]);
  });

  it("are zero on a day that ends on the same page", () => {
    expect(pagesRead(placed(MARKS, mark(13, 142)))).toEqual([40, 72, 30, 0]);
  });
});

describe("current page and start", () => {
  it("are the page of the latest day and the day of the first entry", () => {
    expect(currentPage(MARKS)).toBe(142);
    expect(startedOn(MARKS)).toEqual(unsafeCalendarDate(2026, 11, 3));
  });

  it("do not exist without an entry", () => {
    expect(currentPage([])).toBeNull();
    expect(startedOn([])).toBeNull();
  });

  it("find the entry of a day and the page reached before it", () => {
    expect(markOn(MARKS, unsafeCalendarDate(2026, 11, 8))?.page).toBe(112);
    expect(markOn(MARKS, unsafeCalendarDate(2026, 11, 9))).toBeNull();
    expect(pageBefore(MARKS, unsafeCalendarDate(2026, 11, 8))).toBe(40);
    expect(pageBefore(MARKS, unsafeCalendarDate(2026, 11, 3))).toBeNull();
  });
});

describe("placing an entry", () => {
  it("replaces the entry of the same day", () => {
    expect(placed(MARKS, mark(12, 150)).map((each) => each.page)).toEqual([
      40, 112, 150,
    ]);
  });

  it("refuses a page below the previous entry", () => {
    expect(refusal(MARKS, mark(10, 100))).toBe(
      "must not be below page 112, entered on 2026-11-08",
    );
  });

  it("refuses a page above the next entry", () => {
    expect(refusal(MARKS, mark(5, 120))).toBe(
      "must not be above page 112, entered on 2026-11-08",
    );
  });

  it("refuses a page above the page count, and accepts any page without one", () => {
    expect(refusal(MARKS, mark(13, 321))).toBe(
      "must not be above the 320 pages of the book",
    );
    expect(refusal(MARKS, mark(13, 900), null)).toBeUndefined();
  });
});

describe("finishing", () => {
  it("happens on the last page of a book with a page count", () => {
    expect(reachesLastPage(320, 320)).toBe(true);
    expect(reachesLastPage(319, 320)).toBe(false);
  });

  it("never happens by a page without a page count", () => {
    expect(reachesLastPage(900, null)).toBe(false);
  });
});

describe("page count", () => {
  it("cannot go below a page already entered", () => {
    const result = pageCountCovering(MARKS, 141);
    expect(result.ok).toBe(false);
    expect(result.ok ? "" : result.issues[0]?.message).toBe(
      "must not be below page 142, already entered",
    );
  });

  it("can be removed or set at the current page", () => {
    expect(pageCountCovering(MARKS, null)).toEqual({ ok: true, value: null });
    expect(pageCountCovering(MARKS, 142)).toEqual({ ok: true, value: 142 });
  });
});

describe("totals of a learning day", () => {
  it("count the episodes by audio language and add the pages read", () => {
    expect(
      learningDayTotals(["english", "french", "english"], [30, 0, 12]),
    ).toEqual({
      episodes: 3,
      episodesByAudio: { english: 2, french: 1 },
      pagesRead: 42,
    });
  });

  it("are zero on an empty day", () => {
    expect(learningDayTotals([], [])).toEqual({
      episodes: 0,
      episodesByAudio: { english: 0, french: 0 },
      pagesRead: 0,
    });
  });
});
