import { WEEKLY_ENGLISH_EPISODES_DEFAULT } from "../goals/goals.js";
import type { Viewing } from "../learning/viewings.js";
import type { ScoreWindow } from "./score-window.js";
import {
  type WeeklyCappedCriterion,
  weeklyCappedCriterion,
} from "./weekly-capped.js";

export type EpisodeViewing = Pick<Viewing, "day" | "audioLanguage">;

export type EnglishEpisodesCriterion = WeeklyCappedCriterion<"englishEpisodes">;

export function englishEpisodesCriterion(
  viewings: readonly EpisodeViewing[],
  window: ScoreWindow,
  weeklyTarget: number | null,
): EnglishEpisodesCriterion {
  return weeklyCappedCriterion(
    "englishEpisodes",
    viewings
      .filter((viewing) => viewing.audioLanguage === "english")
      .map((viewing) => ({ date: viewing.day, count: 1 })),
    window,
    weeklyTarget ?? WEEKLY_ENGLISH_EPISODES_DEFAULT,
  );
}
