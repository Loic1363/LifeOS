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
  EnglishWeek,
  EnglishWeekQuery,
  RecordIdPath,
  VideoDetail,
  VideoInput,
  VideoListResponse,
  VideoPreviewQuery,
  VideoPreviewResponse,
  VideoUpdateInput,
} from "@lifeos/contracts";
import { GetEnglishWeek } from "../../application/learning/get-english-week.js";
import {
  ManageVideos,
  type VideoOfChannel,
} from "../../application/learning/manage-videos.js";
import { ManageVocabulary } from "../../application/learning/manage-vocabulary.js";
import { PreviewVideo } from "../../application/learning/preview-video.js";
import {
  englishWeekQueryPipe,
  recordIdPathPipe,
  videoInputPipe,
  videoPreviewQueryPipe,
  videoUpdateInputPipe,
} from "../validation/contract-pipes.js";
import { found, removed } from "./found.js";
import {
  toEnglishWeekResponse,
  toVideoDetail,
  toVideoListResponse,
  toVideoPreviewResponse,
} from "./video-response.js";

@Controller("learning")
export class VideosController {
  constructor(
    @Inject(PreviewVideo) private readonly previewVideo: PreviewVideo,
    @Inject(ManageVideos) private readonly videos: ManageVideos,
    @Inject(ManageVocabulary) private readonly vocabulary: ManageVocabulary,
    @Inject(GetEnglishWeek) private readonly englishWeek: GetEnglishWeek,
  ) {}

  private async detail(entry: VideoOfChannel): Promise<VideoDetail> {
    return toVideoDetail(
      entry,
      await this.vocabulary.metInVideo(entry.video.id),
    );
  }

  @Get("videos/preview")
  async preview(
    @Query(videoPreviewQueryPipe) query: VideoPreviewQuery,
  ): Promise<VideoPreviewResponse> {
    return toVideoPreviewResponse(await this.previewVideo.execute(query.url));
  }

  @Get("videos")
  async list(): Promise<VideoListResponse> {
    return toVideoListResponse(
      await this.videos.library(),
      await this.vocabulary.everyWord(),
    );
  }

  @Post("videos")
  async add(@Body(videoInputPipe) input: VideoInput): Promise<VideoDetail> {
    return this.detail(await this.videos.add(input));
  }

  @Get("videos/:id")
  async get(@Param(recordIdPathPipe) path: RecordIdPath): Promise<VideoDetail> {
    return this.detail(found(await this.videos.find(Number(path.id))));
  }

  @Put("videos/:id")
  async update(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body(videoUpdateInputPipe) input: VideoUpdateInput,
  ): Promise<VideoDetail> {
    return this.detail(found(await this.videos.update(Number(path.id), input)));
  }

  @Delete("videos/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param(recordIdPathPipe) path: RecordIdPath): Promise<void> {
    removed(await this.videos.remove(Number(path.id)));
  }

  @Get("english-week")
  async week(
    @Query(englishWeekQueryPipe) query: EnglishWeekQuery,
  ): Promise<EnglishWeek> {
    return toEnglishWeekResponse(await this.englishWeek.execute(query.date));
  }
}
