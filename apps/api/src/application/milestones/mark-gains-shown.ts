import {
  unshownGains,
  unshownHistory,
} from "../../domain/milestones/coins/gains.js";
import type { Clock } from "../clock.js";
import type { RewardsRepository } from "./rewards-repository.js";

export interface GainsShown {
  readonly ids: readonly number[];
  readonly history: boolean;
}

export class MarkGainsShown {
  constructor(
    private readonly rewards: Pick<RewardsRepository, "load" | "markShown">,
    private readonly clock: Clock,
  ) {}

  async execute(shown: GainsShown): Promise<void> {
    const { coinEntries } = await this.rewards.load();
    const gains = unshownGains(coinEntries)
      .map((entry) => entry.id)
      .filter((id) => shown.ids.includes(id));
    const history = shown.history
      ? unshownHistory(coinEntries).map((entry) => entry.id)
      : [];
    await this.rewards.markShown([...gains, ...history], this.clock.now());
  }
}
