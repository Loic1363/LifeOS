import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import {
  type MilestoneRecords,
  milestoneAdditions,
} from "../../domain/milestones/milestone-records.js";
import type { Clock } from "../clock.js";
import type { ScoreRepositories } from "../score/score-sources.js";
import type { AchievementCatalogue } from "./achievement-catalogue.js";
import { loadLifeHistory } from "./life-history-reader.js";
import type { MilestonesRepository } from "./milestones-repository.js";

export class RunMilestones {
  constructor(
    private readonly repositories: ScoreRepositories,
    private readonly milestones: MilestonesRepository,
    private readonly catalogue: AchievementCatalogue,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<MilestoneRecords> {
    const today = defaultEntryDate(this.clock.now());
    const [history, records] = await Promise.all([
      loadLifeHistory(this.repositories, today),
      this.milestones.load(),
    ]);
    const additions = milestoneAdditions(
      records,
      history,
      this.catalogue,
      today,
    );
    await this.milestones.addDailyXp(additions.dailyXp);
    await this.milestones.addTraitWeeks(additions.traitWeeks);
    await this.milestones.addUnlockedTiers(additions.unlockedTiers);
    await this.milestones.addLevelUps(additions.levelUps);
    return additions;
  }
}
