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
} from "@nestjs/common";
import type {
  GymExercise,
  GymExerciseInput,
  GymExercisesResponse,
  GymRoutine,
  GymRoutineFields,
  GymRoutineOrderInput,
  GymRoutineSession,
  GymRoutinesResponse,
  RecordIdPath,
} from "@lifeos/contracts";
import { ManageExercises } from "../../application/gym/manage-exercises.js";
import { ManageRoutines } from "../../application/gym/manage-routines.js";
import { found, removed } from "../learning/found.js";
import {
  gymExerciseInputPipe,
  gymRoutineInputPipe,
  gymRoutineOrderInputPipe,
  recordIdPathPipe,
} from "../validation/contract-pipes.js";
import {
  toExerciseResponse,
  toExercisesResponse,
  toRoutineResponse,
  toRoutineSessionResponse,
  toRoutinesResponse,
} from "./gym-response.js";

@Controller("gym")
export class GymLibraryController {
  constructor(
    @Inject(ManageExercises) private readonly exercises: ManageExercises,
    @Inject(ManageRoutines) private readonly routines: ManageRoutines,
  ) {}

  @Get("exercises")
  async listExercises(): Promise<GymExercisesResponse> {
    return toExercisesResponse(await this.exercises.list());
  }

  @Post("exercises")
  async addExercise(
    @Body(gymExerciseInputPipe) input: GymExerciseInput,
  ): Promise<GymExercise> {
    return toExerciseResponse(await this.exercises.add(input));
  }

  @Put("exercises/:id")
  async updateExercise(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body(gymExerciseInputPipe) input: GymExerciseInput,
  ): Promise<GymExercise> {
    return toExerciseResponse(
      found(await this.exercises.update(Number(path.id), input)),
    );
  }

  @Delete("exercises/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeExercise(
    @Param(recordIdPathPipe) path: RecordIdPath,
  ): Promise<void> {
    removed(await this.exercises.remove(Number(path.id)));
  }

  @Get("routines")
  async listRoutines(): Promise<GymRoutinesResponse> {
    return toRoutinesResponse(await this.routines.list());
  }

  @Post("routines")
  async addRoutine(
    @Body(gymRoutineInputPipe) input: GymRoutineFields,
  ): Promise<GymRoutine> {
    return toRoutineResponse(await this.routines.add(input));
  }

  @Put("routines/order")
  async orderRoutines(
    @Body(gymRoutineOrderInputPipe) input: GymRoutineOrderInput,
  ): Promise<GymRoutinesResponse> {
    return toRoutinesResponse(await this.routines.order(input.routineIds));
  }

  @Get("routines/:id/session")
  async routineSession(
    @Param(recordIdPathPipe) path: RecordIdPath,
  ): Promise<GymRoutineSession> {
    return toRoutineSessionResponse(
      found(await this.routines.session(Number(path.id))),
    );
  }

  @Put("routines/:id")
  async updateRoutine(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body(gymRoutineInputPipe) input: GymRoutineFields,
  ): Promise<GymRoutine> {
    return toRoutineResponse(
      found(await this.routines.update(Number(path.id), input)),
    );
  }

  @Delete("routines/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeRoutine(
    @Param(recordIdPathPipe) path: RecordIdPath,
  ): Promise<void> {
    removed(await this.routines.remove(Number(path.id)));
  }
}
