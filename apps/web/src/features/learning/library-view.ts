import type {
  BookSummary,
  EpisodePosition,
  LearningDayTotals,
  LearningStatus,
  SeriesSummary,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import {
  formatBookProgress,
  formatDayMonthYear,
  formatEpisodePosition,
  formatEpisodesWatched,
  formatReadingShare,
  formatSeriesYears,
  type Wording,
} from "../../style";
import { STATUS_ORDER, type StatusLabels } from "./learning-labels";

export interface LibraryGroup<Item> {
  readonly status: LearningStatus;
  readonly label: string;
  readonly items: readonly Item[];
}

const SEPARATOR = " · ";

export function groupByStatus<Item extends { status: LearningStatus }>(
  items: readonly Item[],
  labels: StatusLabels,
): readonly LibraryGroup<Item>[] {
  return STATUS_ORDER.map((status) => ({
    status,
    label: labels[status],
    items: items.filter((item) => item.status === status),
  })).filter((group) => group.items.length > 0);
}

export function seriesCaption(
  series: Pick<SeriesSummary, "premieredYear" | "endedYear" | "network">,
): string {
  return [
    formatSeriesYears(series.premieredYear, series.endedYear),
    series.network ?? "",
  ]
    .filter((part) => part !== "")
    .join(SEPARATOR);
}

export function seriesLines(series: SeriesSummary): readonly string[] {
  const { latest, watchedEpisodes, episodeCount } = series.progress;
  const watched = formatEpisodesWatched(watchedEpisodes, episodeCount);
  return latest === null
    ? [watched]
    : [
        formatEpisodePosition(
          latest.season,
          latest.number,
          latest.seasonEpisodeCount,
        ),
        watched,
      ];
}

export function nextEpisodeLabel(
  next: EpisodePosition,
  wording: Wording,
): string {
  const { formatEpisodeCode } = wording.formats;
  const words = wording.messages.entry.learning;
  return words.nextEpisode(formatEpisodeCode(next.season, next.number));
}

export function bookProgressLine(
  book: Pick<BookSummary, "currentPage" | "pageCount">,
): string {
  const share = formatReadingShare(book.currentPage, book.pageCount);
  const progress = formatBookProgress(book.currentPage, book.pageCount);
  return share === null ? progress : `${progress}${SEPARATOR}${share}`;
}

export function bookLines(book: BookSummary): readonly string[] {
  const authors = book.authors.join(", ");
  const progress =
    book.status === "finished" && book.finishedOn !== null
      ? `Finished ${formatDayMonthYear(toLocalDate(book.finishedOn))}`
      : bookProgressLine(book);
  return [...(authors === "" ? [] : [authors]), progress];
}

function its(count: number, one: string, several: string): string[] {
  if (count === 0) {
    return [];
  }
  return [count === 1 ? `its ${one}` : `its ${String(count)} ${several}`];
}

function withWhatGoes(parts: readonly string[]): string {
  const last = parts.at(-1);
  if (last === undefined) {
    return "";
  }
  return parts.length === 1
    ? ` and ${last}`
    : `, ${parts.slice(0, -1).join(", ")} and ${last}`;
}

export function seriesRemovalQuestion(
  name: string,
  viewings: number,
  sightings = 0,
): string {
  return `Remove "${name}"${withWhatGoes([
    ...its(viewings, "viewing", "viewings"),
    ...its(sightings, "word sighting", "word sightings"),
  ])}?`;
}

export function bookRemovalQuestion(
  title: string,
  entries: number,
  sightings = 0,
): string {
  return `Remove "${title}"${withWhatGoes([
    ...its(entries, "progress entry", "progress entries"),
    ...its(sightings, "word sighting", "word sightings"),
  ])}?`;
}

function episodesText(
  totals: LearningDayTotals,
  withLanguage: boolean,
  wording: Wording,
): string {
  const { formatEpisodeCount } = wording.formats;
  const words = wording.messages.entry.learning;
  const { episodes, episodesByAudio } = totals;
  const count = formatEpisodeCount(episodes);
  if (!withLanguage) {
    return count;
  }
  if (episodesByAudio.english === episodes) {
    return words.episodesIn.english(count);
  }
  if (episodesByAudio.french === episodes) {
    return words.episodesIn.french(count);
  }
  return words.episodesPartlyInEnglish(count, episodesByAudio.english);
}

export function learningDayParts(
  totals: LearningDayTotals,
  wording: Wording,
  withLanguage = false,
): readonly string[] {
  const { formatPageCount } = wording.formats;
  return [
    ...(totals.episodes === 0
      ? []
      : [episodesText(totals, withLanguage, wording)]),
    ...(totals.pagesRead === 0 ? [] : [formatPageCount(totals.pagesRead)]),
  ];
}

export function learningDaySummary(
  totals: LearningDayTotals,
  wording: Wording,
  withLanguage = false,
): string {
  return learningDayParts(totals, wording, withLanguage).join(SEPARATOR);
}
