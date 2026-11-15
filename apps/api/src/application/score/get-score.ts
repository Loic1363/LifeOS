import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import {
  type EvolutionScore,
  evolutionScore,
} from "../../domain/score/evolution-score.js";
import { scoreChangeReference } from "../../domain/score/score-history.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate } from "../day-log/day-date.js";
import { type ScoreRepositories, loadScoreSources } from "./score-sources.js";

export interface ScoreView {
  readonly score: EvolutionScore;
  readonly earlier: EvolutionScore;
}

export class GetScore {
  constructor(
    private readonly repositories: ScoreRepositories,
    private readonly clock: Clock,
  ) {}

  async execute(dateText?: string): Promise<ScoreView> {
    const date =
      dateText === undefined
        ? defaultEntryDate(this.clock.now())
        : requirePastOrPresentDate(dateText, this.clock);
    const reference = scoreChangeReference(date);
    const sources = await loadScoreSources(this.repositories, reference, date);
    return {
      score: evolutionScore(sources, date),
      earlier: evolutionScore(sources, reference),
    };
  }
}
