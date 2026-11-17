import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import {
  type AchievementStates,
  type Character,
  achievementStatesOf,
  characterOf,
} from "../../domain/milestones/character.js";
import type { Clock } from "../clock.js";
import type { ScoreRepositories } from "../score/score-sources.js";
import type { AchievementCatalogue } from "./achievement-catalogue.js";
import { loadLifeHistory } from "./life-history-reader.js";
import type { MilestonesRepository } from "./milestones-repository.js";
import type { MilestonesRunner } from "./milestones-runner.js";

export class GetMilestones {
  constructor(
    private readonly repositories: ScoreRepositories,
    private readonly milestones: MilestonesRepository,
    private readonly catalogue: AchievementCatalogue,
    private readonly runner: Pick<MilestonesRunner, "settled">,
    private readonly clock: Clock,
  ) {}

  async character(): Promise<Character> {
    await this.runner.settled();
    const today = defaultEntryDate(this.clock.now());
    const [history, records] = await Promise.all([
      loadLifeHistory(this.repositories, today),
      this.milestones.load(),
    ]);
    return characterOf(records, history, this.catalogue, today);
  }

  async achievements(): Promise<AchievementStates> {
    await this.runner.settled();
    const today = defaultEntryDate(this.clock.now());
    const [history, records] = await Promise.all([
      loadLifeHistory(this.repositories, today),
      this.milestones.load(),
    ]);
    return achievementStatesOf(records, history, this.catalogue, today);
  }
}
