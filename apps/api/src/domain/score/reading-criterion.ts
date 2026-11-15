import { WEEKLY_PAGES_READ_DEFAULT } from "../goals/goals.js";
import {
  type ReadingMark,
  withPagesRead,
} from "../learning/reading-progress.js";
import type { ScoreWindow } from "./score-window.js";
import {
  type WeeklyCappedCriterion,
  weeklyCappedCriterion,
} from "./weekly-capped.js";

export type BookMarks = readonly ReadingMark[];

export type ReadingCriterion = WeeklyCappedCriterion<"reading">;

export function readingCriterion(
  books: readonly BookMarks[],
  window: ScoreWindow,
  weeklyTarget: number | null,
): ReadingCriterion {
  return weeklyCappedCriterion(
    "reading",
    books.flatMap((marks) =>
      withPagesRead(marks).map((entry) => ({
        date: entry.day,
        count: entry.pagesRead,
      })),
    ),
    window,
    weeklyTarget ?? WEEKLY_PAGES_READ_DEFAULT,
  );
}
