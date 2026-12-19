import { Body, Controller, Get, Inject, Put, Query } from "@nestjs/common";
import type {
  StatisticsInsightsQuery,
  StatisticsInsightsResponse,
  StatisticsStartInput,
  StatisticsStartResponse,
} from "@lifeos/contracts";
import { InvalidInputError } from "../../application/invalid-input-error.js";
import { ChooseLanguage } from "../../application/settings/choose-language.js";
import { ChangeStatisticsStart } from "../../application/statistics/change-statistics-start.js";
import { GetStatisticsInsights } from "../../application/statistics/get-statistics-insights.js";
import { GetStatisticsStart } from "../../application/statistics/get-statistics-start.js";
import {
  type CalendarDate,
  parseCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import {
  statisticsInsightsQueryPipe,
  statisticsStartPipe,
} from "../validation/contract-pipes.js";
import {
  toStatisticsInsightsResponse,
  toStatisticsStartResponse,
} from "./statistics-response.js";

function dateOf({ date }: StatisticsStartInput): CalendarDate | null {
  if (date === null) {
    return null;
  }
  const parsed = parseCalendarDate(date, ["date"]);
  if (!parsed.ok) {
    throw new InvalidInputError(parsed.issues);
  }
  return parsed.value;
}

@Controller("statistics")
export class StatisticsController {
  constructor(
    @Inject(GetStatisticsInsights)
    private readonly getStatisticsInsights: GetStatisticsInsights,
    @Inject(GetStatisticsStart)
    private readonly getStatisticsStart: GetStatisticsStart,
    @Inject(ChangeStatisticsStart)
    private readonly changeStatisticsStart: ChangeStatisticsStart,
    @Inject(ChooseLanguage) private readonly chooseLanguage: ChooseLanguage,
  ) {}

  @Get("insights")
  async insights(
    @Query(statisticsInsightsQueryPipe) query: StatisticsInsightsQuery,
  ): Promise<StatisticsInsightsResponse> {
    const language = await this.chooseLanguage.execute(query.language);
    return toStatisticsInsightsResponse(
      await this.getStatisticsInsights.execute(query.days ?? null, language),
      language,
    );
  }

  @Get("start")
  async start(): Promise<StatisticsStartResponse> {
    return toStatisticsStartResponse(await this.getStatisticsStart.execute());
  }

  @Put("start")
  async changeStart(
    @Body(statisticsStartPipe) input: StatisticsStartInput,
  ): Promise<StatisticsStartResponse> {
    await this.changeStatisticsStart.execute(dateOf(input));
    return this.start();
  }
}
