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
  RecordIdPath,
  StatisticsChart,
  StatisticsChartInput,
  StatisticsChartOrderInput,
  StatisticsChartsResponse,
} from "@lifeos/contracts";
import { ManageStatisticsCharts } from "../../application/statistics/manage-statistics-charts.js";
import { found, removed } from "../learning/found.js";
import {
  recordIdPathPipe,
  statisticsChartInputPipe,
  statisticsChartOrderInputPipe,
} from "../validation/contract-pipes.js";
import {
  toChartDraft,
  toChartResponse,
  toChartsResponse,
} from "./statistics-charts-response.js";

@Controller("statistics/charts")
export class StatisticsChartsController {
  constructor(
    @Inject(ManageStatisticsCharts)
    private readonly charts: ManageStatisticsCharts,
  ) {}

  @Get()
  async list(): Promise<StatisticsChartsResponse> {
    return toChartsResponse(await this.charts.list());
  }

  @Post()
  async add(
    @Body(statisticsChartInputPipe) input: StatisticsChartInput,
  ): Promise<StatisticsChart> {
    return toChartResponse(await this.charts.add(toChartDraft(input)));
  }

  @Put("order")
  async reorder(
    @Body(statisticsChartOrderInputPipe) input: StatisticsChartOrderInput,
  ): Promise<StatisticsChartsResponse> {
    return toChartsResponse(await this.charts.reorder(input.chartIds));
  }

  @Put(":id")
  async update(
    @Param(recordIdPathPipe) path: RecordIdPath,
    @Body(statisticsChartInputPipe) input: StatisticsChartInput,
  ): Promise<StatisticsChart> {
    return toChartResponse(
      found(await this.charts.update(Number(path.id), toChartDraft(input))),
    );
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param(recordIdPathPipe) path: RecordIdPath): Promise<void> {
    removed(await this.charts.remove(Number(path.id)));
  }
}
