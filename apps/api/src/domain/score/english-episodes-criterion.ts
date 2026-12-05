import { WEEKLY_ENGLISH_EPISODES_DEFAULT } from "../goals/goals.js";
import {
  type EpisodeViewing,
  type WatchedVideo,
  englishViewings,
  episodesWorthOf,
} from "../learning/english-time.js";
import type { ScoreWindow } from "./score-window.js";
import {
  type WeeklyCappedCriterion,
  weeklyCappedCriterion,
} from "./weekly-capped.js";

export type { EpisodeViewing, WatchedVideo };

export type EnglishEpisodesCriterion = WeeklyCappedCriterion<"englishEpisodes">;

export function englishEpisodesCriterion(
  viewings: readonly EpisodeViewing[],
  videos: readonly WatchedVideo[],
  window: ScoreWindow,
  weeklyTarget: number | null,
): EnglishEpisodesCriterion {
  return weeklyCappedCriterion(
    "englishEpisodes",
    [
      ...englishViewings(viewings).map((viewing) => ({
        date: viewing.day,
        count: 1,
      })),
      ...videos.map((video) => ({
        date: video.day,
        count: episodesWorthOf(video.durationSeconds),
      })),
    ],
    window,
    weeklyTarget ?? WEEKLY_ENGLISH_EPISODES_DEFAULT,
  );
}
