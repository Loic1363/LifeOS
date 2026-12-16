import {
  STATISTICS_AREAS,
  STATISTICS_AREA_OF_SERIES,
  STATISTICS_LINK_DELAYS,
  STATISTICS_LINK_DIRECTIONS,
  STATISTICS_LINK_MINIMUM_DAYS,
  STATISTICS_LINK_MINIMUM_STRENGTH,
  STATISTICS_LINK_STRENGTHS,
  STATISTICS_PERIODS,
  STATISTICS_READINESS_STATES,
  STATISTICS_SENTENCE_DAYS,
  STATISTICS_SERIES,
  STATISTICS_UNITS,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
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

  it("agree on the periods and the limits of a link", () => {
    expect(STATISTICS_PERIODS).toEqual(STATISTICS_PERIOD_DAYS);
    expect(STATISTICS_SENTENCE_DAYS).toBe(SENTENCE_PERIOD_DAYS);
    expect(STATISTICS_LINK_MINIMUM_DAYS).toBe(LINK_MINIMUM_PAIRED_DAYS);
    expect(STATISTICS_LINK_MINIMUM_STRENGTH).toBe(LINK_MINIMUM_STRENGTH);
  });
});
