import {
  type CalendarDate,
  formatCalendarDate,
} from "../../../calendar/calendar-date.js";
import { LEARNING_LANGUAGES } from "../../../learning/learning-values.js";
import { newSenseDays } from "../../../learning/new-senses.js";
import { withPagesRead } from "../../../learning/reading-progress.js";
import type { Viewing } from "../../../learning/viewings.js";
import { sightingsOf } from "../../../learning/vocabulary.js";
import { learningDays } from "../../traits/learning-trait.js";
import { type FamilyRule, NO_PARAMETERS, counted } from "../family-rule.js";
import {
  type AchievementHistory,
  type WatchedSeries,
  earliestOf,
  latestOf,
} from "../history.js";
import { flagOf, numberOf, textOf } from "../parameters.js";
import {
  type GroupedAmount,
  bestGroupTotal,
  countOf,
  longestStretchOfDays,
  runningTotal,
} from "../series.js";

const SUBTITLE_FILTERS = ["english", "none", "not-french"] as const;
const WORD_SOURCES = ["series", "book"] as const;

function englishViewings(history: AchievementHistory): readonly Viewing[] {
  return history.series.flatMap((series) =>
    series.viewings.filter((viewing) => viewing.audioLanguage === "english"),
  );
}

function hasSubtitles(viewing: Viewing, filter: string | null): boolean {
  switch (filter) {
    case "english":
    case "none":
      return viewing.subtitles === filter;
    case "not-french":
      return viewing.subtitles !== "french";
    default:
      return true;
  }
}

export const episodes: FamilyRule = {
  parameters: { subtitles: { kind: "choice", options: SUBTITLE_FILTERS } },
  unit: () => counted("episode"),
  series: (history, parameters) =>
    countOf(
      englishViewings(history)
        .filter((viewing) =>
          hasSubtitles(viewing, textOf(parameters, "subtitles")),
        )
        .map((viewing) => viewing.day),
    ),
};

export const pagesRead: FamilyRule = {
  parameters: {
    language: { kind: "choice", options: LEARNING_LANGUAGES },
    inOneDay: { kind: "flag" },
  },
  unit: () => counted("page"),
  series: (history, parameters) => {
    const language = textOf(parameters, "language");
    const pages = history.books
      .filter((book) => language === null || book.language === language)
      .flatMap((book) =>
        withPagesRead(book.marks).map((entry) => ({
          date: entry.day,
          group: formatCalendarDate(entry.day),
          amount: entry.pagesRead,
        })),
      );
    return flagOf(parameters, "inOneDay")
      ? bestGroupTotal(pages)
      : runningTotal(pages);
  },
};

export const wordsLearned: FamilyRule = {
  parameters: NO_PARAMETERS,
  unit: () => counted("word"),
  series: (history) =>
    countOf(
      history.words.flatMap((word) => {
        const firstMet = earliestOf(
          sightingsOf(word).map((sighting) => sighting.day),
        );
        return firstMet === null ? [] : [firstMet];
      }),
    ),
};

export const booksFinished: FamilyRule = {
  parameters: {
    language: { kind: "choice", options: LEARNING_LANGUAGES },
    minPages: { kind: "number", minimum: 1 },
  },
  unit: () => counted("book"),
  series: (history, parameters) => {
    const language = textOf(parameters, "language");
    const minPages = numberOf(parameters, "minPages");
    return countOf(
      history.books.flatMap((book) =>
        book.status === "finished" &&
        book.finishedOn !== null &&
        (language === null || book.language === language) &&
        (minPages === null || (book.pageCount ?? 0) >= minPages)
          ? [book.finishedOn]
          : [],
      ),
    );
  },
};

function firstWordsPerSource(
  history: AchievementHistory,
  source: string | null,
): readonly GroupedAmount[] {
  const firstMet = new Map<string, GroupedAmount>();
  for (const word of history.words) {
    for (const { place, day } of sightingsOf(word)) {
      if (place.kind === "video") {
        continue;
      }
      const kind = place.kind === "episode" ? "series" : "book";
      if (source !== null && kind !== source) {
        continue;
      }
      const group = `${kind}-${String(place.kind === "episode" ? place.seriesId : place.bookId)}`;
      const key = `${group}-${String(word.id)}`;
      const known = firstMet.get(key);
      firstMet.set(key, {
        group,
        amount: 1,
        date:
          earliestOf(known === undefined ? [day] : [known.date, day]) ?? day,
      });
    }
  }
  return [...firstMet.values()];
}

export const wordsFromOneSource: FamilyRule = {
  parameters: { source: { kind: "choice", options: WORD_SOURCES } },
  unit: () => counted("word"),
  series: (history, parameters) =>
    bestGroupTotal(firstWordsPerSource(history, textOf(parameters, "source"))),
};

function completionDays(
  series: WatchedSeries,
  wholeSeries: boolean,
): readonly CalendarDate[] {
  const firstViewing = new Map<number, CalendarDate>();
  for (const viewing of series.viewings) {
    const known = firstViewing.get(viewing.episodeId);
    firstViewing.set(
      viewing.episodeId,
      earliestOf(known === undefined ? [viewing.day] : [known, viewing.day]) ??
        viewing.day,
    );
  }
  const groups = new Map<number, number[]>();
  for (const episode of series.episodes) {
    const group = wholeSeries ? 0 : episode.season;
    groups.set(group, [...(groups.get(group) ?? []), episode.id]);
  }
  return [...groups.values()].flatMap((episodeIds) => {
    const days = episodeIds.flatMap((id) => {
      const day = firstViewing.get(id);
      return day === undefined ? [] : [day];
    });
    const completedOn = latestOf(days);
    return days.length === episodeIds.length && completedOn !== null
      ? [completedOn]
      : [];
  });
}

export const seasonsWatched: FamilyRule = {
  parameters: { wholeSeries: { kind: "flag" } },
  unit: (parameters) =>
    flagOf(parameters, "wholeSeries")
      ? counted("series", "series")
      : counted("season"),
  series: (history, parameters) =>
    countOf(
      history.series.flatMap((series) =>
        completionDays(series, flagOf(parameters, "wholeSeries")),
      ),
    ),
};

export const learningDaysInARow: FamilyRule = {
  parameters: NO_PARAMETERS,
  unit: () => counted("day in a row", "days in a row"),
  series: (history) =>
    longestStretchOfDays(
      learningDays({
        viewings: history.series.flatMap((series) => series.viewings),
        books: history.books.map((book) => book.marks),
        senseDays: newSenseDays(history.words),
      }),
    ),
};
