import type { Goals } from "../../domain/goals/goals.js";

export interface GoalsRepository {
  load(): Promise<Goals>;
  save(goals: Goals): Promise<void>;
}

export const GOALS_REPOSITORY = Symbol("GoalsRepository");
