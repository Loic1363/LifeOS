import {
  STATISTICS_AREAS,
  STATISTICS_AREA_OF_SERIES,
  STATISTICS_CHART_MOST_SERIES,
  STATISTICS_CHART_SERIES_COUNTS,
  STATISTICS_CHART_TITLE_MAX_LENGTH,
  STATISTICS_CHART_TITLE_MIN_LENGTH,
  STATISTICS_CHART_TYPES,
  STATISTICS_LINK_DELAYS,
  STATISTICS_LINK_DIRECTIONS,
  STATISTICS_LINK_MINIMUM_DAYS,
  STATISTICS_LINK_MINIMUM_STRENGTH,
  STATISTICS_LINK_STRENGTHS,
  STATISTICS_PERIODS,
  STATISTICS_READINESS_STATES,
  STATISTICS_SENTENCE_DAYS,
  STATISTICS_SERIES,
  STATISTICS_SERIES_FAR_FROM_ZERO,
  STATISTICS_STACKABLE_SERIES,
  STATISTICS_UNITS,
  STATISTICS_UNIT_OF_SERIES,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  CHART_SERIES_COUNTS,
  CHART_TYPES,
  SERIES_FAR_FROM_ZERO,
  STACKABLE_SERIES,
} from "../domain/statistics/chart-rules.js";
import {
  CHART_TITLE_MAX_LENGTH,
  CHART_TITLE_MIN_LENGTH,
} from "../domain/statistics/statistics-chart.js";
import {
  LINK_DELAYS,
  LINK_DIRECTIONS,
  LINK_STRENGTHS,
  READINESS_STATES,
} from "../domain/statistics/series-links.js";
import {
  STATISTIC_AREAS,
  STATISTIC_SERIES,
  STATISTIC_SERIES_KEYS,
  STATISTIC_UNITS,
} from "../domain/statistics/statistic-series.js";
import {
  LINK_MINIMUM_PAIRED_DAYS,
  LINK_MINIMUM_STRENGTH,
  SENTENCE_PERIOD_DAYS,
  STATISTICS_PERIOD_DAYS,
} from "../domain/statistics/statistics-thresholds.js";

describe("statistics contracts and domain", () => {
  it("name the same series, areas, units and words of a link", () => {
    expect(STATISTICS_SERIES).toEqual(STATISTIC_SERIES_KEYS);
    expect(STATISTICS_AREAS).toEqual(STATISTIC_AREAS);
    expect(STATISTICS_UNITS).toEqual(STATISTIC_UNITS);
    expect(STATISTICS_AREA_OF_SERIES).toEqual(
      Object.fromEntries(
        STATISTIC_SERIES_KEYS.map((key) => [key, STATISTIC_SERIES[key].area]),
      ),
    );
    expect(STATISTICS_LINK_DIRECTIONS).toEqual(LINK_DIRECTIONS);
    expect(STATISTICS_LINK_STRENGTHS).toEqual(LINK_STRENGTHS);
    expect(STATISTICS_LINK_DELAYS).toEqual(LINK_DELAYS);
    expect(STATISTICS_READINESS_STATES).toEqual(READINESS_STATES);
  });

  it("agree on what each type of chart accepts", () => {
    expect(STATISTICS_CHART_TYPES).toEqual(CHART_TYPES);
    expect(STATISTICS_CHART_SERIES_COUNTS).toEqual(CHART_SERIES_COUNTS);
    expect(STATISTICS_SERIES_FAR_FROM_ZERO).toEqual(SERIES_FAR_FROM_ZERO);
    expect(STATISTICS_STACKABLE_SERIES).toEqual(STACKABLE_SERIES);
    expect(STATISTICS_UNIT_OF_SERIES).toEqual(
      Object.fromEntries(
        STATISTIC_SERIES_KEYS.map((key) => [key, STATISTIC_SERIES[key].unit]),
      ),
    );
    expect(STATISTICS_CHART_MOST_SERIES).toBe(
      Math.max(...Object.values(CHART_SERIES_COUNTS).map(({ most }) => most)),
    );
    expect(STATISTICS_CHART_TITLE_MIN_LENGTH).toBe(CHART_TITLE_MIN_LENGTH);
    expect(STATISTICS_CHART_TITLE_MAX_LENGTH).toBe(CHART_TITLE_MAX_LENGTH);
  });

  it("agree on the periods and the limits of a link", () => {
    expect(STATISTICS_PERIODS).toEqual(STATISTICS_PERIOD_DAYS);
    expect(STATISTICS_SENTENCE_DAYS).toBe(SENTENCE_PERIOD_DAYS);
    expect(STATISTICS_LINK_MINIMUM_DAYS).toBe(LINK_MINIMUM_PAIRED_DAYS);
    expect(STATISTICS_LINK_MINIMUM_STRENGTH).toBe(LINK_MINIMUM_STRENGTH);
  });
});
