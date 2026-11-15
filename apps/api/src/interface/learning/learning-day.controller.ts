import {
  Controller,
  Get,
  Header,
  Inject,
  Param,
  StreamableFile,
} from "@nestjs/common";
import type {
  LearningDayPath,
  LearningDayResponse,
  RecordIdPath,
} from "@lifeos/contracts";
import { GetCover } from "../../application/learning/get-cover.js";
import { GetLearningDay } from "../../application/learning/get-learning-day.js";
import {
  learningDayPathPipe,
  recordIdPathPipe,
} from "../validation/contract-pipes.js";
import { found } from "./found.js";
import { toLearningDayResponse } from "./learning-response.js";

export const COVER_CACHE_CONTROL = "public, max-age=31536000, immutable";

@Controller("learning")
export class LearningDayController {
  constructor(
    @Inject(GetLearningDay) private readonly getLearningDay: GetLearningDay,
    @Inject(GetCover) private readonly getCover: GetCover,
  ) {}

  @Get("days/:date")
  async day(
    @Param(learningDayPathPipe) path: LearningDayPath,
  ): Promise<LearningDayResponse> {
    return toLearningDayResponse(await this.getLearningDay.execute(path.date));
  }

  @Get("covers/:id")
  @Header("Cache-Control", COVER_CACHE_CONTROL)
  async cover(
    @Param(recordIdPathPipe) path: RecordIdPath,
  ): Promise<StreamableFile> {
    const cover = found(await this.getCover.execute(Number(path.id)));
    return new StreamableFile(cover.content, {
      type: cover.mediaType,
      length: cover.content.length,
    });
  }
}
