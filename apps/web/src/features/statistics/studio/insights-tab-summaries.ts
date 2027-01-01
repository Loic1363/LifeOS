import {
  STATISTICS_COMPARISON_MINIMUM_DAYS,
  STATISTICS_UNIT_OF_SERIES,
  type StatisticsAftermathResponse,
  type StatisticsChart,
  type StatisticsDifference,
  type StatisticsDriversResponse,
  type StatisticsGroup,
  type StatisticsInsightsResponse,
  type StatisticsLinkStrength,
  type StatisticsProgressResponse,
  type StatisticsProgressSeries,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import type { Wording } from "../../../style";
import type { TabBar } from "../../../ui";

export interface InsightsTabSummary {
  readonly value: string;
  readonly unit: string;
  readonly bars: readonly TabBar[];
  readonly keep: "newest" | "first";
}

export const NO_VALUE = "–";

export const MOST_LINK_BARS = 12;

const STRENGTH_HEIGHT: Readonly<Record<StatisticsLinkStrength, number>> = {
  light: 1,
  clear: 2,
  strong: 3,
};

const LAST_AFTERMATH_DAY = 3;

export const WAITING_SUMMARY: InsightsTabSummary = {
  value: NO_VALUE,
  unit: "",
  bars: [],
  keep: "first",
};

function waiting(unit: string): InsightsTabSummary {
  return { ...WAITING_SUMMARY, unit };
}

function daysStillNeeded(days: number | null, wording: Wording): string {
  const words = wording.messages.studioInsights.tabUnits;
  return days === null || days <= 0 ? words.notEnough : words.moreDays(days);
}

function missingDays(...groups: readonly StatisticsGroup[]): number {
  return groups.reduce(
    (sum, { days }) =>
      sum + Math.max(0, STATISTICS_COMPARISON_MINIMUM_DAYS - days),
    0,
  );
}

export function signedFigure(
  value: number,
  measure: StatisticsSeriesKey,
  wording: Wording,
): string {
  const { formatShortStatistic } = wording.formats;
  const words = wording.messages.studioInsights.values;
  const unit = STATISTICS_UNIT_OF_SERIES[measure];
  const figure = formatShortStatistic(Math.abs(value), unit);
  if (figure === formatShortStatistic(0, unit)) {
    return figure;
  }
  return value < 0 ? words.fall(figure) : words.rise(figure);
}

export function overviewSummary(
  { links, readiness }: Pick<StatisticsInsightsResponse, "links" | "readiness">,
  wording: Wording,
): InsightsTabSummary {
  const words = wording.messages.studioInsights.tabUnits;
  if (readiness.state !== "enough") {
    return waiting(daysStillNeeded(readiness.daysNeeded, wording));
  }
  const shown = links.slice(0, MOST_LINK_BARS).reverse();
  return {
    value: String(links.length),
    unit: words.links(links.length),
    bars: shown.map(({ first, second, strength }, index) => ({
      key: `${first}-${second}`,
      value: STRENGTH_HEIGHT[strength],
      strong: index === shown.length - 1,
    })),
    keep: "newest",
  };
}

function bySize(
  left: StatisticsDifference,
  right: StatisticsDifference,
): number {
  return Math.abs(right.value) - Math.abs(left.value);
}

function differenceBars(
  differences: readonly { key: string; difference: StatisticsDifference }[],
): readonly TabBar[] {
  return [...differences]
    .sort((left, right) => bySize(left.difference, right.difference))
    .map(({ key, difference }) => ({
      key,
      value: Math.abs(difference.value),
      strong: difference.clear,
    }));
}

export function driversSummary(
  answer: StatisticsDriversResponse,
  wording: Wording,
): InsightsTabSummary {
  const words = wording.messages.studioInsights;
  if (answer.state !== "enough") {
    const fewest = Math.min(
      ...answer.habits.map(({ after, without }) => missingDays(after, without)),
    );
    return waiting(
      daysStillNeeded(Number.isFinite(fewest) ? fewest : null, wording),
    );
  }
  const compared = answer.habits.flatMap(({ habit, difference }) =>
    difference === null ? [] : [{ key: habit, habit, difference }],
  );
  const bars = differenceBars(compared);
  const [largest] = compared
    .filter(({ difference }) => difference.clear)
    .sort((left, right) => bySize(left.difference, right.difference));
  if (largest === undefined) {
    return {
      value: words.values.noClearEffect,
      unit: "",
      bars,
      keep: "first",
    };
  }
  return {
    value: signedFigure(largest.difference.value, answer.measure, wording),
    unit: words.tabUnits.after(words.shortHabits[largest.habit]),
    bars,
    keep: "first",
  };
}

export function lastClearDay(
  rows: StatisticsAftermathResponse["rows"],
): number | null {
  const clearDays = rows.flatMap(({ cells }) =>
    cells.flatMap((cell, day) =>
      cell.difference?.clear === true ? [day] : [],
    ),
  );
  return clearDays.length === 0 ? null : Math.max(...clearDays);
}

export function aftermathSummary(
  answer: StatisticsAftermathResponse,
  wording: Wording,
): InsightsTabSummary {
  const words = wording.messages.studioInsights;
  const measured = answer.rows.filter(
    ({ measuredTogether }) => !measuredTogether,
  );
  if (answer.state !== "enough") {
    const [first] = measured;
    return waiting(
      daysStillNeeded(
        first === undefined
          ? null
          : missingDays(
              { average: null, days: answer.triggerDays },
              first.baseline,
            ),
        wording,
      ),
    );
  }
  const bars: readonly TabBar[] = (measured[0]?.cells ?? []).map(
    ({ difference }, day) => ({
      key: String(day),
      value: Math.abs(difference?.value ?? 0),
      strong: difference?.clear === true,
    }),
  );
  const last = lastClearDay(measured);
  if (last === null) {
    return { value: words.values.noClearEffect, unit: "", bars, keep: "first" };
  }
  return {
    value:
      last >= LAST_AFTERMATH_DAY
        ? words.values.atLeastDays(LAST_AFTERMATH_DAY + 1)
        : words.values.days(last + 1),
    unit: words.tabUnits.toRecover,
    bars,
    keep: "first",
  };
}

export function relativeChange({
  first,
  last,
}: Pick<StatisticsProgressSeries, "first" | "last">): number | null {
  if (first.average === null || last.average === null || first.average === 0) {
    return null;
  }
  return Math.abs(last.average / first.average - 1);
}

export function countedSeries(
  answer: StatisticsProgressResponse,
): readonly StatisticsProgressSeries[] {
  return answer.areas
    .flatMap(({ series }) => series)
    .filter(({ verdict }) => verdict !== "tooFewDays");
}

export function progressSummary(
  answer: StatisticsProgressResponse,
  wording: Wording,
): InsightsTabSummary {
  const words = wording.messages.studioInsights;
  if (answer.state !== "enough") {
    return waiting(daysStillNeeded(answer.daysRemaining, wording));
  }
  const counted = countedSeries(answer);
  const better = counted.filter(({ verdict }) => verdict === "better");
  const changes = counted.flatMap((series) => {
    const change = relativeChange(series);
    return change === null ? [] : [{ series, change }];
  });
  return {
    value: words.values.ofTotal(better.length, counted.length),
    unit: words.tabUnits.better,
    bars: changes
      .sort((left, right) => right.change - left.change)
      .map(({ series, change }) => ({
        key: series.key,
        value: change,
        strong: series.verdict === "better",
      })),
    keep: "first",
  };
}

export function chartsSummary(
  charts: readonly Pick<StatisticsChart, "id" | "series">[],
  wording: Wording,
): InsightsTabSummary {
  const words = wording.messages.studioInsights.tabUnits;
  return {
    value: String(charts.length),
    unit: words.charts(charts.length),
    bars: charts.map(({ id, series }) => ({
      key: String(id),
      value: series.length,
      strong: false,
    })),
    keep: "first",
  };
}
