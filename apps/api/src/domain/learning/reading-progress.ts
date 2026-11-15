import {
  type CalendarDate,
  calendarDatesEqual,
  compareCalendarDates,
  formatCalendarDate,
} from "../calendar/calendar-date.js";
import { type Validated, invalidField, valid } from "../validation/issue.js";

export interface ReadingMark {
  readonly day: CalendarDate;
  readonly page: number;
}

export interface ReadingEntry extends ReadingMark {
  readonly pagesRead: number;
}

const PAGE_PATH = ["page"];
const PAGE_COUNT_PATH = ["pageCount"];

export function inDayOrder(
  marks: readonly ReadingMark[],
): readonly ReadingMark[] {
  return [...marks].sort((left, right) =>
    compareCalendarDates(left.day, right.day),
  );
}

export function withPagesRead(
  marks: readonly ReadingMark[],
): readonly ReadingEntry[] {
  let previousPage = 0;
  return inDayOrder(marks).map((mark) => {
    const pagesRead = Math.max(0, mark.page - previousPage);
    previousPage = mark.page;
    return { ...mark, pagesRead };
  });
}

export function currentPage(marks: readonly ReadingMark[]): number | null {
  return inDayOrder(marks).at(-1)?.page ?? null;
}

export function startedOn(marks: readonly ReadingMark[]): CalendarDate | null {
  return inDayOrder(marks)[0]?.day ?? null;
}

export function markOn(
  marks: readonly ReadingMark[],
  day: CalendarDate,
): ReadingMark | null {
  return marks.find((mark) => calendarDatesEqual(mark.day, day)) ?? null;
}

export function pageBefore(
  marks: readonly ReadingMark[],
  day: CalendarDate,
): number | null {
  return (
    inDayOrder(marks)
      .filter((mark) => compareCalendarDates(mark.day, day) < 0)
      .at(-1)?.page ?? null
  );
}

export function reachesLastPage(
  page: number,
  pageCount: number | null,
): boolean {
  return pageCount !== null && page >= pageCount;
}

export function placeMark(
  marks: readonly ReadingMark[],
  mark: ReadingMark,
  pageCount: number | null,
): Validated<readonly ReadingMark[]> {
  if (pageCount !== null && mark.page > pageCount) {
    return invalidField(
      PAGE_PATH,
      `must not be above the ${String(pageCount)} pages of the book`,
    );
  }
  const others = inDayOrder(marks).filter(
    (other) => !calendarDatesEqual(other.day, mark.day),
  );
  const earlier = others
    .filter((other) => compareCalendarDates(other.day, mark.day) < 0)
    .at(-1);
  if (earlier !== undefined && mark.page < earlier.page) {
    return invalidField(
      PAGE_PATH,
      `must not be below page ${String(earlier.page)}, entered on ${formatCalendarDate(earlier.day)}`,
    );
  }
  const later = others.find(
    (other) => compareCalendarDates(other.day, mark.day) > 0,
  );
  if (later !== undefined && mark.page > later.page) {
    return invalidField(
      PAGE_PATH,
      `must not be above page ${String(later.page)}, entered on ${formatCalendarDate(later.day)}`,
    );
  }
  return valid(inDayOrder([...others, mark]));
}

export function pageCountCovering(
  marks: readonly ReadingMark[],
  pageCount: number | null,
): Validated<number | null> {
  const furthest = currentPage(marks);
  if (pageCount !== null && furthest !== null && pageCount < furthest) {
    return invalidField(
      PAGE_COUNT_PATH,
      `must not be below page ${String(furthest)}, already entered`,
    );
  }
  return valid(pageCount);
}
