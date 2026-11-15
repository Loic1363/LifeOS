import type { GoalsRepository } from "../src/application/goals/goals-repository.js";
import { EMPTY_GOALS, type Goals } from "../src/domain/goals/goals.js";

export class FakeGoalsRepository implements GoalsRepository {
  constructor(private goals: Goals = EMPTY_GOALS) {}

  load(): Promise<Goals> {
    return Promise.resolve(this.goals);
  }

  save(goals: Goals): Promise<void> {
    this.goals = goals;
    return Promise.resolve();
  }
}
