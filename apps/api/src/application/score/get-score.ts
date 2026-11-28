import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import {
  type EvolutionScore,
  evolutionScore,
} from "../../domain/score/evolution-score.js";
import { scoreChangeReference } from "../../domain/score/score-history.js";
import { scoreSourcesCountedFrom } from "../../domain/fresh-start/counted-history.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate } from "../day-log/day-date.js";
import {
  NEVER_RESET,
  type TrackingStartReader,
  countedFrom,
} from "../fresh-start/tracking-start-reader.js";
import { type ScoreRepositories, loadScoreSources } from "./score-sources.js";

export interface ScoreView {
  readonly score: EvolutionScore;
  readonly earlier: EvolutionScore;
}

export class GetScore {
  constructor(
    private readonly repositories: ScoreRepositories,
    private readonly clock: Clock,
    private readonly trackingStart: TrackingStartReader = NEVER_RESET,
  ) {}

  async execute(dateText?: string): Promise<ScoreView> {
    const date =
      dateText === undefined
        ? defaultEntryDate(this.clock.now())
        : requirePastOrPresentDate(dateText, this.clock);
    const reference = scoreChangeReference(date);
    const [loaded, start] = await Promise.all([
      loadScoreSources(this.repositories, reference, date),
      countedFrom(this.trackingStart),
    ]);
    const sources = scoreSourcesCountedFrom(loaded, start);
    return {
      score: evolutionScore(sources, date),
      earlier: evolutionScore(sources, reference),
    };
  }
}
