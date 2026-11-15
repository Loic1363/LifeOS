import type { LearningLanguage } from "./learning-values.js";

export interface LearningDayTotals {
  readonly episodes: number;
  readonly episodesByAudio: Readonly<Record<LearningLanguage, number>>;
  readonly pagesRead: number;
}

export function learningDayTotals(
  audioLanguages: readonly LearningLanguage[],
  pagesReadPerBook: readonly number[],
): LearningDayTotals {
  return {
    episodes: audioLanguages.length,
    episodesByAudio: {
      english: audioLanguages.filter((language) => language === "english")
        .length,
      french: audioLanguages.filter((language) => language === "french").length,
    },
    pagesRead: pagesReadPerBook.reduce((sum, pages) => sum + pages, 0),
  };
}
