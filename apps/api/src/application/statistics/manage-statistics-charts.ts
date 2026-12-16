import {
  type ChartDetails,
  type ChartDraft,
  type StatisticsChart,
  createChartDetails,
  reorderedChartIds,
} from "../../domain/statistics/statistics-chart.js";
import type { Validated } from "../../domain/validation/issue.js";
import { InvalidInputError } from "../invalid-input-error.js";
import type { StatisticsChartRepository } from "./statistics-chart-repository.js";

function required<T>(validated: Validated<T>): T {
  if (!validated.ok) {
    throw new InvalidInputError(validated.issues);
  }
  return validated.value;
}

function requireDetails(draft: ChartDraft): ChartDetails {
  return required(createChartDetails(draft));
}

export class ManageStatisticsCharts {
  constructor(private readonly charts: StatisticsChartRepository) {}

  list(): Promise<readonly StatisticsChart[]> {
    return this.charts.list();
  }

  async add(draft: ChartDraft): Promise<StatisticsChart> {
    return this.charts.add(requireDetails(draft));
  }

  async update(id: number, draft: ChartDraft): Promise<StatisticsChart | null> {
    return this.charts.update(id, requireDetails(draft));
  }

  remove(id: number): Promise<boolean> {
    return this.charts.remove(id);
  }

  async reorder(ids: readonly number[]): Promise<readonly StatisticsChart[]> {
    const current = await this.charts.list();
    await this.charts.reorder(
      required(
        reorderedChartIds(
          current.map((chart) => chart.id),
          ids,
        ),
      ),
    );
    return this.charts.list();
  }
}
