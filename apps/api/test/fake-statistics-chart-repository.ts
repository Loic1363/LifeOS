import type { StatisticsChartRepository } from "../src/application/statistics/statistics-chart-repository.js";
import type {
  ChartDetails,
  StatisticsChart,
} from "../src/domain/statistics/statistics-chart.js";

export class FakeStatisticsChartRepository implements StatisticsChartRepository {
  private charts: readonly StatisticsChart[] = [];
  private lastId = 0;

  list(): Promise<readonly StatisticsChart[]> {
    return Promise.resolve(this.charts);
  }

  add(details: ChartDetails): Promise<StatisticsChart> {
    this.lastId += 1;
    const chart = { id: this.lastId, ...details };
    this.charts = [...this.charts, chart];
    return Promise.resolve(chart);
  }

  update(id: number, details: ChartDetails): Promise<StatisticsChart | null> {
    if (!this.charts.some((chart) => chart.id === id)) {
      return Promise.resolve(null);
    }
    const changed = { id, ...details };
    this.charts = this.charts.map((chart) =>
      chart.id === id ? changed : chart,
    );
    return Promise.resolve(changed);
  }

  remove(id: number): Promise<boolean> {
    const kept = this.charts.filter((chart) => chart.id !== id);
    const removed = kept.length < this.charts.length;
    this.charts = kept;
    return Promise.resolve(removed);
  }

  reorder(ids: readonly number[]): Promise<void> {
    this.charts = [...this.charts].sort(
      (first, second) => ids.indexOf(first.id) - ids.indexOf(second.id),
    );
    return Promise.resolve();
  }
}
