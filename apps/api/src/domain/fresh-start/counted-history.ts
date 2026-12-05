import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import { activityDate } from "../garmin/running-distance.js";
import { firstMetOn } from "../learning/new-senses.js";
import { settledOn } from "../plans/occurrence.js";
import { type ReadingMark, inDayOrder } from "../learning/reading-progress.js";
import type { Word } from "../learning/vocabulary.js";
import type { ReadBook } from "../milestones/achievements/history.js";
import { type LifeHistory, weightsOf } from "../milestones/life-history.js";
import type { ScoreSources } from "../score/evolution-score.js";

export function isCounted(date: CalendarDate, start: CalendarDate): boolean {
  return compareCalendarDates(date, start) >= 0;
}

function countedBy<T>(
  records: readonly T[],
  dateOf: (record: T) => CalendarDate,
  start: CalendarDate,
): readonly T[] {
  return records.filter((record) => isCounted(dateOf(record), start));
}

export function marksCountedFrom(
  marks: readonly ReadingMark[],
  start: CalendarDate,
): readonly ReadingMark[] {
  const ordered = inDayOrder(marks);
  const pageReachedBefore =
    ordered.filter((mark) => !isCounted(mark.day, start)).at(-1)?.page ?? 0;
  return ordered
    .filter((mark) => isCounted(mark.day, start))
    .map((mark) => ({
      ...mark,
      page: Math.max(0, mark.page - pageReachedBefore),
    }));
}

export function wordsCountedFrom(
  words: readonly Word[],
  start: CalendarDate,
): readonly Word[] {
  return words.flatMap((word) => {
    const senses = word.senses.filter((sense) => {
      const firstMet = firstMetOn(sense);
      return firstMet !== null && isCounted(firstMet, start);
    });
    return senses.length === 0 ? [] : [{ ...word, senses }];
  });
}

function bookCountedFrom(book: ReadBook, start: CalendarDate): ReadBook {
  return {
    ...book,
    finishedOn:
      book.finishedOn !== null && isCounted(book.finishedOn, start)
        ? book.finishedOn
        : null,
    marks: marksCountedFrom(book.marks, start),
  };
}

export function scoreSourcesCountedFrom(
  sources: ScoreSources,
  start: CalendarDate | null,
): ScoreSources {
  if (start === null) {
    return sources;
  }
  return {
    days: countedBy(sources.days, (day) => day.date, start),
    weights: sources.weights,
    sleeps: countedBy(sources.sleeps, (sleep) => sleep.date, start),
    activities: countedBy(sources.activities, activityDate, start),
    gymDays: countedBy(sources.gymDays, (day) => day.date, start),
    homeOccurrences: countedBy(
      sources.homeOccurrences,
      (occurrence) => occurrence.settledOn,
      start,
    ),
    learning: {
      viewings: countedBy(
        sources.learning.viewings,
        (viewing) => viewing.day,
        start,
      ),
      videos: countedBy(sources.learning.videos, (video) => video.day, start),
      books: sources.learning.books.map((marks) =>
        marksCountedFrom(marks, start),
      ),
      senseDays: countedBy(sources.learning.senseDays, (day) => day, start),
    },
    goals: sources.goals,
    weightCountedFrom: start,
  };
}

export function lifeHistoryCountedFrom(
  history: LifeHistory,
  start: CalendarDate | null,
): LifeHistory {
  if (start === null) {
    return history;
  }
  return {
    days: countedBy(history.days, (day) => day.date, start),
    sleeps: countedBy(history.sleeps, (sleep) => sleep.date, start),
    summaries: countedBy(history.summaries, (summary) => summary.date, start),
    activities: countedBy(history.activities, activityDate, start),
    workouts: countedBy(history.workouts, (workout) => workout.day, start),
    exercises: history.exercises,
    series: history.series.map((series) => ({
      ...series,
      viewings: countedBy(series.viewings, (viewing) => viewing.day, start),
    })),
    videos: countedBy(history.videos, (video) => video.day, start),
    books: history.books.map((book) => bookCountedFrom(book, start)),
    words: wordsCountedFrom(history.words, start),
    plans: history.plans.map((entry) => ({
      ...entry,
      timeline: entry.timeline.filter((occurrence) => {
        const settled = settledOn(occurrence);
        return settled === null || isCounted(settled, start);
      }),
    })),
    goals: history.goals,
    birthday: history.birthday,
    countedFrom: start,
    weightHistory: weightsOf(history),
    keptHistory: history,
  };
}
