import { ENGLISH, type FormatContext } from "./format-context";

const PERCENT = 100;

const EN_DASH = "–";

export function learningFormats({
  tools,
  words,
}: Pick<FormatContext, "tools" | "words">) {
  function formatEpisodeCode(season: number, number: number): string {
    return `S${String(season)} E${String(number)}`;
  }

  function formatEpisodePosition(
    season: number,
    number: number,
    seasonEpisodeCount: number,
  ): string {
    return words.learning.episodePosition(
      `S${String(season)}`,
      `E${String(number)}`,
      seasonEpisodeCount,
    );
  }

  function formatEpisodesWatched(watched: number, total: number): string {
    return words.learning.episodesWatched(watched, total);
  }

  function formatEpisodeCount(episodes: number): string {
    return tools.count(episodes, words.nouns.episode);
  }

  function formatViewingCount(viewings: number): string {
    return tools.count(viewings, words.nouns.viewing);
  }

  function formatPageCount(pages: number): string {
    return tools.count(pages, words.nouns.page);
  }

  function formatBookProgress(
    page: number | null,
    pageCount: number | null,
  ): string {
    if (page === null) {
      return pageCount === null
        ? words.learning.notStarted
        : formatPageCount(pageCount);
    }
    return pageCount === null
      ? words.learning.page(page)
      : words.learning.pagesOf(page, pageCount);
  }

  function formatReadingShare(
    page: number | null,
    pageCount: number | null,
  ): string | null {
    return page === null || pageCount === null || pageCount <= 0
      ? null
      : `${String(Math.floor((page / pageCount) * PERCENT))}${tools.unitSpace}%`;
  }

  function formatSeriesYears(
    premieredYear: number | null,
    endedYear: number | null,
  ): string {
    if (premieredYear === null) {
      return "";
    }
    if (endedYear === null) {
      return words.learning.sinceYear(premieredYear);
    }
    return premieredYear === endedYear
      ? String(premieredYear)
      : `${String(premieredYear)}${EN_DASH}${String(endedYear)}`;
  }

  function formatWordCount(count: number): string {
    return tools.count(count, words.nouns.word);
  }

  function formatMeaningCount(meanings: number): string {
    return tools.count(meanings, words.nouns.meaning);
  }

  function formatSightingCount(sightings: number): string {
    return tools.count(sightings, words.nouns.sighting);
  }

  function formatTimesMet(sightings: number): string {
    return words.learning.timesMet(sightings);
  }

  function formatPageReference(page: number): string {
    return words.learning.pageReference(page);
  }

  return {
    formatEpisodeCode,
    formatEpisodePosition,
    formatEpisodesWatched,
    formatEpisodeCount,
    formatViewingCount,
    formatPageCount,
    formatBookProgress,
    formatReadingShare,
    formatSeriesYears,
    formatWordCount,
    formatMeaningCount,
    formatSightingCount,
    formatTimesMet,
    formatPageReference,
  };
}

export const {
  formatEpisodeCode,
  formatEpisodePosition,
  formatEpisodesWatched,
  formatEpisodeCount,
  formatViewingCount,
  formatPageCount,
  formatBookProgress,
  formatReadingShare,
  formatSeriesYears,
  formatWordCount,
  formatMeaningCount,
  formatSightingCount,
  formatTimesMet,
  formatPageReference,
} = learningFormats(ENGLISH);
