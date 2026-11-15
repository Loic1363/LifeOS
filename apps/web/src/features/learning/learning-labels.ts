import type {
  LearningLanguage,
  LearningStatus,
  SubtitleChoice,
} from "@lifeos/contracts";

export type StatusLabels = Readonly<Record<LearningStatus, string>>;

export const SERIES_STATUS_LABELS: StatusLabels = {
  want: "Want to watch",
  in_progress: "Watching",
  finished: "Finished",
  dropped: "Dropped",
};

export const BOOK_STATUS_LABELS: StatusLabels = {
  want: "Want to read",
  in_progress: "Reading",
  finished: "Finished",
  dropped: "Dropped",
};

export const STATUS_ORDER: readonly LearningStatus[] = [
  "in_progress",
  "want",
  "finished",
  "dropped",
];

export const LANGUAGE_LABELS: Readonly<Record<LearningLanguage, string>> = {
  english: "English",
  french: "French",
};

export const LANGUAGE_OPTIONS = [
  { value: "french", label: "French" },
  { value: "english", label: "English" },
] as const;

export const AUDIO_OPTIONS = [
  { value: "english", label: "EN", accessibleLabel: "English audio" },
  { value: "french", label: "FR", accessibleLabel: "French audio" },
] as const;

export const SUBTITLE_OPTIONS = [
  { value: "english", label: "EN", accessibleLabel: "English subtitles" },
  { value: "french", label: "FR", accessibleLabel: "French subtitles" },
  { value: "none", label: "None", accessibleLabel: "No subtitles" },
] as const;

const SUBTITLE_TEXT: Readonly<Record<SubtitleChoice, string>> = {
  english: "English subtitles",
  french: "French subtitles",
  none: "no subtitles",
};

export function seasonLabel(seasonNumber: number): string {
  return seasonNumber === 0 ? "Specials" : `Season ${String(seasonNumber)}`;
}

export function statusOptions(labels: StatusLabels) {
  return STATUS_ORDER.map((status) => ({
    value: status,
    label: labels[status],
  }));
}

export function viewingLanguagesText(
  audioLanguage: LearningLanguage,
  subtitles: SubtitleChoice,
): string {
  return `${LANGUAGE_LABELS[audioLanguage]}, ${SUBTITLE_TEXT[subtitles]}`;
}
