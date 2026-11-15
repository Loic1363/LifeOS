import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import type {
  GymDayPath,
  GymDayResponse,
  GymOverviewQuery,
  GymOverviewResponse,
  GymWorkout,
  GymWorkoutFields,
  RecordIdPath,
} from "@lifeos/contracts";
import { GetGymDay } from "../../application/gym/get-gym-day.js";
import { GetGymOverview } from "../../application/gym/get-gym-overview.js";
import { ManageWorkouts } from "../../application/gym/manage-workouts.js";
import { found, removed } from "../learning/found.js";
import {
  gymDayPathPipe,
  gymOverviewQueryPipe,
  gymWorkoutInputPipe,
  recordIdPathPipe,
} from "../validation/contract-pipes.js";
import {
  toGymDayResponse,
  toGymOverviewResponse,
  toWorkoutResponse,
} from "./gym-response.js";

@Controller("gym")
export class GymWorkoutsController {
  constructor(
    @Inject(ManageWorkouts) private readonly workouts: ManageWorkouts,
    @Inject(GetGymDay) private readonly getGymDay: GetGymDay,
    @Inject(GetGymOverview) private readonly getGymOverview: GetGymOverview,
  ) {}

  @Get("days/:date")
  async day(@Param(gymDayPathPipe) path: GymDayPath): Promise<GymDayResponse> {
    return toGymDayResponse(await this.getGymDay.execute(path.date));
  }

  @Get("overview")
  async overview(
    @Query(gymOverviewQueryPipe) query: GymOverviewQuery,
  ): Promise<GymOverviewResponse> {
    return toGymOverviewResponse(await this.getGymOverview.execute(query.date));
  }

  @Post("workouts")
  async addWorkout(
    @Body(gymWorkoutInputPipe) input: GymWorkoutFields,
  ): Promise<GymWorkout> {
    return toWorkoutResponse(await this.workouts.add(input));
  }

  @Put("workouts/:id")
  async updateWorkout(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body(gymWorkoutInputPipe) input: GymWorkoutFields,
  ): Promise<GymWorkout> {
    return toWorkoutResponse(
      found(await this.workouts.update(Number(path.id), input)),
    );
  }

  @Delete("workouts/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeWorkout(
    @Param(recordIdPathPipe) path: RecordIdPath,
  ): Promise<void> {
    removed(await this.workouts.remove(Number(path.id)));
  }
}
