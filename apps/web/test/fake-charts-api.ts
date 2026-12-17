import {
  statisticsChartInputSchema,
  statisticsChartOrderInputSchema,
  type ApiErrorResponse,
  type StatisticsChart,
  type StatisticsChartInput,
} from "@lifeos/contracts";

interface Answer {
  readonly status: number;
  readonly body: unknown;
}

const CHARTS = "/statistics/charts";
const NO_CONTENT: Answer = { status: 204, body: undefined };

const REFUSED: Answer = {
  status: 500,
  body: {
    error: { code: "internal_error", message: "Refused", issues: [] },
  } satisfies ApiErrorResponse,
};

export class FakeChartsApi {
  charts: readonly StatisticsChart[] = [];
  unavailable = false;
  refusesChanges = false;
  private lastId = 0;

  hold(...charts: readonly StatisticsChartInput[]): void {
    this.charts = charts.map((chart) => this.stored(chart));
  }

  route(method: string, path: string, body: unknown): Answer | null {
    if (path !== CHARTS && !path.startsWith(`${CHARTS}/`)) {
      return null;
    }
    if (method === "GET") {
      return this.unavailable ? REFUSED : this.list();
    }
    return this.refusesChanges ? REFUSED : this.change(method, path, body);
  }

  private stored(chart: StatisticsChartInput): StatisticsChart {
    this.lastId += 1;
    return { id: this.lastId, ...chart };
  }

  private list(): Answer {
    return { status: 200, body: { charts: this.charts } };
  }

  private change(method: string, path: string, body: unknown): Answer {
    if (method === "POST") {
      const added = this.stored(statisticsChartInputSchema.parse(body));
      this.charts = [...this.charts, added];
      return { status: 201, body: added };
    }
    if (path === `${CHARTS}/order`) {
      const { chartIds } = statisticsChartOrderInputSchema.parse(body);
      this.charts = [...this.charts].sort(
        (first, second) =>
          chartIds.indexOf(first.id) - chartIds.indexOf(second.id),
      );
      return this.list();
    }
    const id = Number(path.slice(CHARTS.length + 1));
    if (method === "DELETE") {
      this.charts = this.charts.filter((chart) => chart.id !== id);
      return NO_CONTENT;
    }
    const changed = { id, ...statisticsChartInputSchema.parse(body) };
    this.charts = this.charts.map((chart) =>
      chart.id === id ? changed : chart,
    );
    return { status: 200, body: changed };
  }
}
