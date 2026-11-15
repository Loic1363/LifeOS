import {
  type Goals,
  type GoalsDraft,
  createGoals,
} from "../../domain/goals/goals.js";
import { InvalidInputError } from "../invalid-input-error.js";
import type { GoalsRepository } from "./goals-repository.js";

export class ReplaceGoals {
  constructor(private readonly goals: GoalsRepository) {}

  async execute(draft: GoalsDraft): Promise<Goals> {
    const created = createGoals(draft);
    if (!created.ok) {
      throw new InvalidInputError(created.issues);
    }
    await this.goals.save(created.value);
    return created.value;
  }
}
