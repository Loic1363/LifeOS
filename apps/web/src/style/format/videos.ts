import { formatDuration } from "./quantities";

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const TWO_DIGITS = 2;
const SEPARATOR = " · ";

function twoDigits(value: number): string {
  return String(value).padStart(TWO_DIGITS, "0");
}

function counted(count: number, one: string, several: string): string {
  return `${String(count)} ${count === 1 ? one : several}`;
}

export function formatVideoLength(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  const hours = Math.floor(whole / SECONDS_PER_HOUR);
  const minutes = Math.floor((whole % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const rest = twoDigits(whole % SECONDS_PER_MINUTE);
  return hours === 0
    ? `${String(minutes)}:${rest}`
    : `${String(hours)}:${twoDigits(minutes)}:${rest}`;
}

export function formatVideoCount(videos: number): string {
  return counted(videos, "video", "videos");
}

export function formatHours(hours: number): string {
  return formatDuration(hours * SECONDS_PER_HOUR);
}

export function formatEnglishWeekTotal(
  totalSeconds: number,
  goalHours: number,
): string {
  return `${formatDuration(totalSeconds)} of ${formatHours(goalHours)}`;
}

export function formatEnglishWeekParts(week: {
  readonly episodeCount: number;
  readonly seriesSeconds: number;
  readonly videoCount: number;
  readonly videoSeconds: number;
}): string {
  return [
    `Series ${formatDuration(week.seriesSeconds)} (${counted(week.episodeCount, "episode", "episodes")})`,
    `Videos ${formatDuration(week.videoSeconds)} (${formatVideoCount(week.videoCount)})`,
  ].join(SEPARATOR);
}

export function formatEpisodeEquivalence(episodeMinutes: number): string {
  return `An episode counts as ${String(episodeMinutes)} min`;
}

export function formatWeeklyEnglishGoal(hours: number): string {
  return `${formatHours(hours)} of English a week`;
}

export function formatChannelSummary(channel: {
  readonly videoCount: number;
  readonly totalSeconds: number;
}): string {
  return [
    formatVideoCount(channel.videoCount),
    formatDuration(channel.totalSeconds),
  ].join(SEPARATOR);
}
