import { Controller, Get, Inject, Query } from "@nestjs/common";
import type {
  StatisticsAftermathQuery,
  StatisticsAftermathResponse,
  StatisticsBestDaysQuery,
  StatisticsBestDaysResponse,
  StatisticsDriversQuery,
  StatisticsDriversResponse,
  StatisticsProgressQuery,
  StatisticsProgressResponse,
} from "@lifeos/contracts";
import { ChooseLanguage } from "../../application/settings/choose-language.js";
import { ReadDaysSinceStart } from "../../application/statistics/read-days-since-start.js";
import {
  statisticsAftermathQueryPipe,
  statisticsBestDaysQueryPipe,
  statisticsDriversQueryPipe,
  statisticsProgressQueryPipe,
} from "../validation/contract-pipes.js";
import {
  toAftermathResponse,
  toBestDaysResponse,
  toDriversResponse,
  toProgressResponse,
} from "./statistics-readings-response.js";

@Controller("statistics")
export class StatisticsReadingsController {
  constructor(
    @Inject(ReadDaysSinceStart)
    private readonly days: ReadDaysSinceStart,
    @Inject(ChooseLanguage) private readonly chooseLanguage: ChooseLanguage,
  ) {}

  @Get("drivers")
  async drivers(
    @Query(statisticsDriversQueryPipe) query: StatisticsDriversQuery,
  ): Promise<StatisticsDriversResponse> {
    const language = await this.chooseLanguage.execute(query.language);
    return toDriversResponse(
      await this.days.drivers(query.measure, language),
      language,
    );
  }

  @Get("best-days")
  async bestDays(
    @Query(statisticsBestDaysQueryPipe) query: StatisticsBestDaysQuery,
  ): Promise<StatisticsBestDaysResponse> {
    const language = await this.chooseLanguage.execute(query.language);
    return toBestDaysResponse(
      await this.days.bestDays(query.measure, language),
      language,
    );
  }

  @Get("aftermath")
  async aftermath(
    @Query(statisticsAftermathQueryPipe)
    query: StatisticsAftermathQuery,
  ): Promise<StatisticsAftermathResponse> {
    const language = await this.chooseLanguage.execute(query.language);
    return toAftermathResponse(
      await this.days.aftermath(query.trigger, query.outcomes, language),
      language,
    );
  }

  @Get("progress")
  async progress(
    @Query(statisticsProgressQueryPipe) query: StatisticsProgressQuery,
  ): Promise<StatisticsProgressResponse> {
    const language = await this.chooseLanguage.execute(query.language);
    return toProgressResponse(await this.days.progress(language), language);
  }
}
