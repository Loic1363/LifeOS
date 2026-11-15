import { areaNames, type AreaName } from "../style";

export const TODAY_PATH = "/";
export const STYLE_GUIDE_PATH = "/style-guide";
export const AREA_PATH = "/areas/:area";
export const CALENDAR_PATH = "/calendar";
export const SERIES_VOCABULARY_PATH = "/areas/learning/series/:id/vocabulary";
export const BOOK_VOCABULARY_PATH = "/areas/learning/books/:id/vocabulary";
export const VOCABULARY_EPISODE_PARAMETER = "episode";
export const VOCABULARY_WORD_PARAMETER = "word";

export function areaPath(area: AreaName): string {
  return `/areas/${area}`;
}

export function seriesVocabularyPath(
  seriesId: number,
  episodeId: number | null = null,
): string {
  const page = `${areaPath("learning")}/series/${String(seriesId)}/vocabulary`;
  return episodeId === null
    ? page
    : `${page}?${VOCABULARY_EPISODE_PARAMETER}=${String(episodeId)}`;
}

export function bookVocabularyPath(bookId: number): string {
  return `${areaPath("learning")}/books/${String(bookId)}/vocabulary`;
}

export function areaNamed(name: string | undefined): AreaName | null {
  return areaNames.find((area) => area === name) ?? null;
}
