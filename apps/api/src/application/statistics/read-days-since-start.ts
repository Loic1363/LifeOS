import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import type { Goals } from "../../domain/goals/goals.js";
import {
  type Aftermath,
  aftermathOf,
} from "../../domain/statistics/aftermath.js";
import {
  type BestDayMeasure,
  type BestDays,
  bestDaysOf,
} from "../../domain/statistics/best-days.js";
import {
  type DailySeries,
  dailySeries,
} from "../../domain/statistics/daily-values.js";
import { type Drivers, driversOf } from "../../domain/statistics/drivers.js";
import type { HabitKey } from "../../domain/statistics/habits.js";
import { type Progress, progressOf } from "../../domain/statistics/progress.js";
import type { StatisticSeriesKey } from "../../domain/statistics/statistic-series.js";
import {
  type StatisticsPeriod,
  periodSince,
} from "../../domain/statistics/statistics-period.js";
import type { Clock } from "../clock.js";
import type { GoalsRepository } from "../goals/goals-repository.js";
import {
  type EntryReaders,
  type SourceReaders,
  type StartReaders,
  loadEntries,
  loadSources,
  loadStart,
} from "./statistics-start-loading.js";

export type DaysReaders = EntryReaders &
  StartReaders &
  SourceReaders & { readonly goals: Pick<GoalsRepository, "load"> };

export type SinceStart<Reading> = Reading & {
  readonly period: StatisticsPeriod;
};

interface DaysSinceStart {
  readonly period: StatisticsPeriod;
  readonly series: DailySeries;
  readonly goals: Goals;
}

export class ReadDaysSinceStart {
  constructor(
    private readonly readers: DaysReaders,
    private readonly clock: Clock,
  ) {}

  async drivers(measure: StatisticSeriesKey): Promise<SinceStart<Drivers>> {
    const { period, series, goals } = await this.load();
    return { period, ...driversOf(period, measure, series, goals) };
  }

  async bestDays(measure: BestDayMeasure): Promise<SinceStart<BestDays>> {
    const { period, series } = await this.load();
    return { period, ...bestDaysOf(period, measure, series) };
  }

  async aftermath(
    trigger: HabitKey,
    outcomes: readonly StatisticSeriesKey[],
  ): Promise<SinceStart<Aftermath>> {
    const { period, series } = await this.load();
    return { period, ...aftermathOf(period, trigger, outcomes, series) };
  }

  async progress(): Promise<SinceStart<Progress>> {
    const { period, series, goals } = await this.load();
    return { period, ...progressOf(period, series, goals) };
  }

  private async load(): Promise<DaysSinceStart> {
    const today = defaultEntryDate(this.clock.now());
    const [entries, goals] = await Promise.all([
      loadEntries(this.readers, today),
      this.readers.goals.load(),
    ]);
    const { from: start } = await loadStart(this.readers, entries, today);
    const period = periodSince(start, today);
    const sources = await loadSources(this.readers, entries, period);
    return { period, series: dailySeries(period, sources), goals };
  }
}
