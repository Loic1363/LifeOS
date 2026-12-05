import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import { isoWeekEnd, isoWeekOf, isoWeekStart } from "../calendar/iso-week.js";
import type { Video } from "./video.js";
import type { Viewing } from "./viewings.js";

export const EPISODE_EQUIVALENT_MINUTES = 40;

const SECONDS_PER_MINUTE = 60;

export const EPISODE_EQUIVALENT_SECONDS =
  EPISODE_EQUIVALENT_MINUTES * SECONDS_PER_MINUTE;

export type EpisodeViewing = Pick<Viewing, "day" | "audioLanguage">;
export type WatchedVideo = Pick<Video, "day" | "durationSeconds">;

export interface WeekSpan {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

export interface EnglishWeekTime extends WeekSpan {
  readonly episodeCount: number;
  readonly seriesSeconds: number;
  readonly videoCount: number;
  readonly videoSeconds: number;
  readonly totalSeconds: number;
}

export function episodesWorthOf(durationSeconds: number): number {
  return durationSeconds / EPISODE_EQUIVALENT_SECONDS;
}

export function englishViewings<Watched extends EpisodeViewing>(
  viewings: readonly Watched[],
): readonly Watched[] {
  return viewings.filter((viewing) => viewing.audioLanguage === "english");
}

export function weekSpanOf(date: CalendarDate): WeekSpan {
  const week = isoWeekOf(date);
  return { from: isoWeekStart(week), to: isoWeekEnd(week) };
}

export function englishTimeOfWeek(
  viewings: readonly EpisodeViewing[],
  videos: readonly WatchedVideo[],
  date: CalendarDate,
): EnglishWeekTime {
  const { from, to } = weekSpanOf(date);
  const isInWeek = ({ day }: { readonly day: CalendarDate }): boolean =>
    compareCalendarDates(day, from) >= 0 && compareCalendarDates(day, to) <= 0;
  const episodeCount = englishViewings(viewings).filter(isInWeek).length;
  const watched = videos.filter(isInWeek);
  const seriesSeconds = episodeCount * EPISODE_EQUIVALENT_SECONDS;
  const videoSeconds = watched.reduce(
    (total, video) => total + video.durationSeconds,
    0,
  );
  return {
    from,
    to,
    episodeCount,
    seriesSeconds,
    videoCount: watched.length,
    videoSeconds,
    totalSeconds: seriesSeconds + videoSeconds,
  };
}
