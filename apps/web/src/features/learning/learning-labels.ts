import type {
  LearningLanguage,
  LearningStatus,
  SubtitleChoice,
} from "@lifeos/contracts";
import type { Wording } from "../../style";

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

const LANGUAGE_CODES: Readonly<Record<LearningLanguage, string>> = {
  english: "EN",
  french: "FR",
};

export function audioOptions({ messages }: Wording) {
  const { audioChoices } = messages.entry.learning;
  return (["english", "french"] as const).map((value) => ({
    value,
    label: LANGUAGE_CODES[value],
    accessibleLabel: audioChoices[value],
  }));
}

export function subtitleOptions({ messages }: Wording) {
  const { noSubtitlesShort, subtitleChoices } = messages.entry.learning;
  return (["english", "french", "none"] as const).map((value) => ({
    value,
    label: value === "none" ? noSubtitlesShort : LANGUAGE_CODES[value],
    accessibleLabel: subtitleChoices[value],
  }));
}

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
  { messages }: Wording,
): string {
  const { spokenLanguages, subtitlesText } = messages.entry.learning;
  return `${spokenLanguages[audioLanguage]}, ${subtitlesText[subtitles]}`;
}
