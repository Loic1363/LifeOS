import type { Goals } from "../../domain/goals/goals.js";
import type { GoalsRepository } from "./goals-repository.js";

export class GetGoals {
  constructor(private readonly goals: GoalsRepository) {}

  async execute(): Promise<Goals> {
    return this.goals.load();
  }
}
