import { ENGLISH, type FormatContext } from "./format-context";
import { quantityFormats } from "./quantities";

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const TWO_DIGITS = 2;
const SEPARATOR = " · ";

function twoDigits(value: number): string {
  return String(value).padStart(TWO_DIGITS, "0");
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

export function videoFormats(context: Pick<FormatContext, "tools" | "words">) {
  const { tools, words } = context;
  const { formatDuration } = quantityFormats(context);

  function formatVideoCount(videos: number): string {
    return tools.count(videos, words.nouns.video);
  }

  function formatHours(hours: number): string {
    return formatDuration(hours * SECONDS_PER_HOUR);
  }

  function formatEnglishWeekTotal(
    totalSeconds: number,
    goalHours: number,
  ): string {
    return words.videos.weekTotal(
      formatDuration(totalSeconds),
      formatHours(goalHours),
    );
  }

  function formatEnglishWeekParts(week: {
    readonly episodeCount: number;
    readonly seriesSeconds: number;
    readonly videoCount: number;
    readonly videoSeconds: number;
  }): string {
    return [
      words.videos.seriesTime(
        formatDuration(week.seriesSeconds),
        tools.count(week.episodeCount, words.nouns.episode),
      ),
      words.videos.videoTime(
        formatDuration(week.videoSeconds),
        formatVideoCount(week.videoCount),
      ),
    ].join(SEPARATOR);
  }

  function formatEpisodeEquivalence(episodeMinutes: number): string {
    return words.videos.episodeCountsAs(episodeMinutes);
  }

  function formatWeeklyEnglishGoal(hours: number): string {
    return words.videos.weeklyGoal(formatHours(hours));
  }

  function formatChannelSummary(channel: {
    readonly videoCount: number;
    readonly totalSeconds: number;
  }): string {
    return [
      formatVideoCount(channel.videoCount),
      formatDuration(channel.totalSeconds),
    ].join(SEPARATOR);
  }

  return {
    formatVideoCount,
    formatHours,
    formatEnglishWeekTotal,
    formatEnglishWeekParts,
    formatEpisodeEquivalence,
    formatWeeklyEnglishGoal,
    formatChannelSummary,
  };
}

export const {
  formatVideoCount,
  formatHours,
  formatEnglishWeekTotal,
  formatEnglishWeekParts,
  formatEpisodeEquivalence,
  formatWeeklyEnglishGoal,
  formatChannelSummary,
} = videoFormats(ENGLISH);
