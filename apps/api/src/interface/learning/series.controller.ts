import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import type {
  AddSeriesInput,
  NextViewingInput,
  RecordIdPath,
  SeriesDetail,
  SeriesListResponse,
  SeriesSearchQuery,
  SeriesSearchResponse,
  SeriesUpdateInput,
  SeriesVocabulary,
  ViewingInput,
  ViewingUpdateInput,
} from "@lifeos/contracts";
import { ManageSeries } from "../../application/learning/manage-series.js";
import { ManageViewings } from "../../application/learning/manage-viewings.js";
import { ManageVocabulary } from "../../application/learning/manage-vocabulary.js";
import type { SeriesRecord } from "../../application/learning/series-repository.js";
import {
  addSeriesInputPipe,
  nextViewingInputPipe,
  recordIdPathPipe,
  seriesSearchQueryPipe,
  seriesUpdateInputPipe,
  viewingInputPipe,
  viewingUpdateInputPipe,
} from "../validation/contract-pipes.js";
import { found, removed } from "./found.js";
import {
  toSeriesDetail,
  toSeriesListResponse,
  toSeriesSearchResponse,
} from "./learning-response.js";
import { toSeriesVocabulary } from "./place-vocabulary-response.js";

export const SERIES_ALREADY_ADDED_MESSAGE =
  "This series is already in your library";

@Controller("learning")
export class SeriesController {
  constructor(
    @Inject(ManageSeries) private readonly series: ManageSeries,
    @Inject(ManageViewings) private readonly viewings: ManageViewings,
    @Inject(ManageVocabulary) private readonly vocabulary: ManageVocabulary,
  ) {}

  private async detail(series: SeriesRecord): Promise<SeriesDetail> {
    return toSeriesDetail(series, await this.vocabulary.metInSeries(series.id));
  }

  @Get("series/search")
  async search(
    @Query(seriesSearchQueryPipe) query: SeriesSearchQuery,
  ): Promise<SeriesSearchResponse> {
    return toSeriesSearchResponse(await this.series.search(query.q));
  }

  @Get("series")
  async list(): Promise<SeriesListResponse> {
    return toSeriesListResponse(
      await this.series.list(),
      await this.vocabulary.everyWord(),
    );
  }

  @Post("series")
  async add(
    @Body(addSeriesInputPipe) input: AddSeriesInput,
  ): Promise<SeriesDetail> {
    const addition = await this.series.add(input.tvmazeId);
    if (addition.outcome === "already_added") {
      throw new ConflictException(SERIES_ALREADY_ADDED_MESSAGE);
    }
    if (addition.outcome === "unknown") {
      throw new NotFoundException();
    }
    return this.detail(addition.series);
  }

  @Get("series/:id")
  async get(
    @Param(recordIdPathPipe) path: RecordIdPath,
  ): Promise<SeriesDetail> {
    return this.detail(found(await this.series.find(Number(path.id))));
  }

  @Get("series/:id/vocabulary")
  async vocabularyOf(
    @Param(recordIdPathPipe) path: RecordIdPath,
  ): Promise<SeriesVocabulary> {
    const series = found(await this.series.find(Number(path.id)));
    return toSeriesVocabulary(
      series,
      await this.vocabulary.metInSeries(series.id),
    );
  }

  @Put("series/:id")
  async update(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body(seriesUpdateInputPipe) input: SeriesUpdateInput,
  ): Promise<SeriesDetail> {
    return this.detail(
      found(await this.series.setStatus(Number(path.id), input.status)),
    );
  }

  @Delete("series/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param(recordIdPathPipe) path: RecordIdPath): Promise<void> {
    removed(await this.series.remove(Number(path.id)));
  }

  @Post("series/:id/refresh")
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Param(recordIdPathPipe) path: RecordIdPath,
  ): Promise<SeriesDetail> {
    return this.detail(found(await this.series.refresh(Number(path.id))));
  }

  @Post("series/:id/viewings/next")
  async addNextViewing(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body(nextViewingInputPipe) input: NextViewingInput,
  ): Promise<SeriesDetail> {
    return this.detail(
      found(await this.viewings.addNext(Number(path.id), input)),
    );
  }

  @Post("series/:id/viewings")
  async addViewing(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body(viewingInputPipe) input: ViewingInput,
  ): Promise<SeriesDetail> {
    return this.detail(
      found(await this.viewings.add(Number(path.id), input.episodeId, input)),
    );
  }

  @Put("viewings/:id")
  async updateViewing(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body(viewingUpdateInputPipe) input: ViewingUpdateInput,
  ): Promise<SeriesDetail> {
    return this.detail(
      found(await this.viewings.update(Number(path.id), input)),
    );
  }

  @Delete("viewings/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeViewing(
    @Param(recordIdPathPipe) path: RecordIdPath,
  ): Promise<void> {
    removed(await this.viewings.remove(Number(path.id)));
  }
}
