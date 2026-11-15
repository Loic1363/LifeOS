export const LEARNING_STATUSES = [
  "want",
  "in_progress",
  "finished",
  "dropped",
] as const;
export const LEARNING_LANGUAGES = ["english", "french"] as const;
export const SUBTITLE_CHOICES = ["english", "french", "none"] as const;

export type LearningStatus = (typeof LEARNING_STATUSES)[number];
export type LearningLanguage = (typeof LEARNING_LANGUAGES)[number];
export type SubtitleChoice = (typeof SUBTITLE_CHOICES)[number];

export interface ViewingLanguages {
  readonly audioLanguage: LearningLanguage;
  readonly subtitles: SubtitleChoice;
}

export const FIRST_VIEWING_LANGUAGES: ViewingLanguages = {
  audioLanguage: "english",
  subtitles: "english",
};

export function statusOnceStarted(status: LearningStatus): LearningStatus {
  return status === "want" ? "in_progress" : status;
}
