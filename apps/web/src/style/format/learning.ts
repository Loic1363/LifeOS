const PERCENT = 100;

const EN_DASH = "–";

function counted(count: number, one: string, several: string): string {
  return `${String(count)} ${count === 1 ? one : several}`;
}

export function formatEpisodeCode(season: number, number: number): string {
  return `S${String(season)} E${String(number)}`;
}

export function formatEpisodePosition(
  season: number,
  number: number,
  seasonEpisodeCount: number,
): string {
  return `S${String(season)} · E${String(number)} of ${String(seasonEpisodeCount)}`;
}

export function formatEpisodesWatched(watched: number, total: number): string {
  return `${String(watched)} of ${counted(total, "episode", "episodes")}`;
}

export function formatEpisodeCount(episodes: number): string {
  return counted(episodes, "episode", "episodes");
}

export function formatViewingCount(viewings: number): string {
  return counted(viewings, "viewing", "viewings");
}

export function formatPageCount(pages: number): string {
  return counted(pages, "page", "pages");
}

export function formatBookProgress(
  page: number | null,
  pageCount: number | null,
): string {
  if (page === null) {
    return pageCount === null ? "Not started" : formatPageCount(pageCount);
  }
  return pageCount === null
    ? `Page ${String(page)}`
    : `${String(page)} of ${formatPageCount(pageCount)}`;
}

export function formatReadingShare(
  page: number | null,
  pageCount: number | null,
): string | null {
  return page === null || pageCount === null || pageCount <= 0
    ? null
    : `${String(Math.floor((page / pageCount) * PERCENT))} %`;
}

export function formatSeriesYears(
  premieredYear: number | null,
  endedYear: number | null,
): string {
  if (premieredYear === null) {
    return "";
  }
  if (endedYear === null) {
    return `Since ${String(premieredYear)}`;
  }
  return premieredYear === endedYear
    ? String(premieredYear)
    : `${String(premieredYear)}${EN_DASH}${String(endedYear)}`;
}

export function formatWordCount(words: number): string {
  return counted(words, "word", "words");
}

export function formatMeaningCount(meanings: number): string {
  return counted(meanings, "meaning", "meanings");
}

export function formatSightingCount(sightings: number): string {
  return counted(sightings, "sighting", "sightings");
}

export function formatTimesMet(sightings: number): string {
  if (sightings === 0) {
    return "Not met yet";
  }
  return sightings === 1 ? "Met once" : `Met ${String(sightings)} times`;
}

export function formatPageReference(page: number): string {
  return `p. ${String(page)}`;
}
