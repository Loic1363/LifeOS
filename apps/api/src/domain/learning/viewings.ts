import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import {
  FIRST_VIEWING_LANGUAGES,
  type LearningLanguage,
  type SubtitleChoice,
  type ViewingLanguages,
} from "./learning-values.js";

export interface ViewingDetails {
  readonly episodeId: number;
  readonly day: CalendarDate;
  readonly audioLanguage: LearningLanguage;
  readonly subtitles: SubtitleChoice;
}

export interface Viewing extends ViewingDetails {
  readonly id: number;
}

function byDayThenEntry(left: Viewing, right: Viewing): number {
  return compareCalendarDates(left.day, right.day) || left.id - right.id;
}

export function oldestFirst(viewings: readonly Viewing[]): readonly Viewing[] {
  return [...viewings].sort(byDayThenEntry);
}

export function newestFirst(viewings: readonly Viewing[]): readonly Viewing[] {
  return [...oldestFirst(viewings)].reverse();
}

export function latestViewing(viewings: readonly Viewing[]): Viewing | null {
  return oldestFirst(viewings).at(-1) ?? null;
}

export function languagesOfNextViewing(
  viewings: readonly Viewing[],
): ViewingLanguages {
  const latest = latestViewing(viewings);
  return latest === null
    ? FIRST_VIEWING_LANGUAGES
    : { audioLanguage: latest.audioLanguage, subtitles: latest.subtitles };
}

export function viewingCountByEpisode(
  viewings: readonly Viewing[],
): ReadonlyMap<number, number> {
  const counts = new Map<number, number>();
  for (const viewing of viewings) {
    counts.set(viewing.episodeId, (counts.get(viewing.episodeId) ?? 0) + 1);
  }
  return counts;
}
