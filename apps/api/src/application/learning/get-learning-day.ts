import {
  type CalendarDate,
  calendarDatesEqual,
} from "../../domain/calendar/calendar-date.js";
import type { Episode } from "../../domain/learning/episodes.js";
import {
  type LearningDayTotals,
  learningDayTotals,
} from "../../domain/learning/learning-day.js";
import type { ViewingLanguages } from "../../domain/learning/learning-values.js";
import {
  markOn,
  pageBefore,
  withPagesRead,
} from "../../domain/learning/reading-progress.js";
import { nextEpisode } from "../../domain/learning/series-progress.js";
import {
  type Viewing,
  languagesOfNextViewing,
  oldestFirst,
} from "../../domain/learning/viewings.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate } from "../day-log/day-date.js";
import type { BookRecord, BookRepository } from "./book-repository.js";
import { wordsByEpisode } from "../../domain/learning/vocabulary-places.js";
import type { SeriesRecord, SeriesRepository } from "./series-repository.js";
import type { VocabularyRepository } from "./vocabulary-repository.js";

export interface DayViewing {
  readonly series: SeriesRecord;
  readonly episode: Episode;
  readonly viewing: Viewing;
  readonly wordCount: number;
}

export interface DayReading {
  readonly book: BookRecord;
  readonly page: number;
  readonly pagesRead: number;
}

export interface WatchedSeries {
  readonly series: SeriesRecord;
  readonly next: Episode | null;
  readonly defaults: ViewingLanguages;
}

export interface BookBeingRead {
  readonly book: BookRecord;
  readonly pageOnDay: number | null;
  readonly pageBefore: number | null;
}

export interface LearningDay {
  readonly date: CalendarDate;
  readonly viewings: readonly DayViewing[];
  readonly reading: readonly DayReading[];
  readonly totals: LearningDayTotals;
  readonly watching: readonly WatchedSeries[];
  readonly books: readonly BookBeingRead[];
}

type ViewingOfDay = Omit<DayViewing, "wordCount">;

function viewingsOn(
  series: SeriesRecord,
  date: CalendarDate,
): readonly ViewingOfDay[] {
  return oldestFirst(series.viewings)
    .filter((viewing) => calendarDatesEqual(viewing.day, date))
    .flatMap((viewing) => {
      const episode = series.episodes.find(
        (candidate) => candidate.id === viewing.episodeId,
      );
      return episode === undefined ? [] : [{ series, episode, viewing }];
    });
}

function readingOn(
  book: BookRecord,
  date: CalendarDate,
): readonly DayReading[] {
  return withPagesRead(book.marks)
    .filter((entry) => calendarDatesEqual(entry.day, date))
    .map((entry) => ({ book, page: entry.page, pagesRead: entry.pagesRead }));
}

export class GetLearningDay {
  constructor(
    private readonly series: SeriesRepository,
    private readonly books: BookRepository,
    private readonly vocabulary: VocabularyRepository,
    private readonly clock: Clock,
  ) {}

  async execute(dateText: string): Promise<LearningDay> {
    const date = requirePastOrPresentDate(dateText, this.clock);
    const library = await this.series.list();
    const shelf = await this.books.list();
    const viewings = await this.withWordCounts(
      library.flatMap((series) => viewingsOn(series, date)),
    );
    const reading = shelf.flatMap((book) => readingOn(book, date));
    return {
      date,
      viewings,
      reading,
      totals: learningDayTotals(
        viewings.map(({ viewing }) => viewing.audioLanguage),
        reading.map((entry) => entry.pagesRead),
      ),
      watching: library
        .filter((series) => series.status === "in_progress")
        .map((series) => ({
          series,
          next: nextEpisode(series.episodes, series.viewings),
          defaults: languagesOfNextViewing(series.viewings),
        })),
      books: shelf
        .filter(
          (book) =>
            book.status === "in_progress" || markOn(book.marks, date) !== null,
        )
        .map((book) => ({
          book,
          pageOnDay: markOn(book.marks, date)?.page ?? null,
          pageBefore: pageBefore(book.marks, date),
        })),
    };
  }

  private async withWordCounts(
    viewings: readonly ViewingOfDay[],
  ): Promise<readonly DayViewing[]> {
    if (viewings.length === 0) {
      return [];
    }
    const met = wordsByEpisode(
      await this.vocabulary.list({
        episodeIds: viewings.map(({ episode }) => episode.id),
      }),
    );
    return viewings.map((viewing) => ({
      ...viewing,
      wordCount: met.get(viewing.episode.id)?.length ?? 0,
    }));
  }
}
