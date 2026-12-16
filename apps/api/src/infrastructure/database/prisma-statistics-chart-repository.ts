import type { StatisticsChartRepository } from "../../application/statistics/statistics-chart-repository.js";
import type { ChartType } from "../../domain/statistics/chart-rules.js";
import { isStatisticSeriesKey } from "../../domain/statistics/statistic-series.js";
import type {
  ChartDetails,
  StatisticsChart,
} from "../../domain/statistics/statistics-chart.js";
import { STATISTICS_PERIOD_DAYS } from "../../domain/statistics/statistics-thresholds.js";
import type { PrismaClient } from "./generated/prisma/client.js";

const BEFORE_THE_FIRST_POSITION = -1;

interface ChartRow {
  readonly id: number;
  readonly title: string;
  readonly type: ChartType;
  readonly series: readonly string[];
  readonly periodDays: number | null;
}

function toChart(row: ChartRow): StatisticsChart {
  return {
    id: row.id,
    title: row.title,
    type: row.type,
    series: row.series.filter(isStatisticSeriesKey),
    period:
      STATISTICS_PERIOD_DAYS.find((days) => days === row.periodDays) ?? null,
  };
}

function columnsOf({ title, type, series, period }: ChartDetails) {
  return { title, type, series: [...series], periodDays: period };
}

export class PrismaStatisticsChartRepository implements StatisticsChartRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(): Promise<readonly StatisticsChart[]> {
    const rows = await this.prisma.statisticsChart.findMany({
      orderBy: [{ position: "asc" }, { id: "asc" }],
    });
    return rows.map(toChart);
  }

  async add(details: ChartDetails): Promise<StatisticsChart> {
    return this.prisma.$transaction(async (transaction) => {
      const last = await transaction.statisticsChart.aggregate({
        _max: { position: true },
      });
      return toChart(
        await transaction.statisticsChart.create({
          data: {
            ...columnsOf(details),
            position: (last._max.position ?? BEFORE_THE_FIRST_POSITION) + 1,
          },
        }),
      );
    });
  }

  async update(
    id: number,
    details: ChartDetails,
  ): Promise<StatisticsChart | null> {
    const [row] = await this.prisma.statisticsChart.updateManyAndReturn({
      where: { id },
      data: columnsOf(details),
    });
    return row === undefined ? null : toChart(row);
  }

  async remove(id: number): Promise<boolean> {
    const removed = await this.prisma.statisticsChart.deleteMany({
      where: { id },
    });
    return removed.count > 0;
  }

  async reorder(ids: readonly number[]): Promise<void> {
    await this.prisma.$transaction(
      ids.map((id, position) =>
        this.prisma.statisticsChart.updateMany({
          where: { id },
          data: { position },
        }),
      ),
    );
  }
}
