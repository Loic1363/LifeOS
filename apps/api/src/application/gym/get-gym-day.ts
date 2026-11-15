import { gymDaySummary } from "../../domain/gym/gym-session.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate } from "../day-log/day-date.js";
import type { GymRepository } from "./gym-repository.js";
import {
  type GymDayView,
  loadCatalog,
  routineNamesOf,
  workoutViews,
} from "./gym-views.js";

export class GetGymDay {
  constructor(
    private readonly gym: GymRepository,
    private readonly clock: Clock,
  ) {}

  async execute(dateText: string): Promise<GymDayView> {
    const date = requirePastOrPresentDate(dateText, this.clock);
    const workouts = await this.gym.findWorkoutsBetween(date, date);
    const routines = await this.gym.listRoutines();
    return {
      date,
      workouts: workoutViews(workouts, routineNamesOf(routines)),
      summary: gymDaySummary(workouts),
      catalog: await loadCatalog(this.gym),
    };
  }
}
