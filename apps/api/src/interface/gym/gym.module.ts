import { Module } from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import {
  GOALS_REPOSITORY,
  type GoalsRepository,
} from "../../application/goals/goals-repository.js";
import { GetGymDay } from "../../application/gym/get-gym-day.js";
import { GetGymOverview } from "../../application/gym/get-gym-overview.js";
import {
  GYM_REPOSITORY,
  type GymRepository,
} from "../../application/gym/gym-repository.js";
import { ManageExercises } from "../../application/gym/manage-exercises.js";
import { ManageRoutines } from "../../application/gym/manage-routines.js";
import { ManageWorkouts } from "../../application/gym/manage-workouts.js";
import { ClockModule } from "../clock/clock.module.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { GymLibraryController } from "./gym-library.controller.js";
import { GymWorkoutsController } from "./gym-workouts.controller.js";

@Module({
  imports: [RepositoryModule, ClockModule],
  controllers: [GymLibraryController, GymWorkoutsController],
  providers: [
    {
      provide: ManageExercises,
      useFactory: (gym: GymRepository) => new ManageExercises(gym),
      inject: [GYM_REPOSITORY],
    },
    {
      provide: ManageRoutines,
      useFactory: (gym: GymRepository) => new ManageRoutines(gym),
      inject: [GYM_REPOSITORY],
    },
    {
      provide: ManageWorkouts,
      useFactory: (gym: GymRepository, clock: Clock) =>
        new ManageWorkouts(gym, clock),
      inject: [GYM_REPOSITORY, CLOCK],
    },
    {
      provide: GetGymDay,
      useFactory: (gym: GymRepository, clock: Clock) =>
        new GetGymDay(gym, clock),
      inject: [GYM_REPOSITORY, CLOCK],
    },
    {
      provide: GetGymOverview,
      useFactory: (gym: GymRepository, goals: GoalsRepository, clock: Clock) =>
        new GetGymOverview(gym, goals, clock),
      inject: [GYM_REPOSITORY, GOALS_REPOSITORY, CLOCK],
    },
  ],
})
export class GymModule {}
