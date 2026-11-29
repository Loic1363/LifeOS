import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import {
  type Settlement,
  isNothing,
  settlementOf,
} from "../../domain/plans/plan-settlement.js";
import type { Clock } from "../clock.js";
import type { PlanRepository } from "./plan-repository.js";
import type {
  LoadedPlans,
  PlanState,
  PlanTimelines,
} from "./plan-timelines.js";

export interface SettledPlans {
  readonly saved: number;
  readonly removed: number;
}

export function settlementOfState(
  state: PlanState,
  loaded: Pick<LoadedPlans, "today" | "historyFrom">,
): Settlement {
  return settlementOf({
    plan: state.plan,
    stored: state.stored,
    evidence: state.evidence,
    today: loaded.today,
    historyFrom: loaded.historyFrom,
  });
}

export async function storeSettlement(
  plans: PlanRepository,
  planId: number,
  settlement: Settlement,
): Promise<void> {
  if (isNothing(settlement)) {
    return;
  }
  await plans.removeOccurrences(planId, settlement.removals);
  await plans.saveOccurrences(settlement.saves);
}

export class SettlePlans {
  constructor(
    private readonly plans: PlanRepository,
    private readonly timelines: PlanTimelines,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<SettledPlans> {
    const today = defaultEntryDate(this.clock.now());
    const loaded = await this.timelines.load(today, today);
    let saved = 0;
    let removed = 0;
    for (const state of loaded.states) {
      const settlement = settlementOfState(state, loaded);
      await storeSettlement(this.plans, state.plan.id, settlement);
      saved += settlement.saves.length;
      removed += settlement.removals.length;
    }
    return { saved, removed };
  }
}
