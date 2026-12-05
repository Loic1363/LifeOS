import {
  type EnglishWeekTime,
  englishTimeOfWeek,
  weekSpanOf,
} from "../../domain/learning/english-time.js";
import { WEEKLY_ENGLISH_HOURS_DEFAULT } from "../../domain/goals/goals.js";
import type { Clock } from "../clock.js";
import type { GoalsRepository } from "../goals/goals-repository.js";
import { logDayOf } from "./log-day.js";
import type { SeriesRepository } from "./series-repository.js";
import type { VideoRepository } from "./video-repository.js";

export interface EnglishWeek extends EnglishWeekTime {
  readonly goalHours: number;
}

export class GetEnglishWeek {
  constructor(
    private readonly series: Pick<SeriesRepository, "findViewingsBetween">,
    private readonly videos: Pick<VideoRepository, "findBetween">,
    private readonly goals: Pick<GoalsRepository, "load">,
    private readonly clock: Clock,
  ) {}

  async execute(day: string | undefined): Promise<EnglishWeek> {
    const date = logDayOf(day, this.clock);
    const week = weekSpanOf(date);
    const [viewings, videos, goals] = await Promise.all([
      this.series.findViewingsBetween(week.from, week.to),
      this.videos.findBetween(week.from, week.to),
      this.goals.load(),
    ]);
    return {
      ...englishTimeOfWeek(viewings, videos, date),
      goalHours: goals.weeklyEnglishHours ?? WEEKLY_ENGLISH_HOURS_DEFAULT,
    };
  }
}
